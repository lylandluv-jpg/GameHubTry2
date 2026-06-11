const fs = require('fs');
const csvPath = 'D:/EXP/Game/GameHubTry2/src/data/Game Data - info-vs-infox.csv';
const content = fs.readFileSync(csvPath, 'utf8');
const lines = content.split('\n');

console.log('Total lines:', lines.length);
console.log('First 10 lines:');
for (let i = 0; i < Math.min(10, lines.length); i++) {
  console.log('Line ' + i + ':', lines[i].substring(0, 100));
}
