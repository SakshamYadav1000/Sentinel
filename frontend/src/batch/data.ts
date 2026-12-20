export const FEATURE_COLUMNS = [
  'Time',
  ...Array.from({ length: 28 }, (_, index) => `V${index + 1}`),
  'Amount',
];

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_ROWS = 100_000;

export interface Dataset {
  name: string;
  size: number | null;
  rows: number[][];
  source: 'upload' | 'sample';
}

export interface Prediction {
  transaction: number;
  classification: 'Fraudulent' | 'Legitimate';
  probability: number;
}

// Synthetic examples for exploring the interface. These are not model data.
export function createDemoDataset(): Dataset {
  const rows = Array.from({ length: 100 }, (_, row) =>
    FEATURE_COLUMNS.map((column, index) => {
      if (column === 'Time') return 100 + row * 125;
      if (column === 'Amount') return Number(((row * 17.43) % 950 + 12.5).toFixed(2));
      return Number((Math.sin((row + 1) * (index + 2)) * 2.5).toFixed(4));
    }),
  );
  return { name: 'Synthetic demo dataset', size: null, rows, source: 'sample' };
}

function parseRecords(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quoted = false;
  let closedQuote = false;

  const finishField = () => {
    record.push(field);
    field = '';
    closedQuote = false;
  };
  const finishRecord = () => {
    finishField();
    if (!(record.length === 1 && record[0] === '')) records.push(record);
    record = [];
    if (records.length > MAX_ROWS + 1) throw new Error('CSV exceeds the 100,000 transaction limit.');
  };

  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index++;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else {
        field += char;
      }
    } else if (char === ',') {
      finishField();
    } else if (char === '\n' || char === '\r') {
      finishRecord();
      if (char === '\r' && text[index + 1] === '\n') index++;
    } else if (char === '"' && field === '' && !closedQuote) {
      quoted = true;
    } else {
      if (closedQuote || char === '"') throw new Error('CSV contains invalid quoting.');
      field += char;
    }
  }
  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  if (field !== '' || record.length > 0 || closedQuote) finishRecord();
  return records;
}

export async function readCsv(file: File): Promise<Dataset> {
  if (!file.name.toLowerCase().endsWith('.csv')) throw new Error('Choose a file with a .csv extension.');
  if (file.size > MAX_FILE_BYTES) throw new Error('CSV exceeds the 50 MB file limit.');
  const records = parseRecords((await file.text()).replace(/^\uFEFF/, ''));
  if (records.length < 2) throw new Error('CSV must contain a header and at least one transaction.');
  const headers = records[0].map((header) => header.trim());
  if (headers.length !== FEATURE_COLUMNS.length || new Set(headers).size !== headers.length ||
      FEATURE_COLUMNS.some((column) => !headers.includes(column))) {
    throw new Error('CSV must contain exactly Time, V1–V28 and Amount, with no Class or extra columns.');
  }
  const positions = FEATURE_COLUMNS.map((column) => headers.indexOf(column));
  const rows = records.slice(1).map((record, index) => {
    if (record.length !== headers.length) {
      throw new Error(`Transaction ${index + 1} has ${record.length} columns. Expected 30.`);
    }
    return positions.map((position, columnIndex) => {
      const value = record[position].trim();
      const number = Number(value);
      if (!value || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) || !Number.isFinite(number)) {
        throw new Error(`Transaction ${index + 1}: ${FEATURE_COLUMNS[columnIndex]} must be a finite number.`);
      }
      return number;
    });
  });
  return { name: file.name, size: file.size, rows, source: 'upload'};
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
