import {
  normalizeEnglishName,
  normalizeUpperCompact,
  validateTaiwanId,
} from './validators.js';

const MRZ_WEIGHTS = [7, 3, 1];

const DIGIT_FIX_MAP = {
  O: '0',
  Q: '0',
  D: '0',
  I: '1',
  L: '1',
  '|': '1',
  Z: '2',
  S: '5',
  G: '6',
  B: '8',
};

const LETTER_FIX_MAP = {
  0: 'O',
  1: 'I',
  2: 'Z',
  5: 'S',
  6: 'G',
  8: 'B',
};

const NON_NAME_KEYWORDS = new Set([
  '中華民國',
  '國民身分證',
  '身分證',
  '身分證字號',
  '統一編號',
  '出生年月日',
  '出生日期',
  '出生',
  '生日',
  '發證日期',
  '發證',
  '姓名',
  '性別',
  '護照',
  '護照號碼',
  '英文姓名',
  '英文名',
  '聯絡電話',
  '手機',
  '電話',
  '備註',
  '民國',
  '臺灣',
  '台灣',
  '戶籍',
  '住址',
  '地址',
  '配偶',
  '父',
  '母',
  '役別',
  '男',
  '女',
  '其他',
  '初發',
  '換發',
  '補發',
  '初領',
  '換領',
  '補領',
  '國籍',
  '居留證',
  '中華民國護照',
]);

function mrzCharValue(ch) {
  if (ch === '<') return 0;
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48; // 0-9
  if (code >= 65 && code <= 90) return code - 55; // A=10..Z=35
  return 0;
}

export function computeMrzCheckDigit(str) {
  let sum = 0;
  for (let i = 0; i < str.length; i += 1) {
    sum += mrzCharValue(str[i]) * MRZ_WEIGHTS[i % 3];
  }
  return String(sum % 10);
}

function repairDigits(str) {
  return String(str ?? '')
    .split('')
    .map((ch) => DIGIT_FIX_MAP[ch] ?? ch)
    .join('');
}

function repairLetters(str) {
  return String(str ?? '')
    .split('')
    .map((ch) => LETTER_FIX_MAP[ch] ?? ch)
    .join('');
}

function padRight(str, len, ch = '<') {
  return str.length >= len ? str.slice(0, len) : str + ch.repeat(len - str.length);
}

function normalizeMrzCandidateLine(line) {
  return String(line ?? '')
    .toUpperCase()
    .replace(/[«‹＜〈《]/g, '<')
    .replace(/[»›＞〉》]/g, '<')
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9<]/g, '');
}

function repairPassportNumber(rawField, expectedCheck, nationality) {
  const cleanField = padRight(rawField, 9, '<');
  const checkDigit = repairDigits(expectedCheck);

  if (/^\d$/.test(checkDigit) && computeMrzCheckDigit(cleanField) === checkDigit) {
    return {
      value: cleanField.replace(/<+$/g, ''),
      verified: true,
    };
  }

  // Taiwan passport numbers are 9 numeric digits (e.g. 3xxxxxxxx)
  if (nationality === 'TWN') {
    const allDigits = repairDigits(cleanField);
    if (/^\d$/.test(checkDigit) && computeMrzCheckDigit(allDigits) === checkDigit) {
      return {
        value: allDigits.replace(/<+$/g, ''),
        verified: true,
      };
    }
  }

  // Try single-character OCR confusion swap to satisfy check digit
  const swaps = {
    O: '0', 0: 'O', Q: '0', D: '0',
    I: '1', 1: 'I', L: '1',
    Z: '2', 2: 'Z',
    S: '5', 5: 'S',
    G: '6', 6: 'G',
    B: '8', 8: 'B',
  };

  if (/^\d$/.test(checkDigit)) {
    const chars = cleanField.split('');
    for (let i = 0; i < chars.length; i += 1) {
      const alt = swaps[chars[i]];
      if (!alt) continue;
      const attempt = chars.slice();
      attempt[i] = alt;
      const joined = attempt.join('');
      if (computeMrzCheckDigit(joined) === checkDigit) {
        return {
          value: joined.replace(/<+$/g, ''),
          verified: true,
        };
      }
    }

    // Try all-digit repair even for non-TWN if mostly digits
    const digitCount = cleanField.replace(/[^0-9]/g, '').length;
    if (digitCount >= 5) {
      const allDigits = repairDigits(cleanField);
      if (computeMrzCheckDigit(allDigits) === checkDigit) {
        return {
          value: allDigits.replace(/<+$/g, ''),
          verified: true,
        };
      }
    }
  }

  // Fallback: if TWN, still prefer digit-repaired version
  const fallback = nationality === 'TWN' ? repairDigits(cleanField) : cleanField;
  return {
    value: fallback.replace(/<+$/g, ''),
    verified: false,
  };
}

function isValidCalendarDate(year, month, day) {
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function formatIsoDate(year, month, day) {
  if (!isValidCalendarDate(year, month, day)) return '';
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseMrzBirthDate(rawYYMMDD, rawCheck) {
  const digits = repairDigits(rawYYMMDD);
  const check = repairDigits(rawCheck);
  if (!/^\d{6}$/.test(digits)) {
    return { value: '', verified: false };
  }
  const yy = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  const dd = Number(digits.slice(4, 6));
  const currentYY = new Date().getFullYear() % 100;
  const year = yy <= currentYY ? 2000 + yy : 1900 + yy;
  const iso = formatIsoDate(year, mm, dd);
  if (!iso) return { value: '', verified: false };
  const verified = /^\d$/.test(check) && computeMrzCheckDigit(digits) === check;
  return { value: iso, verified };
}

function parseMrzName(line1) {
  const nameSection = line1.slice(5);
  const parts = nameSection.split('<<');
  const surnameRaw = repairLetters((parts[0] || '').replace(/<+/g, ' ').trim());
  const givenPart = parts.slice(1).join(' ');
  const givenTokens = givenPart
    .split('<')
    .map((t) => repairLetters(t).replace(/[^A-Z]/g, ''))
    .filter(Boolean);

  const surname = surnameRaw.replace(/[^A-Z\s-]/g, '').replace(/\s+/g, ' ').trim();
  if (!surname && givenTokens.length === 0) return '';
  if (givenTokens.length === 0) return surname;
  return normalizeEnglishName(`${surname}, ${givenTokens.join('-')}`);
}

function extractPersonalNationalId(rawPersonal) {
  const cleaned = String(rawPersonal ?? '').replace(/<+/g, '').trim();
  if (!cleaned) return '';

  const direct = validateTaiwanId(cleaned);
  if (direct.status === 'valid') return normalizeUpperCompact(cleaned);

  // Try repairing digits in positions 1..9 for Taiwan ID inside MRZ personal number
  if (cleaned.length >= 10) {
    const sub = cleaned.slice(0, 10);
    const repaired = `${repairLetters(sub[0])}${repairDigits(sub.slice(1))}`;
    if (validateTaiwanId(repaired).status === 'valid') {
      return repaired;
    }
  }
  return '';
}

export function parsePassportMrz(rawText) {
  const rawLines = String(rawText ?? '')
    .split(/\r?\n/)
    .map(normalizeMrzCandidateLine)
    .filter((line) => line.length >= 30);

  let bestPair = null;
  let bestScore = -1;

  for (let i = 0; i < rawLines.length - 1; i += 1) {
    const l1 = rawLines[i];
    const l2 = rawLines[i + 1];
    if (l1.length < 34 || l1.length > 52) continue;
    if (l2.length < 34 || l2.length > 52) continue;

    let score = 0;
    if (l1.startsWith('P<')) score += 6;
    else if (l1.startsWith('P')) score += 3;
    if (l1.includes('<<')) score += 4;
    if (l1.length === 44) score += 2;
    if (l2.length === 44) score += 2;
    if (/\d{6}/.test(l2.slice(12, 22))) score += 3;
    if (score >= 7 && score > bestScore) {
      bestScore = score;
      bestPair = [padRight(l1, 44, '<'), padRight(l2, 44, '<')];
    }
  }

  if (!bestPair) {
    return {
      found: false,
      fields: {},
      meta: {
        passportVerified: false,
        birthVerified: false,
        personalIdFound: false,
        rawLines: [],
      },
    };
  }

  const [line1, line2] = bestPair;
  const issuer = repairLetters(line1.slice(2, 5));
  const nationality = repairLetters(line2.slice(10, 13)) || issuer;

  const englishName = parseMrzName(line1);
  const passportRes = repairPassportNumber(line2.slice(0, 9), line2[9], nationality);
  const birthRes = parseMrzBirthDate(line2.slice(13, 19), line2[19]);
  const sexChar = line2[20];
  const gender = sexChar === 'M' ? '男' : sexChar === 'F' ? '女' : '';
  const personalId = extractPersonalNationalId(line2.slice(28, 42));

  const fields = {};
  if (englishName) fields.englishName = englishName;
  if (passportRes.value) fields.passportNo = normalizeUpperCompact(passportRes.value);
  if (birthRes.value) fields.birthDate = birthRes.value;
  if (gender) fields.gender = gender;
  if (personalId) fields.nationalId = personalId;

  return {
    found: Object.keys(fields).length > 0,
    fields,
    meta: {
      passportVerified: passportRes.verified,
      birthVerified: birthRes.verified,
      personalIdFound: Boolean(personalId),
      rawLines: [line1, line2],
    },
  };
}

function extractTaiwanIdFromText(text) {
  const candidates = [];
  // Standard contiguous or OCR-spaced pattern: letter + 1/2/8/9/A-D + 8 digits
  const pattern = /\b([A-Za-z])\s*([1289A-Da-d])\s*(\d[\s-]?\d[\s-]?\d[\s-]?\d[\s-]?\d[\s-]?\d[\s-]?\d[\s-]?\d)\b/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const candidate = normalizeUpperCompact(match[1] + match[2] + match[3].replace(/-/g, ''));
    if (candidate.length === 10) {
      candidates.push(candidate);
    }
  }

  // Prioritize valid checksum candidates
  for (const cand of candidates) {
    const check = validateTaiwanId(cand);
    if (check.status === 'valid') {
      return { value: cand, verified: true, inferredGender: check.inferredGender || '' };
    }
  }

  // Also check labeled ID with minor OCR digit slips (O->0, I/L->1)
  const labeled = text.match(/(?:身分證(?:字號)?|統一編號|證號|ID(?:\s*No\.?)?)\s*[:：#\s]*([A-Za-z][A-Za-z0-9\s]{8,12})/i);
  if (labeled) {
    const compact = normalizeUpperCompact(labeled[1]).slice(0, 10);
    if (compact.length === 10) {
      const repaired = `${repairLetters(compact[0])}${compact[1]}${repairDigits(compact.slice(2))}`;
      const check = validateTaiwanId(repaired);
      if (check.status === 'valid') {
        return { value: repaired, verified: true, inferredGender: check.inferredGender || '' };
      }
      return { value: repaired, verified: false, inferredGender: check.inferredGender || '' };
    }
  }

  if (candidates.length > 0) {
    const check = validateTaiwanId(candidates[0]);
    return { value: candidates[0], verified: false, inferredGender: check.inferredGender || '' };
  }

  return { value: '', verified: false, inferredGender: '' };
}

function extractPhoneFromText(text) {
  // Taiwan mobile: 09xx-xxx-xxx or +886 9xx xxx xxx
  const intlMobile = text.match(/(?:\+?886[-\s]?)0?(9\d{2})[-\s]?(\d{3})[-\s]?(\d{3})\b/);
  if (intlMobile) {
    return `0${intlMobile[1]}${intlMobile[2]}${intlMobile[3]}`;
  }
  const twMobile = text.match(/(?<!\d)(09\d{2})[-\s]?(\d{3})[-\s]?(\d{3})(?!\d)/);
  if (twMobile) {
    return `${twMobile[1]}${twMobile[2]}${twMobile[3]}`;
  }
  const labeled = text.match(/(?:聯絡電話|電話|手機|TEL|Phone|Mobile)\s*[:：]?\s*([+\d][\d\s()-]{6,18}\d)/i);
  if (labeled) {
    return labeled[1].replace(/\s+/g, '');
  }
  return '';
}

function extractBirthDateFromText(text) {
  // 1. ROC calendar: 民國 82 年 5 月 18 日 (also handles OCR spacing)
  const rocFull = text.match(/民\s*國\s*(\d{2,3})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
  if (rocFull) {
    const iso = formatIsoDate(Number(rocFull[1]) + 1911, Number(rocFull[2]), Number(rocFull[3]));
    if (iso) return iso;
  }

  // 2. Western calendar with separators or CJK: 1993/05/18, 1993-5-18, 1993年5月18日
  const western = text.match(/(19\d{2}|20\d{2})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})\s*日?/);
  if (western) {
    const iso = formatIsoDate(Number(western[1]), Number(western[2]), Number(western[3]));
    if (iso) return iso;
  }

  // 3. Labeled ROC shorthand: 生日 82/05/18 or 出生 82.5.18
  const rocLabeled = text.match(/(?:出生(?:年月日|日期)?|生日)\s*[:：]?\s*(\d{2,3})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})\s*日?/);
  if (rocLabeled) {
    const y = Number(rocLabeled[1]);
    const fullYear = y >= 1900 ? y : y + 1911;
    const iso = formatIsoDate(fullYear, Number(rocLabeled[2]), Number(rocLabeled[3]));
    if (iso) return iso;
  }

  // 4. Labeled compact 8-digit Western: 生日 19930518
  const compactWestern = text.match(/(?:出生(?:年月日|日期)?|生日|DOB)\s*[:：]?\s*(19\d{2}|20\d{2})(\d{2})(\d{2})\b/i);
  if (compactWestern) {
    const iso = formatIsoDate(
      Number(compactWestern[1]),
      Number(compactWestern[2]),
      Number(compactWestern[3])
    );
    if (iso) return iso;
  }

  // 5. Labeled compact 6-7 digit ROC: 生日 820518 or 0820518
  const compactRoc = text.match(/(?:出生(?:年月日|日期)?|生日|民國)\s*[:：]?\s*0?(\d{2,3})(\d{2})(\d{2})\b/);
  if (compactRoc) {
    const y = Number(compactRoc[1]);
    if (y >= 10 && y <= 125) {
      const iso = formatIsoDate(y + 1911, Number(compactRoc[2]), Number(compactRoc[3]));
      if (iso) return iso;
    }
  }

  return '';
}

function extractPassportFromText(text, excludeSet) {
  const labeled = text.match(/(?:護照(?:號碼|編號)?|Passport(?:\s*No\.?)?)\s*[:：#\s]*([A-Za-z0-9-]{6,15})/i);
  if (labeled) {
    const cand = normalizeUpperCompact(labeled[1]);
    if (cand && !excludeSet.has(cand) && !/^09\d{8}$/.test(cand)) {
      return cand;
    }
  }
  return '';
}

function extractGenderFromText(text) {
  const labeled = text.match(/(?:性別|Sex|Gender)\s*[:：]?\s*(男|女|其他|Male|Female|M|F)\b/i);
  if (labeled) {
    const v = labeled[1].toUpperCase();
    if (v === '男' || v === 'M' || v === 'MALE') return '男';
    if (v === '女' || v === 'F' || v === 'FEMALE') return '女';
    if (v === '其他') return '其他';
  }
  const standalone = text.match(/(?:^|[\s,，、/|])(男|女)(?:$|[\s,，、/|])/m);
  if (standalone) {
    return standalone[1];
  }
  return '';
}

function extractEnglishNameFromText(text) {
  const labeled = text.match(/(?:英文(?:姓名|名)|English\s*Name)\s*[:：]?\s*([A-Za-z][A-Za-z,.\-\s]{2,60})/i);
  if (labeled) {
    const cleaned = labeled[1].split(/\r?\n/)[0].trim();
    if (cleaned.length >= 3) return normalizeEnglishName(cleaned);
  }
  return '';
}

function cleanNameToken(raw) {
  const trimmed = String(raw ?? '')
    .split(/\r?\n/)[0]
    .replace(/(?:性別|出生|生日|聯絡電話|電話|手機|身分證|統一編號|護照|英文|備註).*$/g, '')
    .trim();
  if (!trimmed) return '';
  // Collapse spaces inserted by OCR between CJK characters (e.g. "王 小 明" -> "王小明")
  if (/^[\u4e00-\u9fff·•\s]+$/.test(trimmed)) {
    const compact = trimmed.replace(/\s+/g, '');
    if (compact.length >= 2 && compact.length <= 6 && !NON_NAME_KEYWORDS.has(compact)) {
      return compact;
    }
    return '';
  }
  return trimmed.slice(0, 40);
}

function extractNameFromText(text, mode = 'auto') {
  // 1. Explicit label: 姓名: 王小明
  const labeled = text.match(/姓\s*名\s*[:：]?\s*([^\r\n,，、|]{2,24})/);
  if (labeled) {
    const cleaned = cleanNameToken(labeled[1]);
    if (cleaned) return cleaned;
  }

  // 2. Unlabeled heuristic (for LINE messages like "王小明 0912345678 A123456789 ...")
  if (mode !== 'passport') {
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
      const tokens = line
        .replace(/[，,、/|：:]/g, ' ')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean);

      for (const token of tokens) {
        if (!/^[\u4e00-\u9fff]{2,4}$/.test(token)) continue;
        if (NON_NAME_KEYWORDS.has(token)) continue;
        if (/(?:民國|身分|編號|日期|護照|電話|手機|地址|戶籍|備註|公司|大學|國小|國中|高中|台灣|臺灣|台北|新北|桃園|台中|台南|高雄)/.test(token)) {
          continue;
        }
        return token;
      }
    }
  }

  return '';
}

function extractNoteFromText(text) {
  const labeled = text.match(/(?:備註|Note|Remark)\s*[:：]\s*([^\r\n]{1,120})/i);
  return labeled ? labeled[1].trim() : '';
}

export function parseSmartText(rawText, { mode = 'auto' } = {}) {
  const text = String(rawText ?? '').trim();
  if (!text) {
    return {
      fields: {},
      matchedKeys: [],
      source: 'text',
      badges: [],
      rawText: '',
    };
  }

  const mrz = parsePassportMrz(text);
  const fields = { ...mrz.fields };
  const badges = [];

  if (mrz.found) {
    if (mrz.meta.passportVerified) badges.push('護照 MRZ 校驗通過 ✓');
    else badges.push('已讀取護照機讀碼（請核對號碼）');
    if (mrz.meta.birthVerified) badges.push('生日校驗通過 ✓');
    if (mrz.meta.personalIdFound) badges.push('從護照自動抓出身分證 ✓');
  }

  // National ID
  if (!fields.nationalId) {
    const idRes = extractTaiwanIdFromText(text);
    if (idRes.value) {
      fields.nationalId = idRes.value;
      if (idRes.verified) badges.push('身分證檢核通過 ✓');
      if (!fields.gender && idRes.inferredGender) {
        fields.gender = idRes.inferredGender;
      }
    }
  }

  // Phone
  const phone = extractPhoneFromText(text);
  if (phone) fields.phone = phone;

  // Birth Date
  if (!fields.birthDate) {
    const birthDate = extractBirthDateFromText(text);
    if (birthDate) fields.birthDate = birthDate;
  }

  // Passport Number (labeled fallback if not from MRZ)
  if (!fields.passportNo) {
    const exclude = new Set([fields.nationalId, fields.phone].filter(Boolean));
    const passportNo = extractPassportFromText(text, exclude);
    if (passportNo) fields.passportNo = passportNo;
  }

  // Gender
  if (!fields.gender) {
    const gender = extractGenderFromText(text);
    if (gender) fields.gender = gender;
  }

  // English Name
  if (!fields.englishName) {
    const englishName = extractEnglishNameFromText(text);
    if (englishName) fields.englishName = englishName;
  }

  // Name
  const name = extractNameFromText(text, mode);
  if (name) fields.name = name;

  // Note
  const note = extractNoteFromText(text);
  if (note) fields.note = note;

  const matchedKeys = Object.keys(fields).filter((k) => Boolean(fields[k]));
  const hasNonMrz = matchedKeys.some((k) => !mrz.fields[k]);
  const source = mrz.found ? (hasNonMrz ? 'mixed' : 'mrz') : 'text';

  return {
    fields,
    matchedKeys,
    source,
    badges,
    rawText: text,
  };
}
