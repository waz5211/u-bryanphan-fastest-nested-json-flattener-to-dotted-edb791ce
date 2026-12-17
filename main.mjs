import { readdirSync, readFileSync, openSync, writeSync, closeSync } from 'node:fs';
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir)[0];
const rowsIn = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));
const colSet = Object.create(null);
const cols = [];
const RE = /[",\n\r]/;
function esc(s) { if (!RE.test(s)) return s; return s.indexOf('"') < 0 ? '"' + s + '"' : '"' + s.replace(/"/g, '""') + '"'; }
function collect(obj, prefix) {
  for (const key in obj) {
    const v = obj[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) collect(v, name);
    else if (colSet[name] === undefined) { colSet[name] = 1; cols.push(name); }
  }
}
for (let i = 0; i < rowsIn.length; i++) collect(rowsIn[i], '');
cols.sort();
const nCols = cols.length;
const index = Object.create(null);
const header = new Array(nCols);
for (let i = 0; i < nCols; i++) { index[cols[i]] = i; header[i] = esc(cols[i]); }
let cells;
function fill(obj, prefix) {
  for (const key in obj) {
    const v = obj[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        const s = JSON.stringify(v);
        cells[index[name]] = (s.indexOf('"') < 0 && s.indexOf(',') < 0) ? s : '"' + s.replace(/"/g, '""') + '"';
      } else fill(v, name);
    } else if (v !== null && v !== '') {
      cells[index[name]] = typeof v === 'string' ? esc(v) : '' + v;
    }
  }
}
const fd = openSync(outDir + '/' + file.slice(0, -3) + '.out', 'w');
let chunk = [header.join(','), '\n']; let chunkLen = chunk[0].length + 1;
for (let i = 0; i < rowsIn.length; i++) {
  cells = new Array(nCols).fill('');
  fill(rowsIn[i], '');
  const line = cells.join(','); chunk.push(line, '\n'); chunkLen += line.length + 1;
  if (chunkLen >= 65536) { writeSync(fd, chunk.join('')); chunk = []; chunkLen = 0; }
}
if (chunk.length) writeSync(fd, chunk.join(''));
closeSync(fd);
