const fs = require('fs');
const f = 'D:/EXP/Game/GameHubTry2/src/games/never-have-i-ever/content.ts';
const lines = fs.readFileSync(f, 'utf8').split('\r\n');
const l225 = lines[224];
const SQ = "'";

const tidx = l225.indexOf('text: ') + 6;
const afterText = l225.substring(tidx);
const sq = String.fromCharCode(0x27);
const oq = afterText.indexOf(sq);
const cq = afterText.lastIndexOf(sq);
const currentVal = afterText.substring(oq + 1, cq);

console.log('Current text value: [' + currentVal + ']');
console.log('Need:                [' + 'Never have I ever had sex in someone else' + "'s bed." + ']');

// Find "else" position in currentVal
const elseIdx = currentVal.indexOf('else');
console.log('else at:', elseIdx, 'context:', JSON.stringify(currentVal.substring(elseIdx - 1, elseIdx + 10)));

// Find "sex in " position
const sexIdx = currentVal.indexOf('sex in ');
console.log('sex in  at:', sexIdx, 'context:', JSON.stringify(currentVal.substring(sexIdx, sexIdx + 30)));

if(sexIdx >= 0) {
  // What we want: insert "someone " before position sexIdx + "sex in ".length (= sexIdx+8)
  const insertPt = sexIdx + 8;  // right after "sex in "
  const before = currentVal.substring(0, insertPt);
  const after  = currentVal.substring(insertPt);
  const desired = before + 'someone el' + after;
  console.log('\nNEW text value: [' + desired + ']');
  
  lines[224] = l225.substring(0, tidx + oq + 1) + desired + l225.substring(tidx + cq);
  console.log('NEW L225:', JSON.stringify(lines[224]));
  fs.writeFileSync(f, lines.join('\r\n'), 'utf8');
  console.log('mtime:', new Date(fs.statSync(f).mtimeMs).toString());
}
