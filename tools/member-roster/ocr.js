import { parsePassportMrz, parseSmartText } from './parser.js';

const TESSERACT_CDNS = [
  'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
  'https://unpkg.com/tesseract.js@5/dist/tesseract.min.js',
];

let tesseractLoadPromise = null;
const workerPool = new Map(); // langKey -> Promise<Worker>

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`無法載入 ${src}`));
    };
    document.head.appendChild(script);
  });
}

async function ensureTesseract(onProgress) {
  if (window.Tesseract && typeof window.Tesseract.createWorker === 'function') {
    return window.Tesseract;
  }
  if (!tesseractLoadPromise) {
    tesseractLoadPromise = (async () => {
      let lastErr = null;
      for (const url of TESSERACT_CDNS) {
        try {
          onProgress?.({ stage: '正在載入本機 OCR 引擎…', progress: 0.08 });
          await loadScript(url);
          if (window.Tesseract && typeof window.Tesseract.createWorker === 'function') {
            return window.Tesseract;
          }
        } catch (err) {
          lastErr = err;
        }
      }
      tesseractLoadPromise = null;
      throw lastErr || new Error('無法載入本機 OCR 引擎（首次使用需連網下載模型）');
    })();
  }
  return tesseractLoadPromise;
}

async function getWorker(langKey, onProgress) {
  const Tesseract = await ensureTesseract(onProgress);
  if (workerPool.has(langKey)) {
    return workerPool.get(langKey);
  }

  const label = langKey === 'eng' ? '英文機讀碼模型（約 4 MB）' : '繁體中文＋英文模型（約 15 MB）';
  const createPromise = (async () => {
    try {
      onProgress?.({
        stage: `首次載入${label}，之後會自動快取…`,
        progress: 0.18,
      });
      const worker = await Tesseract.createWorker(langKey, 1, {
        logger: (msg) => {
          if (!msg || !onProgress) return;
          if (msg.status === 'loading tesseract core' || msg.status === 'loading language traineddata') {
            onProgress({
              stage: `下載並快取${label}…`,
              progress: Math.min(0.55, 0.18 + (msg.progress || 0) * 0.35),
            });
          } else if (msg.status === 'initializing api' || msg.status === 'initializing tesseract') {
            onProgress({
              stage: '初始化本機辨識核心…',
              progress: 0.58,
            });
          } else if (msg.status === 'recognizing text') {
            onProgress({
              stage: `正在本機辨識圖片… ${Math.round((msg.progress || 0) * 100)}%`,
              progress: 0.6 + (msg.progress || 0) * 0.38,
            });
          }
        },
      });
      return worker;
    } catch (err) {
      workerPool.delete(langKey);
      throw err;
    }
  })();

  workerPool.set(langKey, createPromise);
  return createPromise;
}

async function loadImageSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('圖片讀取失敗，請換一張 JPG 或 PNG 圖片'));
    };
    img.src = url;
  });
}

function enhanceGrayscaleContrast(ctx, width, height, contrastBoost = 1.35) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  let minLum = 255;
  let maxLum = 0;

  // Pass 1: convert to luminance and sample range
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    data[i] = lum;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }

  const range = Math.max(24, maxLum - minLum);
  // Pass 2: normalize + mild contrast stretch
  for (let i = 0; i < data.length; i += 4) {
    let v = ((data[i] - minLum) * 255) / range;
    v = (v - 128) * contrastBoost + 128;
    const clamped = Math.max(0, Math.min(255, Math.round(v)));
    data[i] = clamped;
    data[i + 1] = clamped;
    data[i + 2] = clamped;
  }

  ctx.putImageData(imgData, 0, 0);
}

export async function preprocessImageFile(
  file,
  { rotation = 0, cropBottomRatio = null, maxDimension = 1800, contrastBoost = 1.35 } = {}
) {
  const loaded = await loadImageSource(file);
  try {
    const normRot = ((rotation % 360) + 360) % 360;
    const swapAxes = normRot === 90 || normRot === 270;
    const rotW = swapAxes ? loaded.height : loaded.width;
    const rotH = swapAxes ? loaded.width : loaded.height;

    const scale = Math.min(1, maxDimension / Math.max(rotW, rotH));
    const fullW = Math.max(1, Math.round(rotW * scale));
    const fullH = Math.max(1, Math.round(rotH * scale));

    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = fullW;
    fullCanvas.height = fullH;
    const fullCtx = fullCanvas.getContext('2d', { willReadFrequently: true });

    fullCtx.translate(fullW / 2, fullH / 2);
    fullCtx.rotate((normRot * Math.PI) / 180);
    const drawW = swapAxes ? fullH : fullW;
    const drawH = swapAxes ? fullW : fullH;
    fullCtx.drawImage(loaded.source, -drawW / 2, -drawH / 2, drawW, drawH);

    if (cropBottomRatio && cropBottomRatio > 0 && cropBottomRatio < 1) {
      const cropY = Math.floor(fullH * (1 - cropBottomRatio));
      const cropH = Math.max(1, fullH - cropY);
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = fullW;
      cropCanvas.height = cropH;
      const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
      cropCtx.drawImage(fullCanvas, 0, cropY, fullW, cropH, 0, 0, fullW, cropH);
      enhanceGrayscaleContrast(cropCtx, fullW, cropH, contrastBoost);
      return cropCanvas;
    }

    enhanceGrayscaleContrast(fullCtx, fullW, fullH, contrastBoost);
    return fullCanvas;
  } finally {
    loaded.cleanup();
  }
}

export async function recognizeDocumentImage(
  file,
  { docType = 'passport', rotation = 0, onProgress } = {}
) {
  if (!file) {
    throw new Error('請先拍照或選擇圖片');
  }

  onProgress?.({ stage: '正在前處理圖片…', progress: 0.05 });

  if (docType === 'passport') {
    const worker = await getWorker('eng', onProgress);

    // Pass 1: focused bottom 38% MRZ crop with strict character whitelist
    onProgress?.({ stage: '正在掃描護照底部機讀碼（MRZ）…', progress: 0.6 });
    const mrzCanvas = await preprocessImageFile(file, {
      rotation,
      cropBottomRatio: 0.38,
      maxDimension: 1800,
      contrastBoost: 1.5,
    });

    await worker.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
    });
    const mrzPass = await worker.recognize(mrzCanvas);
    const mrzText = mrzPass?.data?.text || '';
    const mrzParsed = parsePassportMrz(mrzText);

    if (mrzParsed.found && (mrzParsed.meta.passportVerified || mrzParsed.meta.birthVerified)) {
      onProgress?.({ stage: '辨識完成', progress: 1 });
      return parseSmartText(mrzText, { mode: 'passport' });
    }

    // Pass 2: full image fallback (in case user cropped closely or framed differently)
    onProgress?.({ stage: '擴大掃描整張護照頁…', progress: 0.72 });
    const fullCanvas = await preprocessImageFile(file, {
      rotation,
      cropBottomRatio: null,
      maxDimension: 1800,
      contrastBoost: 1.35,
    });
    await worker.setParameters({
      tessedit_char_whitelist: '',
    });
    const fullPass = await worker.recognize(fullCanvas);
    const fullText = fullPass?.data?.text || '';
    const combinedText = `${mrzText}\n${fullText}`.trim();

    onProgress?.({ stage: '辨識完成', progress: 1 });
    return parseSmartText(combinedText, { mode: 'passport' });
  }

  // Taiwan National ID / mixed Chinese + English image
  const worker = await getWorker('chi_tra+eng', onProgress);
  onProgress?.({ stage: '正在增強證件文字對比…', progress: 0.56 });
  const fullCanvas = await preprocessImageFile(file, {
    rotation,
    cropBottomRatio: null,
    maxDimension: 1800,
    contrastBoost: 1.3,
  });
  await worker.setParameters({
    tessedit_char_whitelist: '',
  });
  const res = await worker.recognize(fullCanvas);
  const rawText = res?.data?.text || '';
  onProgress?.({ stage: '辨識完成', progress: 1 });
  return parseSmartText(rawText, { mode: 'idcard' });
}

export async function terminateOcrWorkers() {
  const entries = Array.from(workerPool.values());
  workerPool.clear();
  for (const promise of entries) {
    try {
      const worker = await promise;
      await worker.terminate();
    } catch {
      // Ignore cleanup errors
    }
  }
}
