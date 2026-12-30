const fs = require('fs');
const csv = require('csv-parser');
const ExcelJS = require('exceljs');

// Excel cells can be dates, hyperlinks, formulas or rich text: turn each into plain text.
function cellToString(value) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') {
    if (value.richText) return value.richText.map((part) => part.text).join('');
    return cellToString(value.text ?? value.result);
  }
  return String(value).trim();
}

function readCsv(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    const source = fs.createReadStream(filePath);
    source.on('error', reject);
    source
      .pipe(csv({
        mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '').trim(),
        mapValues: ({ value }) => value.trim(),
      }))
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });
}

async function readXlsx(filePath) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];

  const headers = [];
  sheet.getRow(1).eachCell((cell, col) => { headers[col] = cellToString(cell.value); });

  const rows = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const record = {};
    headers.forEach((header, col) => { record[header] = cellToString(row.getCell(col).value); });
    rows.push(record);
  });
  return rows;
}

const readRows = (filePath, extension) =>
  extension === '.xlsx' ? readXlsx(filePath) : readCsv(filePath);

module.exports = { readRows };
