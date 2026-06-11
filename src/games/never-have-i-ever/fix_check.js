const fs = require('fs');
const f = 'D:/EXP/Game/GameHubTry2/src/games/never-have-i-ever/content.ts';
const content = fs.readFileSync(f, 'utf8');
const lines = content.split('\r\n');

// Check all 7 target lines
const wanted = [
  [224, 'nhie_hot_11', "have I ever had sex in else's bed."],
  [252, 'nhie_hot_39', 'whispered dirty things in'],
  [288, 'nhie_extreme_33', 'best friend'],
  [310, 'nhie_disgusting_13', 'used someone else'],
  [328, 'nhie_disgusting_31', "thrown up in someone"],
  [331, 'nhie_disgusting_34', 'sniffed dirty laundry'],
  [335, 'nhie_disgusting_38', "didn't care"]
];
wanted.forEach(([n, marker, snippet]) => {
  const l = lines[n];
  const textIdx = l.lastIndexOf('text: ');
  const textVal = textIdx >= 0 ? l.substring(textIdx + 6, textIdx + 200) : 'NO TEXT FIELD';
  console.log('L' + (n+1) + '(' + marker + '):', JSON.stringify(textVal.substring(0, 120)));
});
