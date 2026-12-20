
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  logLevel: 'error',
  appType: 'custom',
});
after(() => server.close());

const {
  FEATURE_COLUMNS,
  MAX_FILE_BYTES,
  createDemoDataset,
  readCsv,
  formatSize,
} = await server.ssrLoadModule('/src/batch/data.ts');

function csvFile(content, name = 'transactions.csv') {
  return new File([content], name, { type: 'text/csv' });
}

test('sample dataset has exactly the required features and 100 rows', () => {
  const sample = createDemoDataset();

  assert.equal(FEATURE_COLUMNS.length, 30);
  assert.equal(FEATURE_COLUMNS.includes('Class'), false);
  assert.equal(sample.source, 'sample');
  assert.equal(sample.rows.length, 100);
  assert.ok(
    sample.rows.every(
      (row) => row.length === 30 && row.every(Number.isFinite),
    ),
  );
});

test('reads quoted, reordered headers and numeric values with BOM and CRLF', async () => {
  const reversed = [...FEATURE_COLUMNS].reverse();

  const contents =
    '\uFEFF' +
    reversed.map((name) => `"${name}"`).join(',') +
    '\r\n' +
    reversed
      .map((name) => `"${FEATURE_COLUMNS.indexOf(name) + 1}"`)
      .join(',') +
    '\r\n';

  const dataset = await readCsv(csvFile(contents));

  assert.equal(dataset.source, 'upload');
  assert.deepEqual(
    dataset.rows[0],
    Array.from({ length: 30 }, (_, index) => index + 1),
  );
});

test('rejects class labels, missing columns, invalid numbers and malformed rows', async () => {
  const header = FEATURE_COLUMNS.join(',');
  const row = Array(30).fill('1').join(',');

  await assert.rejects(
    readCsv(csvFile(header + ',Class\n' + row + ',0')),
    /exactly/,
  );

  await assert.rejects(
    readCsv(csvFile(FEATURE_COLUMNS.slice(1).join(',') + '\n' + row)),
    /exactly/,
  );

  await assert.rejects(
    readCsv(csvFile(header + '\n' + row.replace('1', 'NaN'))),
    /Time must be a finite/,
  );

  await assert.rejects(
    readCsv(csvFile(header + '\n1,2')),
    /Expected 30/,
  );

  await assert.rejects(
    readCsv(csvFile(header + '\n"1')),
    /unclosed/,
  );

  await assert.rejects(
    readCsv(csvFile(header)),
    /at least one/,
  );
});

test('enforces file type and size limits', async () => {
  await assert.rejects(
    readCsv(csvFile('', 'data.txt')),
    /\.csv/,
  );

  await assert.rejects(
    readCsv({ name: 'data.csv', size: MAX_FILE_BYTES + 1 }),
    /50 MB/,
  );

  assert.equal(formatSize(1024), '1.0 KB');
});
