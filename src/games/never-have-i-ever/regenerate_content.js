const fs = require('fs');
const f = 'D:/EXP/Game/GameHubTry2/src/data/Game Data - never-have-i-ever.csv';
const t = fs.readFileSync(f, 'utf8');
const csvLines = t.split('\r\n').filter(Boolean);
const dataRows = csvLines.slice(1);
const colNames = ['Normal','Kids','Teens','Party','Hot','Extreme','Disgusting'];
const colIntensity = [1,1,2,2,3,4,5];
const colIndex = [0,1,3,5,7,9,11];

function parseCSV(rawRow) {
  const cells = [];
  let cur = '', inQ = false;
  for(let i = 0; i < rawRow.length; i++) {
    const ch = rawRow[i];
    if(ch === '"' && i+1 < rawRow.length && rawRow[i+1] === '"') {
      cur += '"';
      i++;
    } else if(ch === '"') {
      inQ = !inQ;
    } else if(ch === ',' && !inQ) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

const statements = {};
colNames.forEach((name, catIdx) => {
  statements[name] = [];
  dataRows.forEach((row, rowIdx) => {
    const cells = parseCSV(row);
    const raw = cells[colIndex[catIdx]] || '';
    // Strip leading number prefixes like "1. " or "45. "
    const clean = raw.replace(/^\d+\.\s*/, '');
    if(clean) {
      const intensity = colIntensity[catIdx];
      statements[name].push({
        id: 'nhie_' + name.toLowerCase() + '_' + rowIdx,
        mode: name,
        intensity: intensity,
        text: clean  // CSV already has "Never have I ever..." prefix
      });
    }
  });
});

// Build the file
let out = '// Content provider for Never Have I Ever\n';
out += 'import { NeverHaveIEverContent } from \'../../types\';\n\n';
out += 'export const statements: Record<string, NeverHaveIEverContent[]> = {\n';

colNames.forEach(cat => {
  out += '  ' + cat + ' : [\n';
  statements[cat].forEach(s => {
    out += "    { id: '" + s.id + "', mode: '" + s.mode + "', intensity: " + s.intensity + ", text: `" + s.text + "` },\n";
  });
  out += '  ],\n';
});

out += '};\n\n';
out += 'export const getContent = (mode: string): NeverHaveIEverContent[] => {\n';
out += "  return statements[mode] || statements['Normal'];\n";
out += '};\n\n';
out += 'export const getRandomContent = (mode: string, excludeIds: string[] = []): NeverHaveIEverContent => {\n';
out += '  const content = getContent(mode);\n';
out += '  const available = content.filter(item => !excludeIds.includes(item.id));\n\n';
out += '  if (available.length === 0) {\n';
out += '    return content[Math.floor(Math.random() * content.length)];\n';
out += '  }\n\n';
out += '  return available[Math.floor(Math.random() * available.length)];\n';
out += '};\n';

const outPath = 'D:/EXP/Game/GameHubTry2/src/games/never-have-i-ever/content.ts';
fs.writeFileSync(outPath, out, 'utf8');

console.log('Counts:');
let total = 0;
colNames.forEach(cat => {
  console.log('  ' + cat.padEnd(10) + ':', statements[cat].length);
  total += statements[cat].length;
});
console.log('  TOTAL:', total);

// Show 3 sample texts per category to spot any prefix issues
colNames.forEach(cat => {
  const items = statements[cat];
  items.slice(0, 2).forEach((s, i) => {
    console.log('  ' + cat + '[' + i + ']', s.text.substring(0, 60));
  });
});

console.log('mtime:', new Date(fs.statSync(outPath).mtimeMs).toISOString());
