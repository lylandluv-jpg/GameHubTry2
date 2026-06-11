const fs = require('fs');
const f = 'D:/EXP/Game/GameHubTry2/src/games/never-have-i-ever/content.ts';
const t = fs.readFileSync(f, 'utf8');
const lines = t.split('\r\n');

console.log('=== INSPECTION ===');
[224, 252, 288, 310, 328, 331, 335].forEach(n => {
  const l = lines[n];
  const start = Math.max(0, l.length - 80);
  console.log('L' + (n+1) + ' last 80:', l.substring(start));
});

// Count occurrences of \x5c\x5c\x27 (two backslashes + quote) 
const matches = [];
for(let i = 0; i < lines.length; i++) {
  let j = 0;
  while((j = lines[i].indexOf(String.fromCharCode(0x5c, 0x5c, 0x27), j)) !== -1) {
    matches.push({line: i+1, pos: j, ctx: lines[i].substring(Math.max(0,j-30), j+20)});
    j++;
  }
}
console.log('\nFound', matches.length, 'instances of \\\\\' (3-byte sequence)');
matches.forEach(m => console.log('  L', m.line, ' pos', m.pos, ':', JSON.stringify(m.ctx)));

// Preview what the fix will do
let preview = t.replace(/\x5c\x5c\x27/g, "\x27");
const before = t.length - preview.length;
console.log('\nPreview: replacing', before, 'bytes');

if(before > 0) {
  const fixedLines = preview.split('\r\n');
  [224, 252, 288, 310, 328, 331, 335].forEach(n => {
    console.log('After fix L' + (n+1) + ':', fixedLines[n].substring(Math.max(0, fixedLines[n].length - 80)));
  });
  
  console.log('\nWrite file? (if script reaches here, it auto-writes)');
  fs.writeFileSync(f, preview, 'utf8');
  console.log('File saved successfully.');
} else {
  console.log('No changes needed - no 3-byte sequences found.');
}
