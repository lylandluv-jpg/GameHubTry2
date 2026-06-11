const fs = require('fs');
const f = 'D:/EXP/Game/GameHubTry2/src/games/never-have-i-ever/content.ts';
const lines = fs.readFileSync(f, 'utf8').split('\r\n');
const l225 = lines[224];
console.log('mtime:', new Date(fs.statSync(f).mtimeMs).toISOString());
console.log('L225 exact 58-115:');
for(let i = 58; i < Math.min(115, l225.length); i++) {
  const c = l225[i];
  console.log(i+': 0x'+c.charCodeAt(0).toString(16).padStart(2,'0')+' : '+JSON.stringify(c));
}
