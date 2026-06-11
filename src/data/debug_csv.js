const fs = require('fs');
const f = 'D:/EXP/Game/GameHubTry2/src/data/Game Data - never-have-i-ever.csv';
const t = fs.readFileSync(f, 'utf8');
const lines = t.split('\r\n');
console.log('Total lines:', lines.length);
console.log('Header:', lines[0]);
console.log('--- Debug row 1 cell count and values ---');
const row1 = lines[1];
// Simple split to check cell count
const rawCells = row1.split(',');
console.log('Raw cells count:', rawCells.length);

// Then properly parse respecting quotes
const cells = [];
let cur = '', inQ = false;
for(let i = 0; i < row1.length; i++) {
  const ch = row1[i];
  if(ch === '"') { inQ = !inQ; }
  else if(ch === ',' && !inQ) { cells.push(cur.trim()); cur = ''; }
  else { cur += ch; }
}
cells.push(cur.trim());

console.log('Parsed cells:', cells.length);
cells.forEach((c, i) => console.log('  C' + i + ':', JSON.stringify(c)));
console.log('\n--- Row 2 ---');
const row2 = lines[2];
const cells2 = []; let cur2 = '', inQ2 = false;
for(let i = 0; i < row2.length; i++) {
  const ch = row2[i];
  if(ch === '"') { inQ2 = !inQ2; }
  else if(ch === ',' && !inQ2) { cells2.push(cur2.trim()); cur2 = ''; }
  else { cur2 += ch; }
}
cells2.push(cur2.trim());
cells2.forEach((c, i) => console.log('  C' + i + ':', JSON.stringify(c)));
