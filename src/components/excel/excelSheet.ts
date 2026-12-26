/**
 * @description Sample Excel download and bulk sheet parsing for creation pages.
 */

export type ExcelColumn = {
  key: string;
  header: string;
  sample: string;
  required?: boolean;
};

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const saveBlob = (content: BlobPart, type: string, fileName: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

const cellXml = (value: string) =>
  `<Cell><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`;

export const downloadSampleExcel = (fileName: string, title: string, columns: ExcelColumn[]) => {
  const header = columns.map((column) => cellXml(column.header)).join('');
  const sample = columns.map((column) => cellXml(column.sample)).join('');
  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Sample">
    <Table>
      <Row>${header}</Row>
      <Row>${sample}</Row>
    </Table>
  </Worksheet>
  <Worksheet ss:Name="Notes">
    <Table>
      <Row>${cellXml(title)}</Row>
      <Row>${cellXml('Keep the header row. Add one record on each row under the headers.')}</Row>
      <Row>${cellXml('Required columns: ' + columns.filter((column) => column.required).map((column) => column.header).join(', '))}</Row>
    </Table>
  </Worksheet>
</Workbook>`;
  saveBlob(xml, 'application/vnd.ms-excel', `${fileName}.xls`);
};

const normalizeHeader = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');

const rowsFromMatrix = (matrix: string[][], columns: ExcelColumn[]) => {
  if (!matrix.length) return [];
  const headerIndex = matrix.findIndex((row) =>
    row.some((cell) => columns.some((column) => normalizeHeader(cell) === normalizeHeader(column.header)))
  );
  if (headerIndex < 0) {
    throw new Error('The sheet header row was not found. Download the sample Excel and use those column names.');
  }
  const headers = matrix[headerIndex].map((cell) => normalizeHeader(cell));
  return matrix
    .slice(headerIndex + 1)
    .map((row) => {
      const record: Record<string, string> = {};
      columns.forEach((column) => {
        const index = headers.indexOf(normalizeHeader(column.header));
        record[column.key] = index >= 0 ? String(row[index] ?? '').trim() : '';
      });
      return record;
    })
    .filter((record) => Object.values(record).some((value) => value));
};

const parseCsv = (text: string) => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n') {
      row.push(cell.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ''));
    rows.push(row);
  }
  return rows;
};

const parseSpreadsheetMl = (text: string) => {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const sheet =
    [...doc.getElementsByTagName('Worksheet')].find((node) => node.getAttribute('ss:Name') !== 'Notes') ??
    doc.getElementsByTagName('Worksheet')[0];
  if (!sheet) return [];
  return [...sheet.getElementsByTagName('Row')].map((row) =>
    [...row.getElementsByTagName('Cell')].map((cell) => cell.textContent?.trim() ?? '')
  );
};

const parseHtmlTable = (text: string) => {
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const table = doc.querySelector('table');
  if (!table) return [];
  return [...table.querySelectorAll('tr')].map((row) =>
    [...row.querySelectorAll('th,td')].map((cell) => cell.textContent?.trim() ?? '')
  );
};

const u16 = (view: DataView, offset: number) => view.getUint16(offset, true);
const u32 = (view: DataView, offset: number) => view.getUint32(offset, true);

const inflateRaw = async (data: Uint8Array) => {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const stream = new Blob([copy.buffer as ArrayBuffer]).stream().pipeThrough(
    new DecompressionStream('deflate-raw')
  );
  return new Uint8Array(await new Response(stream).arrayBuffer());
};

const readZip = async (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i -= 1) {
    if (u32(view, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('The Excel file could not be read.');
  const count = u16(view, eocd + 10);
  let offset = u32(view, eocd + 16);
  const files = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i += 1) {
    if (u32(view, offset) !== 0x02014b50) break;
    const method = u16(view, offset + 10);
    const compressed = u32(view, offset + 20);
    const nameLen = u16(view, offset + 28);
    const extraLen = u16(view, offset + 30);
    const commentLen = u16(view, offset + 32);
    const localOffset = u32(view, offset + 42);
    const name = new TextDecoder().decode(bytes.slice(offset + 46, offset + 46 + nameLen));
    const localNameLen = u16(view, localOffset + 26);
    const localExtraLen = u16(view, localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const payload = bytes.slice(dataStart, dataStart + compressed);
    const content = method === 0 ? payload : method === 8 ? await inflateRaw(payload) : null;
    if (content) files.set(name, content);
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return files;
};

const decodeXml = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

const parseXlsx = async (buffer: ArrayBuffer) => {
  const files = await readZip(buffer);
  const sharedXml = files.get('xl/sharedStrings.xml');
  const shared: string[] = [];
  if (sharedXml) {
    const doc = new DOMParser().parseFromString(decodeXml(sharedXml), 'application/xml');
    [...doc.getElementsByTagName('si')].forEach((item) => {
      shared.push(item.textContent ?? '');
    });
  }
  const sheetName =
    [...files.keys()].find((name) => /^xl\/worksheets\/sheet1\.xml$/i.test(name)) ??
    [...files.keys()].find((name) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(name));
  if (!sheetName) throw new Error('The Excel workbook has no sheet.');
  const doc = new DOMParser().parseFromString(decodeXml(files.get(sheetName)!), 'application/xml');
  const rows: string[][] = [];
  [...doc.getElementsByTagName('row')].forEach((row) => {
    const values: string[] = [];
    [...row.getElementsByTagName('c')].forEach((cell) => {
      const ref = cell.getAttribute('r') ?? '';
      const letters = ref.replace(/\d+/g, '');
      let index = 0;
      for (let i = 0; i < letters.length; i += 1) index = index * 26 + (letters.charCodeAt(i) - 64);
      const type = cell.getAttribute('t');
      const raw = cell.getElementsByTagName('v')[0]?.textContent ?? cell.textContent ?? '';
      const value = type === 's' ? shared[Number(raw)] ?? '' : raw;
      values[Math.max(0, index - 1)] = String(value).trim();
    });
    rows.push(values.map((value) => value ?? ''));
  });
  return rows;
};

export const parseExcelFile = async (file: File, columns: ExcelColumn[]) => {
  const name = file.name.toLowerCase();
  let matrix: string[][] = [];
  if (name.endsWith('.csv') || file.type.includes('csv')) {
    matrix = parseCsv(await file.text());
  } else if (name.endsWith('.xlsx')) {
    matrix = await parseXlsx(await file.arrayBuffer());
  } else {
    const text = await file.text();
    matrix = text.includes('<Workbook') || text.includes('spreadsheet')
      ? parseSpreadsheetMl(text)
      : text.includes('<table')
        ? parseHtmlTable(text)
        : parseCsv(text);
  }
  const rows = rowsFromMatrix(matrix, columns);
  if (!rows.length) throw new Error('No data rows were found in the Excel sheet.');
  return rows;
};
