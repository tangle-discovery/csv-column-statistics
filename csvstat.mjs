#!/usr/bin/env node
// csvstat.mjs — column stats for an RFC 4180 CSV file. Node 20+, no dependencies.
import { readFileSync } from 'node:fs';

const fail = (message) => {
  process.stderr.write(`csvstat: ${message}\n`);
  process.exit(1);
};

const path = process.argv[2];
if (path === undefined) fail('usage: node csvstat.mjs <file.csv>');

let text;
try {
  text = readFileSync(path, 'utf8');
} catch (error) {
  fail(`cannot read ${path}: ${error.message}`);
}
if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // strip a UTF-8 BOM

// Parse the whole file: header row plus data rows. Quoted fields may hold commas,
// doubled quotes and newlines; records end at CRLF, LF or EOF. `line` counts
// physical lines (newlines inside quotes included); each record remembers the
// physical line it starts on. A line end at the very end starts no new record.
const records = [];
let fields = [];
let field = '';
let sawQuote = false; // current field already opened/closed its quotes
let inQuotes = false;
let started = false; // current record has begun
let line = 1;
let recordStart = 1;

const endRecord = () => {
  fields.push(field);
  records.push({ fields, line: recordStart });
  fields = [];
  field = '';
  sawQuote = false;
  inQuotes = false;
  started = false;
  recordStart = line;
};

for (let i = 0; i < text.length; ) {
  const c = text[i];
  if (inQuotes) {
    if (c === '"') {
      if (text[i + 1] === '"') {
        field += '"';
        i += 2;
      } else {
        inQuotes = false;
        i += 1;
      }
    } else {
      if (c === '\n') line += 1;
      field += c;
      i += 1;
    }
  } else if (c === ',') {
    fields.push(field);
    field = '';
    sawQuote = false;
    started = true;
    i += 1;
  } else if (c === '\n') {
    line += 1;
    endRecord();
    i += 1;
  } else if (c === '\r' && text[i + 1] === '\n') {
    line += 1;
    endRecord();
    i += 2;
  } else if (c === '"' && field === '' && !sawQuote) {
    inQuotes = true;
    sawQuote = true;
    started = true;
    i += 1;
  } else {
    field += c; // a lone CR or stray text after a closing quote is kept as data
    started = true;
    i += 1;
  }
}
if (started) endRecord(); // a final record without a trailing line end

if (records.length === 0) {
  process.stdout.write('{}\n');
  process.exit(0);
}

const header = records[0].fields;
for (let r = 1; r < records.length; r += 1) {
  const record = records[r];
  if (record.fields.length !== header.length) {
    fail(`line ${record.line}: expected ${header.length} fields, found ${record.fields.length}`);
  }
}

const out = {};
for (let c = 0; c < header.length; c += 1) {
  const values = [];
  for (let r = 1; r < records.length; r += 1) {
    const value = records[r].fields[c];
    if (value !== '') values.push(value);
  }
  const stats = { count: values.length, unique: new Set(values).size, numeric: true };
  for (const value of values) {
    if (!Number.isFinite(Number(value))) {
      stats.numeric = false;
      break;
    }
  }
  if (stats.numeric && values.length > 0) {
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    for (const value of values) {
      const x = Number(value);
      sum += x;
      if (x < min) min = x;
      if (x > max) max = x;
    }
    stats.mean = sum / values.length;
    stats.min = min;
    stats.max = max;
  }
  out[header[c]] = stats;
}
process.stdout.write(`${JSON.stringify(out)}\n`);
