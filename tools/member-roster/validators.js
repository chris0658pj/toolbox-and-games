const TAIWAN_ID_LETTER_MAP = {
  A: 10, B: 11, C: 12, D: 13, E: 14, F: 15, G: 16, H: 17, I: 34,
  J: 18, K: 19, L: 20, M: 21, N: 22, O: 35, P: 23, Q: 24, R: 25,
  S: 26, T: 27, U: 28, V: 29, W: 32, X: 30, Y: 31, Z: 33,
};

const ID_WEIGHTS = [1, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];

export function normalizeUpperCompact(value) {
  return String(value ?? '')
    .replace(/\s+/g, '')
    .toUpperCase();
}

export function normalizeEnglishName(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

function checkWeightedSum(digits) {
  if (digits.length !== 11) return false;
  let sum = 0;
  for (let i = 0; i < 11; i += 1) {
    sum += digits[i] * ID_WEIGHTS[i];
  }
  return sum % 10 === 0;
}

function inferTaiwanIdGender(id) {
  if (/^[A-Z][18AC]\d{8}$/.test(id)) return '男';
  if (/^[A-Z][29BD]\d{8}$/.test(id)) return '女';
  return '';
}

function isBinaryGender(gender) {
  return gender === '男' || gender === '女';
}

export function validateTaiwanId(raw, selectedGender = '') {
  const id = normalizeUpperCompact(raw);
  if (!id) {
    return { status: 'empty', message: '' };
  }

  let type = '';
  let checksumValid = false;

  // 1. Taiwan National ID: [A-Z][12]\d{8}
  if (/^[A-Z][12]\d{8}$/.test(id)) {
    type = '台灣身分證';
    const first = TAIWAN_ID_LETTER_MAP[id[0]];
    const digits = [
      Math.floor(first / 10),
      first % 10,
      ...id.slice(1).split('').map(Number),
    ];
    checksumValid = checkWeightedSum(digits);
  } else if (/^[A-Z][89]\d{8}$/.test(id)) {
    // 2. New-style Resident Certificate (UI No.): [A-Z][89]\d{8}
    type = '新式居留證';
    const first = TAIWAN_ID_LETTER_MAP[id[0]];
    const digits = [
      Math.floor(first / 10),
      first % 10,
      ...id.slice(1).split('').map(Number),
    ];
    checksumValid = checkWeightedSum(digits);
  } else if (/^[A-Z][A-D]\d{8}$/.test(id)) {
    // 3. Old-style Resident Certificate: [A-Z][A-D]\d{8}
    type = '舊式居留證';
    const first = TAIWAN_ID_LETTER_MAP[id[0]];
    const second = TAIWAN_ID_LETTER_MAP[id[1]];
    const digits = [
      Math.floor(first / 10),
      first % 10,
      second % 10,
      ...id.slice(2).split('').map(Number),
    ];
    checksumValid = checkWeightedSum(digits);
  }

  const inferredGender = inferTaiwanIdGender(id);
  const genderMismatch =
    Boolean(inferredGender) &&
    isBinaryGender(selectedGender) &&
    selectedGender !== inferredGender;

  if (checksumValid) {
    if (genderMismatch) {
      return {
        status: 'warn',
        type,
        inferredGender,
        message: `證號第 2 碼代表「${inferredGender}」，與所選性別「${selectedGender}」不符（仍可儲存）`,
      };
    }
    return {
      status: 'valid',
      type,
      inferredGender,
      message: `${type}（${inferredGender}）格式與檢核碼正確`,
    };
  }

  if (genderMismatch) {
    return {
      status: 'warn',
      inferredGender,
      message: `檢核碼有誤，且證號第 2 碼代表「${inferredGender}」與所選性別「${selectedGender}」不符（仍可儲存）`,
    };
  }

  return {
    status: 'warn',
    message: '非標準台灣身分證／居留證格式或檢核碼有誤（仍可儲存）',
  };
}

export function validatePassport(raw) {
  const passport = normalizeUpperCompact(raw);
  if (!passport) {
    return { status: 'empty', message: '' };
  }
  if (/^[A-Z0-9-]{5,18}$/.test(passport)) {
    return { status: 'valid', message: '' };
  }
  return {
    status: 'warn',
    message: '建議僅輸入英文字母與數字（5–18 碼），仍可儲存',
  };
}

export function findDuplicates(records, candidate, excludeId = null) {
  const passportNo = normalizeUpperCompact(candidate?.passportNo);
  const nationalId = normalizeUpperCompact(candidate?.nationalId);
  const matches = [];

  if (!passportNo && !nationalId) {
    return matches;
  }

  for (const record of records) {
    if (excludeId && record.id === excludeId) continue;

    if (passportNo && normalizeUpperCompact(record.passportNo) === passportNo) {
      matches.push({
        field: 'passportNo',
        label: '護照號碼',
        value: passportNo,
        existingName: record.name || '未命名',
        existingId: record.id,
      });
    }

    if (nationalId && normalizeUpperCompact(record.nationalId) === nationalId) {
      matches.push({
        field: 'nationalId',
        label: '身分證字號',
        value: nationalId,
        existingName: record.name || '未命名',
        existingId: record.id,
      });
    }
  }

  return matches;
}

export function maskSensitiveValue(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (text.length <= 4) return '•'.repeat(text.length);
  return `${'•'.repeat(text.length - 4)}${text.slice(-4)}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
