import { formatExifLine } from './exif.js';

const MAX_EDGE = 2400;
const SANS_FONT = '"PingFang TC", "Heiti TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
const SERIF_FONT = '"Songti TC", "STSong", "Noto Serif TC", "PMingLiU", Georgia, serif';

function fitText(ctx, text, maxW) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) {
    s = s.slice(0, -1);
  }
  return `${s}…`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderBirdCard(canvas, img, opts) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !img) return;

  const natW = img.naturalWidth || 1600;
  const natH = img.naturalHeight || 1066;
  const aspect = natW / natH;

  const birdTitle = String(opts.birdZhName || '請選擇鳥種名稱').trim();
  const subTitle = [opts.birdEnName, opts.birdScientificName]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join('  ·  ');
  const exifLine = formatExifLine(opts);
  const gearLine = [opts.camera_model, opts.lens_model]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join('  |  ');
  const metaLine = [opts.shot_date, opts.location_name]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join('  ·  ');
  const signature = String(opts.photographer_name || 'Photo by 爸爸').trim();

  if (opts.template === 'corner_watermark') {
    const longest = Math.min(MAX_EDGE, Math.max(natW, natH, 1200));
    const pw = aspect >= 1 ? longest : Math.round(longest * aspect);
    const ph = aspect >= 1 ? Math.round(longest / aspect) : longest;
    canvas.width = pw;
    canvas.height = ph;
    ctx.drawImage(img, 0, 0, pw, ph);

    const su = Math.min(pw, ph);
    const margin = Math.round(su * 0.042);
    const scrimH = Math.round(ph * 0.28);
    const grad = ctx.createLinearGradient(0, ph - scrimH, 0, ph);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, ph - scrimH, pw, scrimH);

    const titleSize = Math.max(30, Math.round(su * 0.046));
    const subSize = Math.max(16, Math.round(su * 0.02));
    const infoSize = Math.max(17, Math.round(su * 0.021));
    const isNarrow = pw < ph * 0.88;
    const bottomY = ph - margin;

    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;

    if (isNarrow) {
      ctx.textAlign = 'left';
      let curY = bottomY;
      if (exifLine) {
        ctx.font = `400 ${infoSize}px ${SANS_FONT}`;
        ctx.fillStyle = 'rgba(249,249,246,0.9)';
        ctx.fillText(fitText(ctx, exifLine, pw - margin * 2), margin, curY);
        curY -= Math.round(infoSize * 1.45);
      }
      const rc = [signature, metaLine].filter(Boolean).join('  ·  ');
      if (rc) {
        ctx.font = `600 ${infoSize}px ${SANS_FONT}`;
        ctx.fillStyle = 'rgba(249,249,246,0.96)';
        ctx.fillText(fitText(ctx, rc, pw - margin * 2), margin, curY);
        curY -= Math.round(infoSize * 1.6);
      }
      if (subTitle) {
        ctx.font = `400 ${subSize}px ${SANS_FONT}`;
        ctx.fillStyle = 'rgba(249,249,246,0.86)';
        ctx.fillText(fitText(ctx, subTitle, pw - margin * 2), margin, curY);
        curY -= Math.round(subSize * 1.5);
      }
      ctx.font = `700 ${titleSize}px ${SERIF_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(fitText(ctx, birdTitle, pw - margin * 2), margin, curY);
    } else {
      const lMax = Math.round((pw - margin * 2) * 0.48);
      const rMax = Math.round((pw - margin * 2) * 0.48);

      ctx.textAlign = 'left';
      let ly = bottomY;
      if (subTitle) {
        ctx.font = `400 ${subSize}px ${SANS_FONT}`;
        ctx.fillStyle = 'rgba(249,249,246,0.86)';
        ctx.fillText(fitText(ctx, subTitle, lMax), margin, ly);
        ly -= Math.round(subSize * 1.55);
      }
      ctx.font = `700 ${titleSize}px ${SERIF_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(fitText(ctx, birdTitle, lMax), margin, ly);

      ctx.textAlign = 'right';
      let ry = bottomY;
      const dl = [exifLine, metaLine].filter(Boolean).join('  ·  ');
      if (dl) {
        ctx.font = `400 ${infoSize}px ${SANS_FONT}`;
        ctx.fillStyle = 'rgba(249,249,246,0.9)';
        ctx.fillText(fitText(ctx, dl, rMax), pw - margin, ry);
        ry -= Math.round(infoSize * 1.5);
      }
      if (gearLine) {
        ctx.font = `400 ${subSize}px ${SANS_FONT}`;
        ctx.fillStyle = 'rgba(249,249,246,0.82)';
        ctx.fillText(fitText(ctx, gearLine, rMax), pw - margin, ry);
        ry -= Math.round(subSize * 1.45);
      }
      ctx.font = `700 ${Math.round(infoSize * 1.08)}px ${SANS_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(fitText(ctx, signature, rMax), pw - margin, ry);
    }
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    return;
  }

  const isBlack = opts.template === 'cinema_black';
  const bgColor = isBlack ? '#121416' : '#F9F9F6';
  const titleColor = isBlack ? '#F5F2EA' : '#1A1A1A';
  const mutedColor = isBlack ? '#B9B5AA' : '#4A5550';
  const accentColor = isBlack ? '#D8C79B' : '#1B4332';
  const lineColor = isBlack ? 'rgba(216,199,155,0.28)' : '#DDE4DF';

  const baseLong = Math.min(2100, Math.max(natW, natH, 1100));
  let photoW = aspect >= 1 ? baseLong : Math.round(baseLong * aspect);
  let photoH = aspect >= 1 ? Math.round(baseLong / aspect) : baseLong;
  const portraitStack = photoW < photoH * 0.92;
  let pad = Math.round(Math.min(photoW, photoH) * (isBlack ? 0.045 : 0.05));
  let footerH = Math.round(Math.max(155, Math.min(photoW, photoH) * (portraitStack ? 0.24 : 0.17)));
  let totalW = photoW + pad * 2;
  let totalH = photoH + pad + footerH;
  const maxDim = Math.max(totalW, totalH);
  if (maxDim > MAX_EDGE) {
    const shrink = MAX_EDGE / maxDim;
    photoW = Math.round(photoW * shrink);
    photoH = Math.round(photoH * shrink);
    pad = Math.round(pad * shrink);
    footerH = Math.round(footerH * shrink);
    totalW = photoW + pad * 2;
    totalH = photoH + pad + footerH;
  }

  canvas.width = totalW;
  canvas.height = totalH;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, totalW, totalH);
  ctx.drawImage(img, pad, pad, photoW, photoH);

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = Math.max(1, Math.round(pad * 0.04));
  ctx.strokeRect(pad, pad, photoW, photoH);

  const footerTop = pad + photoH;
  const sb = Math.min(totalW, totalH);
  const tSize = Math.max(26, Math.round(sb * 0.034));
  const sSize = Math.max(15, Math.round(sb * 0.016));
  const sigSize = Math.max(17, Math.round(sb * 0.019));
  const dSize = Math.max(15, Math.round(sb * 0.016));

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footerTop + Math.round(footerH * 0.14));
  ctx.lineTo(pad + photoW, footerTop + Math.round(footerH * 0.14));
  ctx.stroke();

  const contentTop = footerTop + Math.round(footerH * 0.3);

  if (portraitStack) {
    ctx.textAlign = 'left';
    let cy = contentTop + tSize * 0.85;
    ctx.font = `700 ${tSize}px ${SERIF_FONT}`;
    ctx.fillStyle = titleColor;
    const dt = fitText(ctx, birdTitle, photoW);
    ctx.fillText(dt, pad, cy);
    if (opts.isEndemic) {
      const tw = Math.min(ctx.measureText(dt).width, photoW * 0.72);
      const bt = '台灣特有種';
      ctx.font = `700 ${Math.round(sSize * 0.88)}px ${SANS_FONT}`;
      const bw = ctx.measureText(bt).width + 20;
      const bh = Math.round(sSize * 1.5);
      const bx = pad + tw + 14;
      if (bx + bw <= pad + photoW) {
        ctx.fillStyle = accentColor;
        drawRoundedRect(ctx, bx, cy - bh + 5, bw, bh, bh / 2);
        ctx.fill();
        ctx.fillStyle = isBlack ? '#121416' : '#FFFFFF';
        ctx.fillText(bt, bx + 10, cy - 2);
      }
    }
    cy += Math.round(sSize * 1.65);
    if (subTitle) {
      ctx.font = `400 ${sSize}px ${SANS_FONT}`;
      ctx.fillStyle = mutedColor;
      ctx.fillText(fitText(ctx, subTitle, photoW), pad, cy);
      cy += Math.round(sigSize * 1.65);
    }
    ctx.font = `700 ${sigSize}px ${SANS_FONT}`;
    ctx.fillStyle = accentColor;
    ctx.fillText(fitText(ctx, signature, photoW), pad, cy);
    const bd = [exifLine, gearLine, metaLine].filter(Boolean).join('  ·  ');
    if (bd) {
      cy += Math.round(dSize * 1.55);
      ctx.font = `400 ${dSize}px ${SANS_FONT}`;
      ctx.fillStyle = mutedColor;
      ctx.fillText(fitText(ctx, bd, photoW), pad, cy);
    }
  } else {
    const leftMax = Math.round(photoW * 0.48);
    const rightMax = Math.round(photoW * 0.48);

    ctx.textAlign = 'left';
    const ty = contentTop + tSize * 0.9;
    ctx.font = `700 ${tSize}px ${SERIF_FONT}`;
    ctx.fillStyle = titleColor;
    const drawn = fitText(ctx, birdTitle, leftMax);
    ctx.fillText(drawn, pad, ty);

    if (opts.isEndemic) {
      const tWidth = ctx.measureText(drawn).width;
      const bText = '台灣特有種';
      ctx.font = `700 ${Math.round(sSize * 0.9)}px ${SANS_FONT}`;
      const bWidth = ctx.measureText(bText).width + 22;
      const bHeight = Math.round(sSize * 1.55);
      const bX = pad + tWidth + 14;
      if (bX + bWidth <= pad + leftMax + 60) {
        ctx.fillStyle = accentColor;
        drawRoundedRect(ctx, bX, ty - bHeight + 5, bWidth, bHeight, bHeight / 2);
        ctx.fill();
        ctx.fillStyle = isBlack ? '#121416' : '#FFFFFF';
        ctx.fillText(bText, bX + 11, ty - 2);
      }
    }
    if (subTitle) {
      ctx.font = `400 ${sSize}px ${SANS_FONT}`;
      ctx.fillStyle = mutedColor;
      ctx.fillText(fitText(ctx, subTitle, leftMax), pad, ty + Math.round(sSize * 1.75));
    }

    ctx.textAlign = 'right';
    const rx = pad + photoW;
    let ry2 = contentTop + sigSize * 0.95;
    ctx.font = `700 ${sigSize}px ${SANS_FONT}`;
    ctx.fillStyle = accentColor;
    ctx.fillText(fitText(ctx, signature, rightMax), rx, ry2);

    const line1 = exifLine || gearLine || metaLine;
    const line2 = exifLine
      ? [gearLine, metaLine].filter(Boolean).join('  ·  ')
      : gearLine && metaLine
        ? metaLine
        : '';
    if (line1) {
      ry2 += Math.round(dSize * 1.65);
      ctx.font = `500 ${dSize}px ${SANS_FONT}`;
      ctx.fillStyle = titleColor;
      ctx.fillText(fitText(ctx, line1, rightMax), rx, ry2);
    }
    if (line2) {
      ry2 += Math.round(dSize * 1.5);
      ctx.font = `400 ${Math.round(dSize * 0.94)}px ${SANS_FONT}`;
      ctx.fillStyle = mutedColor;
      ctx.fillText(fitText(ctx, line2, rightMax), rx, ry2);
    }
  }
}

export function createThumbnailDataUrl(srcCanvas) {
  const targetW = Math.min(600, srcCanvas.width || 600);
  const scale = targetW / (srcCanvas.width || 1);
  const tc = document.createElement('canvas');
  tc.width = targetW;
  tc.height = Math.round((srcCanvas.height || 400) * scale);
  const tctx = tc.getContext('2d');
  tctx.drawImage(srcCanvas, 0, 0, tc.width, tc.height);
  let url = tc.toDataURL('image/webp', 0.82);
  if (!url.startsWith('data:image/webp')) {
    url = tc.toDataURL('image/jpeg', 0.82);
  }
  return url;
}

export function generateSampleBirdImage() {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = 1066;
  const ctx = c.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 1066);
  sky.addColorStop(0, '#1E4D3E');
  sky.addColorStop(0.5, '#4E8267');
  sky.addColorStop(1, '#C5D7C6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1600, 1066);

  const glow = ctx.createRadialGradient(1230, 230, 20, 1230, 230, 360);
  glow.addColorStop(0, 'rgba(255, 248, 214, 0.72)');
  glow.addColorStop(1, 'rgba(255, 248, 214, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1600, 1066);

  ctx.fillStyle = 'rgba(28, 62, 47, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 780);
  ctx.quadraticCurveTo(320, 630, 620, 730);
  ctx.quadraticCurveTo(960, 610, 1280, 710);
  ctx.quadraticCurveTo(1480, 670, 1600, 720);
  ctx.lineTo(1600, 1066);
  ctx.lineTo(0, 1066);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(18, 46, 34, 0.8)';
  ctx.beginPath();
  ctx.moveTo(0, 880);
  ctx.quadraticCurveTo(380, 760, 820, 860);
  ctx.quadraticCurveTo(1200, 760, 1600, 830);
  ctx.lineTo(1600, 1066);
  ctx.lineTo(0, 1066);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#3A281E';
  ctx.lineCap = 'round';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(-30, 710);
  ctx.bezierCurveTo(320, 650, 640, 645, 960, 675);
  ctx.bezierCurveTo(1180, 695, 1340, 630, 1630, 560);
  ctx.stroke();

  ctx.save();
  ctx.translate(640, 260);
  ctx.fillStyle = '#163F8A';
  ctx.beginPath();
  ctx.moveTo(115, 275);
  ctx.bezierCurveTo(-15, 375, -185, 505, -350, 635);
  ctx.bezierCurveTo(-310, 622, -230, 575, -100, 480);
  ctx.bezierCurveTo(10, 405, 90, 345, 145, 308);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#245CC0';
  ctx.beginPath();
  ctx.moveTo(128, 288);
  ctx.bezierCurveTo(20, 400, -135, 525, -280, 645);
  ctx.bezierCurveTo(-240, 630, -140, 560, -40, 480);
  ctx.bezierCurveTo(50, 410, 118, 355, 160, 316);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F5F7FA';
  ctx.beginPath();
  ctx.moveTo(-350, 635);
  ctx.lineTo(-300, 594);
  ctx.lineTo(-288, 608);
  ctx.lineTo(-332, 644);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#C93528';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(192, 300);
  ctx.lineTo(182, 388);
  ctx.moveTo(228, 294);
  ctx.lineTo(234, 388);
  ctx.stroke();

  ctx.save();
  ctx.translate(208, 240);
  ctx.rotate(-0.42);
  ctx.fillStyle = '#245CC0';
  ctx.beginPath();
  ctx.ellipse(0, 0, 120, 68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3476E0';
  ctx.beginPath();
  ctx.ellipse(-18, -6, 78, 38, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#16181C';
  ctx.beginPath();
  ctx.ellipse(268, 200, 62, 56, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(304, 158, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F5C518';
  ctx.beginPath();
  ctx.arc(320, 152, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(322, 152, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#D93829';
  ctx.beginPath();
  ctx.moveTo(346, 150);
  ctx.quadraticCurveTo(388, 155, 412, 168);
  ctx.quadraticCurveTo(384, 178, 344, 178);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.font = `500 20px ${SANS_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('示範插畫（可換成自己的鳥照）', 1565, 42);

  return c.toDataURL('image/jpeg', 0.92);
}
