const fs = require('fs');

const csvPath = 'D:/EXP/Game/GameHubTry2/src/data/Game Data - info-vs-infox.csv';
const content = fs.readFileSync(csvPath, 'utf8');
const lines = content.split('\n');

// Function to map answer to INFO/INFOX
function mapAnswerToInfoInfoX(answer) {
  const positiveAnswers = [
    'REAL', 'REAL SCIENCE', 'REALITY', 'REAL HISTORY', 'FACT', 'SCHOOL FACT',
    'TRUTH', 'TRUE', 'REAL FACT', 'TRIVIA', 'HEALTHY', 'BIAS',
    'REAL LAW', 'COUNTRY LAW', 'REAL FEATURE', 'COUNTRY FACT', 'REAL DISTANCE',
    'REAL WORLD FACTS', 'SCHOOL FACT', 'FACT'
  ];

  const negativeAnswers = [
    'FAKE', 'MYTH', 'MISCONCEPTION', 'PSEUDO-SCIENCE', 'FAKE STORY',
    'FAKE STAT', 'FAKE CLAIM', 'MAP MYTH', 'FAKE RUMOR', 'GOSSIP',
    'FAKE LAW', 'MADE-UP', 'MAP MYTH', 'MADE-UP'
  ];

  const upperAnswer = (answer || '').toUpperCase();

  if (positiveAnswers.some(a => upperAnswer.includes(a))) {
    return 'INFO';
  }

  return 'INFOX';
}

// Parse the CSV
let dataLines = [];
let currentCategory = null;
let currentSubcategories = [];
let inDataSection = false;

console.log('Starting CSV parsing...');

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();

  // Skip empty lines
  if (!line) continue;

  // Check for category header (starts with ###)
  if (line.startsWith('###')) {
    currentCategory = line.replace('###', '').trim();
    // Extract the main category name (before first emoji or word)
    const match = currentCategory.match(/([A-Za-z\s&]+)/);
    if (match) {
      currentCategory = match[1].trim();
    }
    currentSubcategories = [];
    inDataSection = false;
    console.log(`Found category: ${currentCategory} at line ${i}`);
    continue;
  }

  // Check for subcategory row (has multiple subcategory names separated by multiple commas)
  if (currentCategory && !line.startsWith('#') && line.includes(',')) {
    const parts = line.split(',');
    const potentialSubcategories = parts.filter(p => p.trim() && !p.includes('*') && !p.trim().startsWith('#'));
    if (potentialSubcategories.length > 1) {
      currentSubcategories = potentialSubcategories.map(s => s.trim().replace(/^\*?\s*/, ''));
      console.log(`Found subcategories: ${currentSubcategories.join(', ')} at line ${i}`);
      continue;
    }
  }

  // Check for header row (starts with #,Statement,Answer)
  if (line.startsWith('#,Statement,Answer')) {
    inDataSection = true;
    console.log(`Found header row at line ${i}`);
    continue;
  }

  // Check for data rows (starts with a number)
  if (inDataSection && line.match(/^\d+/)) {
    const parts = line.split(',');
    if (parts.length >= 3 && currentSubcategories.length > 0) {
      const id = parseInt(parts[0]);
      const statement = parts[1].trim();
      const answer = parts[2].trim();

      if (id && statement && answer) {
        // Determine which subcategory this belongs to based on column position
        const subcategoryIndex = Math.floor((parts.findIndex(p => p === statement) - 1) / 3);
        const subcategory = currentSubcategories[subcategoryIndex] || currentSubcategories[0];

        const infoAnswer = mapAnswerToInfoInfoX(answer);

        dataLines.push({
          id: dataLines.length + 1,
          text: statement,
          answer: infoAnswer,
          category: currentCategory,
          subcategory: subcategory
        });
      }
    }
  }
}

// Generate TypeScript code
let tsCode = `// Info vs InfoX content parsed from CSV
// Categories from Game Data - info-vs-infox.csv

export interface InfoVsInfoxContent {
  id: number;
  text: string;
  answer: string;
  category: string;
  subcategory: string;
}

const DATA: InfoVsInfoxContent[] = [\n`;

dataLines.forEach(item => {
  // Escape special characters in text
  const escapedText = item.text.replace(/'/g, "\'").replace(/"/g, '"');
  tsCode += `  { id: ${item.id}, text: '${escapedText}', answer: '${item.answer}', category: '${item.category}', subcategory: '${item.subcategory}' },\n`;
});

tsCode += `];

export function getRandomStatements(category: string, count: number = 10): InfoVsInfoxContent[] {
  const categoryData = DATA.filter(item => item.category === category);
  const shuffled = [...categoryData].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function getAllCategories(): string[] {
  const categories = new Set(DATA.map(item => item.category));
  return Array.from(categories);
}

export default DATA;`;

// Write to content.ts
const outputPath = 'D:/EXP/Game/GameHubTry2/src/games/info-vs-infox/content.ts';
fs.writeFileSync(outputPath, tsCode, 'utf8');

console.log(`Generated ${dataLines.length} items`);
console.log(`Categories: ${[...new Set(dataLines.map(d => d.category))].join(', ')}`);
console.log(`Written to ${outputPath}`);