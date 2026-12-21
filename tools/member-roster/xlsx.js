const textEncoder = new TextEncoder();

const CORE_COLUMNS = [
  { key: '__index', header: '序號', align: 'center', minWidth: 8 },
  { key: 'name', header: '姓名', align: 'left', minWidth: 14 },
  { key: 'gender', header: '性別', align: 'center', minWidth: 9 },
  { key: 'phone', header: '聯絡電話', align: 'left', minWidth: 16 },
  { key: 'nationalId', header: '身分證字號', align: 'left', minWidth: 16 },
  { key: 'birthDate', header: '出生年月日', align: 'center', minWidth: 15 },
  { key: 'passportNo', header: '護照號碼', align: 'left', minWidth: 16 },
];

const EXTENDED_COLUMNS = [
  { key: 'englishName', header: '英文姓名', align: 'left', minWidth: 20 },
  { key: 'note', header: '備註', align: 'left', minWidth: 18 },
];

export function sanitizeSheetName(name) {
  const cleaned = String(name ?? '')
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31);
  return cleaned || '人員名單';
}

export function sanitizeFilename(name) {
  const cleaned = String(name ?? '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  return cleaned || '人員名單';
}

export function resolveExportColumns(records = [], includeAllExtended = false) {
  const cols = [...CORE_COLUMNS];
  for (const col of EXTENDED_COLUMNS) {
    if (includeAllExtended) {
      cols.push(col);
      continue;
    }
    const hasValue = records.some((r) => String(r?.[col.key] ?? '').trim() !== '');
    if (hasValue) {
      cols.push(col);
    }
  }
  return cols;
}

function stripIllegalXmlChars(value) {
  // Remove XML 1.0 illegal control characters (keep tab \x09, LF \x0A, CR \x0D)
  return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
}

function escapeXml(value) {
  return stripIllegalXmlChars(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnIndexToLetter(index) {
  let n = index + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function measureDisplayWidth(text) {
  const s = String(text ?? '');
  let width = 0;
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0;
    // Wide CJK / fullwidth characters count as 2, others as 1.15
    if (
      (code >= 0x1100 && code <= 0x115f) ||
      (code >= 0x2e80 && code <= 0xa4cf) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe10 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0xffe0 && code <= 0xffe6)
    ) {
      width += 2;
    } else {
      width += 1.15;
    }
  }
  return width;
}

function computeColumnWidths(columns, rows) {
  return columns.map((col, colIdx) => {
    let maxW = measureDisplayWidth(col.header);
    for (const row of rows) {
      const w = measureDisplayWidth(row[colIdx]);
      if (w > maxW) maxW = w;
    }
    const padded = Math.ceil(maxW + 3);
    return Math.min(48, Math.max(col.minWidth || 10, padded));
  });
}

function buildRows(columns, records) {
  return records.map((record, idx) =>
    columns.map((col) => {
      if (col.key === '__index') return String(idx + 1);
      return stripIllegalXmlChars(record?.[col.key] ?? '');
    })
  );
}

function buildInlineCell(ref, value, styleIndex) {
  const safe = escapeXml(value);
  const preserve = /^\s|\s$|\n|\r/.test(safe) ? ' xml:space="preserve"' : '';
  return `<c r="${ref}" t="inlineStr" s="${styleIndex}"><is><t${preserve}>${safe}</t></is></c>`;
}

function buildContentTypesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;
}

function buildRootRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
}

function buildWorkbookXml(sheetName) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;
}

function buildWorkbookRelsXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
}

function buildStylesXml() {
  // cellXfs indices:
  // 0 = default
  // 1 = header (bold white text, #1E3A5F fill, thin border, centered)
  // 2 = text cell (numFmtId="49" @, thin border, left aligned)
  // 3 = text cell (numFmtId="49" @, thin border, centered - for index/gender/birthDate)
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font>
      <sz val="11"/>
      <color rgb="FF0F172A"/>
      <name val="Microsoft JhengHei"/>
    </font>
    <font>
      <b/>
      <sz val="11"/>
      <color rgb="FFFFFFFF"/>
      <name val="Microsoft JhengHei"/>
    </font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FF1E3A5F"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="0"/>
    </xf>
    <xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" wrapText="0"/>
    </xf>
    <xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="0"/>
    </xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;
}

function buildWorksheetXml(columns, rows) {
  const colWidths = computeColumnWidths(columns, rows);
  const colsXml = colWidths
    .map((width, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`)
    .join('');

  const lastColLetter = columnIndexToLetter(columns.length - 1);
  const lastRowNum = Math.max(1, rows.length + 1);

  const headerCells = columns
    .map((col, colIdx) => buildInlineCell(`${columnIndexToLetter(colIdx)}1`, col.header, 1))
    .join('');
  const headerRowXml = `<row r="1" ht="26" customHeight="1">${headerCells}</row>`;

  const dataRowsXml = rows
    .map((row, rowIdx) => {
      const excelRowNum = rowIdx + 2;
      const cells = row
        .map((val, colIdx) => {
          const styleIdx = columns[colIdx].align === 'center' ? 3 : 2;
          return buildInlineCell(`${columnIndexToLetter(colIdx)}${excelRowNum}`, val, styleIdx);
        })
        .join('');
      return `<row r="${excelRowNum}" ht="22" customHeight="1">${cells}</row>`;
    })
    .join('');

  // Strict OOXML element order: sheetViews -> sheetFormatPr -> cols -> sheetData -> autoFilter
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="22"/>
  <cols>${colsXml}</cols>
  <sheetData>${headerRowXml}${dataRowsXml}</sheetData>
  <autoFilter ref="A1:${lastColLetter}${lastRowNum}"/>
</worksheet>`;
}

// IEEE CRC-32 lookup table
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function getDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((Math.floor(date.getSeconds() / 2)) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

function buildZipBytes(files) {
  const { dosTime, dosDate } = getDosDateTime();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = textEncoder.encode(file.path);
    const dataBytes = textEncoder.encode(file.content);
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local file header (30 bytes + filename)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lfhView = new DataView(lfh.buffer);
    lfhView.setUint32(0, 0x04034b50, true); // Signature
    lfhView.setUint16(4, 20, true);         // Version needed (2.0)
    lfhView.setUint16(6, 0, true);          // Flags
    lfhView.setUint16(8, 0, true);          // Compression method: STORE (0)
    lfhView.setUint16(10, dosTime, true);
    lfhView.setUint16(12, dosDate, true);
    lfhView.setUint32(14, crc, true);
    lfhView.setUint32(18, size, true);      // Compressed size
    lfhView.setUint32(22, size, true);      // Uncompressed size
    lfhView.setUint16(26, nameBytes.length, true);
    lfhView.setUint16(28, 0, true);         // Extra field length
    lfh.set(nameBytes, 30);

    localParts.push(lfh, dataBytes);

    // Central directory header (46 bytes + filename)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cdhView = new DataView(cdh.buffer);
    cdhView.setUint32(0, 0x02014b50, true); // Signature
    cdhView.setUint16(4, 20, true);         // Version made by
    cdhView.setUint16(6, 20, true);         // Version needed
    cdhView.setUint16(8, 0, true);          // Flags
    cdhView.setUint16(10, 0, true);         // Compression method: STORE (0)
    cdhView.setUint16(12, dosTime, true);
    cdhView.setUint16(14, dosDate, true);
    cdhView.setUint32(16, crc, true);
    cdhView.setUint32(20, size, true);      // Compressed size
    cdhView.setUint32(24, size, true);      // Uncompressed size
    cdhView.setUint16(28, nameBytes.length, true);
    cdhView.setUint16(30, 0, true);         // Extra field length
    cdhView.setUint16(32, 0, true);         // Comment length
    cdhView.setUint16(34, 0, true);         // Disk number start
    cdhView.setUint16(36, 0, true);         // Internal file attrs
    cdhView.setUint32(38, 0, true);         // External file attrs
    cdhView.setUint32(42, offset, true);    // Local header offset
    cdh.set(nameBytes, 46);

    centralParts.push(cdh);
    offset += lfh.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, files.length, true);
  eocdView.setUint16(10, files.length, true);
  eocdView.setUint32(12, centralSize, true);
  eocdView.setUint32(16, offset, true);
  eocdView.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let pos = 0;
  for (const part of localParts) {
    output.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    output.set(part, pos);
    pos += part.length;
  }
  output.set(eocd, pos);
  return output;
}

export function buildXlsxBytes({ title = '人員名單', records = [], includeAllExtended = false } = {}) {
  const sheetName = sanitizeSheetName(title);
  const columns = resolveExportColumns(records, includeAllExtended);
  const rows = buildRows(columns, records);

  const files = [
    { path: '[Content_Types].xml', content: buildContentTypesXml() },
    { path: '_rels/.rels', content: buildRootRelsXml() },
    { path: 'xl/workbook.xml', content: buildWorkbookXml(sheetName) },
    { path: 'xl/_rels/workbook.xml.rels', content: buildWorkbookRelsXml() },
    { path: 'xl/styles.xml', content: buildStylesXml() },
    { path: 'xl/worksheets/sheet1.xml', content: buildWorksheetXml(columns, rows) },
  ];

  return buildZipBytes(files);
}

export function buildXlsxBlob(options) {
  const bytes = buildXlsxBytes(options);
  return new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function escapeCsvCell(value, preserveLeadingZero = false) {
  let text = String(value ?? '');
  // Neutralize formula injection
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (preserveLeadingZero && /^0\d+$/.test(text)) {
    return `="${text}"`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsvString({ records = [], includeAllExtended = false } = {}) {
  const columns = resolveExportColumns(records, includeAllExtended);
  const rows = buildRows(columns, records);
  const headerLine = columns.map((col) => escapeCsvCell(col.header)).join(',');
  const dataLines = rows.map((row) =>
    row
      .map((val, idx) => {
        const key = columns[idx].key;
        const preserveZero = key === 'passportNo' || key === 'phone' || key === 'nationalId';
        return escapeCsvCell(val, preserveZero);
      })
      .join(',')
  );
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export function buildCsvBlob(options) {
  const csv = buildCsvString(options);
  return new Blob([csv], { type: 'text/csv;charset=utf-8' });
}
