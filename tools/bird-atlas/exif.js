export function emptyExif() {
  return {
    camera_model: '',
    lens_model: '',
    focal_length: '',
    aperture: '',
    shutter_speed: '',
    iso: '',
    shot_date: '',
    latitude: null,
    longitude: null,
  };
}

export function formatExifLine(exif) {
  if (!exif) return '';
  return [exif.focal_length, exif.aperture, exif.shutter_speed, exif.iso]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join('  ·  ');
}

export function parseJpegExif(buffer) {
  const res = emptyExif();
  try {
    const view = new DataView(buffer);
    if (view.byteLength < 4 || view.getUint16(0, false) !== 0xffd8) return res;
    let offset = 2;
    const len = view.byteLength;
    while (offset + 4 < len) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffda || marker === 0xffd9) break;
      const segLen = view.getUint16(offset, false);
      if (segLen < 2 || offset + segLen > len) break;
      if (
        marker === 0xffe1 &&
        segLen >= 8 &&
        view.getUint8(offset + 2) === 0x45 &&
        view.getUint8(offset + 3) === 0x78 &&
        view.getUint8(offset + 4) === 0x69 &&
        view.getUint8(offset + 5) === 0x66 &&
        view.getUint8(offset + 6) === 0x00 &&
        view.getUint8(offset + 7) === 0x00
      ) {
        parseTiffBlock(view, offset + 8, segLen - 8, res);
        break;
      }
      offset += segLen;
    }
  } catch {
    // Gracefully ignore malformed EXIF blocks
  }
  return res;
}

function parseTiffBlock(view, tiffStart, maxLen, res) {
  const end = Math.min(view.byteLength, tiffStart + maxLen);
  if (tiffStart + 8 > end) return;
  const byteOrder = view.getUint16(tiffStart, false);
  const le = byteOrder === 0x4949;
  if (!le && byteOrder !== 0x4d4d) return;
  if (view.getUint16(tiffStart + 2, le) !== 0x002a) return;
  const ifd0Off = view.getUint32(tiffStart + 4, le);

  const readAscii = (off, count) => {
    let s = '';
    for (let i = 0; i < count; i += 1) {
      if (off + i >= end) break;
      const c = view.getUint8(off + i);
      if (c === 0) break;
      s += String.fromCharCode(c);
    }
    return s.trim();
  };

  const readValOff = (entryOff, count, sizeEach) => {
    const total = count * sizeEach;
    return total <= 4 ? entryOff + 8 : tiffStart + view.getUint32(entryOff + 8, le);
  };

  const readRational = (off) => {
    if (off + 8 > end) return null;
    const num = view.getUint32(off, le);
    const den = view.getUint32(off + 4, le);
    return den === 0 ? null : num / den;
  };

  const readIfd = (relOff) => {
    const tags = {};
    const off = tiffStart + relOff;
    if (off + 2 > end) return tags;
    const count = view.getUint16(off, le);
    for (let i = 0; i < count; i += 1) {
      const eOff = off + 2 + i * 12;
      if (eOff + 12 > end) break;
      const tag = view.getUint16(eOff, le);
      const type = view.getUint16(eOff + 2, le);
      const num = view.getUint32(eOff + 4, le);
      tags[tag] = { eOff, type, num };
    }
    return tags;
  };

  const getStr = (entry) => {
    if (!entry || entry.type !== 2) return '';
    return readAscii(readValOff(entry.eOff, entry.num, 1), entry.num);
  };

  const getNum = (entry) => {
    if (!entry) return null;
    if (entry.type === 3) return view.getUint16(entry.eOff + 8, le);
    if (entry.type === 4) return view.getUint32(entry.eOff + 8, le);
    if (entry.type === 5) return readRational(readValOff(entry.eOff, entry.num, 8));
    return null;
  };

  const ifd0 = readIfd(ifd0Off);
  const make = getStr(ifd0[0x010f]);
  const model = getStr(ifd0[0x0110]);
  if (make && model) {
    const first = make.split(/\s+/)[0].toLowerCase();
    res.camera_model = model.toLowerCase().includes(first) ? model : `${make} ${model}`;
  } else {
    res.camera_model = model || make || '';
  }

  let dateStr = getStr(ifd0[0x0132]);
  if (ifd0[0x8769]) {
    const exifOff = getNum(ifd0[0x8769]);
    if (exifOff) {
      const exif = readIfd(exifOff);
      const dtOrig = getStr(exif[0x9003]) || getStr(exif[0x9004]);
      if (dtOrig) dateStr = dtOrig;
      const lens = getStr(exif[0xa434]);
      if (lens) res.lens_model = lens;
      const exp = getNum(exif[0x829a]);
      if (exp && exp > 0) {
        if (exp >= 1) {
          res.shutter_speed = `${Number.isInteger(exp) ? exp : exp.toFixed(1).replace(/\.0$/, '')}s`;
        } else {
          const den = Math.round(1 / exp);
          res.shutter_speed = den <= 1 ? '1s' : `1/${den}s`;
        }
      }
      const fn = getNum(exif[0x829d]);
      if (fn && fn > 0) {
        res.aperture = `f/${Number.isInteger(fn) ? fn : fn.toFixed(1).replace(/\.0$/, '')}`;
      }
      const fl = getNum(exif[0x920a]) || getNum(exif[0xa405]);
      if (fl && fl > 0) res.focal_length = `${Math.round(fl)}mm`;
      const iso = getNum(exif[0x8827]) || getNum(exif[0x8833]);
      if (iso && iso > 0) res.iso = `ISO ${Math.round(iso)}`;
    }
  }

  if (dateStr) {
    const dm = dateStr.match(/(\d{4})[:\-/](\d{2})[:\-/](\d{2})/);
    if (dm) res.shot_date = `${dm[1]}-${dm[2]}-${dm[3]}`;
  }

  if (ifd0[0x8825]) {
    const gpsOff = getNum(ifd0[0x8825]);
    if (gpsOff) {
      const gps = readIfd(gpsOff);
      const readDms = (entry, refEntry) => {
        if (!entry || entry.type !== 5 || entry.num < 3) return null;
        const base = readValOff(entry.eOff, 3, 8);
        const d = readRational(base);
        const m = readRational(base + 8);
        const s = readRational(base + 16);
        if (d == null || m == null || s == null) return null;
        let dec = d + m / 60 + s / 3600;
        const ref = getStr(refEntry).toUpperCase();
        if (ref === 'S' || ref === 'W') dec = -dec;
        return Number(dec.toFixed(6));
      };
      const lat = readDms(gps[0x0002], gps[0x0001]);
      const lon = readDms(gps[0x0004], gps[0x0003]);
      if (lat != null && lon != null) {
        res.latitude = lat;
        res.longitude = lon;
      }
    }
  }
}
