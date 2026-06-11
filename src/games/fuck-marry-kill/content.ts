// Fuck Marry Kill game content
// Categories and cards parsed from CSV file

import { FuckMarryKillCard } from '../../types';

export interface FMKCategory {
  id: string;
  title: string;
  cards: FuckMarryKillCard[];
}

const GRADIENTS: [string, string, string][] = [
  ['#ec4899', '#db2777', '#831843'],
  ['#38bdf8', '#0ea5e9', '#0c4a6e'],
  ['#a855f7', '#7c3aed', '#4c1d95'],
  ['#22c55e', '#16a34a', '#064e3b'],
  ['#f59e0b', '#d97706', '#78350f'],
  ['#e11d48', '#be123c', '#881337'],
  ['#8b5cf6', '#7c3aed', '#5b21b6'],
  ['#06b6d4', '#0891b2', '#164e63'],
  ['#f97316', '#ea580c', '#9a3412'],
  ['#14b8a6', '#0d9488', '#134e4a'],
];

const CSV_CATEGORIES = [
  { id: 'current_pop_stars', title: 'Current pop stars / singers' },
  { id: 'marvel_dc_heroes', title: 'Marvel / DC superheroes' },
  { id: 'songs', title: 'Songs' },
  { id: 'instagram_models', title: 'Instagram models / influencers' },
  { id: 'marvel_dc_villains', title: 'Marvel / DC supervillains' },
  { id: 'classic_hollywood', title: 'Classic Hollywood heartthrobs (old-school icons)' },
  { id: 'romcoms', title: 'Characters from your favorite rom-coms' },
  { id: 'athletes', title: 'Athletes / sports stars currently playing' },
  { id: 'villains', title: 'Villains from movies / TV shows' },
  { id: 'pornostar', title: 'Pornostar' },
  { id: 'historical', title: 'Historical figures known for scandalous sex lives' },
  { id: 'reality_tv', title: 'Reality TV stars from messy shows' },
  { id: 'monsters', title: 'Monsters / supernatural beings (vampires, werewolves, etc.)' },
  { id: 'disney', title: 'Disney princes/princesses vs. villains' },
  { id: 'sitcoms', title: 'Cast of The Office / Friends / Big Bang Theory' },
  { id: 'politicians', title: 'Politicians you despise' },
  { id: 'others', title: 'Others' },
];

const CSV_DATA = [
  // Column 0: Current pop stars / singers
  [
    ['Taylor Swift', 'Ariana Grande', 'Selena Gomez'],
    ['Harry Styles', 'Shawn Mendes', 'Justin Bieber'],
    ['Rihanna', 'Beyoncé', 'Lady Gaga'],
    ['Dua Lipa', 'Doja Cat', 'SZA'],
    ['Bruno Mars', 'The Weeknd', 'Charlie Puth'],
    ['Ed Sheeran', 'Post Malone', 'Drake'],
    ['Olivia Rodrigo', 'Lorde', 'Billie Eilish'],
  ],
  // Column 1: Marvel / DC superheroes
  [
    ['Iron Man', 'Captain America', 'Thor'],
    ['Spider-Man', 'Batman', 'Superman'],
    ['Wonder Woman', 'Black Panther', 'Scarlet Witch'],
    ['Deadpool', 'Star-Lord', 'Wolverine'],
    ['Black Widow', 'Doctor Strange', 'Vision'],
    ['Captain Marvel', 'Supergirl', 'Shazam'],
    ['The Flash', 'Green Lantern', 'Hawkeye'],
  ],
  // Column 2: Songs
  [
    ['Shape of You', 'Blinding Lights', 'Senorita'],
    ['Uptown Funk', 'Levitating', 'Roar'],
    ['Despacito', 'Havana', 'God\'s Plan'],
    ['Rolling in the Deep', 'Love Story', 'Perfect'],
    ['We Found Love', 'Industry Baby', 'As It Was'],
  ],
  // Column 3: Instagram models / influencers
  [
    ['Kylie Jenner', 'Addison Rae', 'Charli D\'Amelio'],
    ['Kim Kardashian', 'Sommer Ray', 'Lele Pons'],
    ['Bella Poarch', 'Paige Lorenze', 'Chiara Ferragni'],
    ['Zach King', 'King Bach', 'Jake Paul'],
    ['Madison Beer', 'Camila Coelho', 'Hailey Bieber'],
  ],
  // Column 4: Marvel / DC supervillains
  [
    ['Joker', 'Thanos', 'Loki'],
    ['Harley Quinn', 'Killmonger', 'Hela'],
    ['Green Goblin', 'Poison Ivy', 'Red Skull'],
    ['Venom', 'Reverse Flash', 'Darkseid'],
    ['Bane', 'Ultron', 'Kingpin'],
  ],
  // Column 5: Classic Hollywood heartthrobs
  [
    ['Cary Grant', 'Clark Gable', 'James Dean'],
    ['Marlon Brando', 'Paul Newman', 'Humphrey Bogart'],
    ['Steve McQueen', 'Gregory Peck', 'Rock Hudson'],
    ['Alain Delon', 'Marcello Mastroianni', 'Sean Connery'],
    ['Gene Kelly', 'Fred Astaire', 'Rudolph Valentino'],
  ],
  // Column 6: Characters from rom-coms
  [
    ['Harry Burns — When Harry Met Sally', 'Tom Hansen — (500) Days of Summer', 'Noah Calhoun — The Notebook'],
    ['Rachel Green — Friends', 'Monica Geller — Friends', 'Phoebe Buffay — Friends'],
    ['Jim Halpert — The Office', 'Pam Beesly — The Office', 'Kelly Kapoor — The Office'],
    ['Mark Darcy — Bridget Jones\'s Diary', 'Bridget Jones — Bridget Jones\'s Diary', 'Benjamin Barry — How to Lose a Guy in 10 Days'],
  ],
  // Column 7: Athletes / sports stars
  [
    ['Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappé'],
    ['LeBron James', 'Stephen Curry', 'Giannis Antetokounmpo'],
    ['Virat Kohli', 'Joe Root', 'Babar Azam'],
    ['Erling Haaland', 'Kevin De Bruyne', 'Luka Dončić'],
  ],
  // Column 8: Villains from movies / TV shows
  [
    ['Darth Vader — Star Wars', 'Joker — The Dark Knight', 'Christian Grey — Fifty Shades'],
    ['Hannibal Lecter — Silence of the Lambs', 'Homelander — The Boys', 'Selina Kyle — The Batman'],
    ['Norman Bates — Psycho', 'Amy Dunne — Gone Girl', 'Light Yagami — Death Note'],
    ['Joe Goldberg — You', 'Michael Myers — Halloween', 'Villanelle — Killing Eve'],
  ],
  // Column 9: Pornostar
  [
    ['Riley Reid', 'Mia Khalifa', 'Lana Rhoades'],
    ['Angela White', 'Abella Danger', 'Adriana Chechik'],
    ['Sasha Grey', 'Asa Akira', 'Stoya'],
    ['Gabbie Carter', 'Emily Willis', 'Autumn Falls'],
    ['Brandi Love', 'Cory Chase', 'Reagan Foxx'],
  ],
  // Column 10: Historical figures
  [
    ['Donald Trump', 'Narendra Modi', 'Vladimir Putin'],
    ['Kim Jong-un', 'Arvind Kejriwal', 'Jair Bolsonaro'],
    ['Justin Trudeau', 'Yogi Adityanath', 'Imran Khan'],
    ['Joe Biden', 'Rahul Gandhi', 'Boris Johnson'],
    ['Emmanuel Macron', 'Mamata Banerjee', 'Recep Tayyip Erdoğan'],
  ],
  // Column 11: Reality TV stars
  [
    ['Kim Kardashian', 'Khloé Kardashian', 'Kourtney Kardashian'],
    ['Snooki — Jersey Shore', 'Pauly D — Jersey Shore', 'The Situation — Jersey Shore'],
    ['Maura Higgins — Love Island', 'Ekin-Su Cülcüloğlu — Love Island', 'Davide Sanclimenti — Love Island'],
    ['Peter Weber — The Bachelor', 'Hannah Brown — The Bachelorette', 'Nick Viall — The Bachelor'],
  ],
  // Column 12: Monsters / supernatural beings
  [
    ['Dracula — Dracula', 'Edward Cullen — Twilight', 'Lestat de Lioncourt — Interview with the Vampire'],
    ['Jacob Black — Twilight', 'Geralt of Rivia — The Witcher', 'Crowley — Supernatural'],
    ['Michael Myers — Halloween', 'Lucifer Morningstar — Lucifer', 'Yennefer — The Witcher'],
    ['Vampire Queen Akasha — Queen of the Damned', 'Derek Hale — Teen Wolf', 'Remus Lupin — Harry Potter'],
  ],
  // Column 13: Disney princes/princesses vs. villains
  [
    ['Prince Eric — The Little Mermaid', 'Ariel — The Little Mermaid', 'Ursula — The Little Mermaid'],
    ['Prince Charming — Cinderella', 'Belle — Beauty and the Beast', 'Mother Gothel — Tangled'],
    ['Prince Naveen — The Princess and the Frog', 'Tiana — The Princess and the Frog', 'Dr Facilier — The Princess and the Frog'],
    ['Beast — Beauty and the Beast', 'Belle — Beauty and the Beast', 'Gaston — Beauty and the Beast'],
  ],
  // Column 14: Cast of sitcoms
  [
    ['Jim Halpert — The Office', 'Pam Beesly — The Office', 'Michael Scott — The Office'],
    ['Rachel Green — Friends', 'Ross Geller — Friends', 'Joey Tribbiani — Friends'],
    ['Leonard Hofstadter — The Big Bang Theory', 'Sheldon Cooper — The Big Bang Theory', 'Penny — The Big Bang Theory'],
    ['Andy Bernard — The Office', 'Stanley Hudson — The Office', 'Kelly Kapoor — The Office'],
  ],
  // Column 15: Politicians
  [
    ['Donald Trump', 'Narendra Modi', 'Vladimir Putin'],
    ['Kim Jong-un', 'Arvind Kejriwal', 'Jair Bolsonaro'],
    ['Justin Trudeau', 'Yogi Adityanath', 'Imran Khan'],
    ['Joe Biden', 'Rahul Gandhi', 'Boris Johnson'],
    ['Emmanuel Macron', 'Mamata Banerjee', 'Recep Tayyip Erdoğan'],
  ],
  // Column 16: Others
  [
    ['Your group\'s most dramatic exes', 'Every boss you\'ve ever had', 'Annoying neighbors you\'ve actually met'],
    ['Your childhood cartoon crushes', 'Every roommate you\'ve ever lived with', 'The worst dates you\'ve heard of'],
    ['People who comment "😂😂😂" on every post', 'The most extra family WhatsApp members', 'Every uncle/auntie at family functions'],
  ],
];

export const CATEGORIES: FMKCategory[] = CSV_CATEGORIES.map((cat, colIdx) => {
  const cards: FuckMarryKillCard[] = [];
  const rawData = CSV_DATA[colIdx] || [];
  
  rawData.forEach((groupNames, idx) => {
    if (groupNames.length >= 3) {
      cards.push({
        id: idx + 1,
        groupTitle: groupNames[0].split(' — ')[0],
        names: groupNames.slice(0, 3),
        intensity: 3,
        gradient: GRADIENTS[idx % GRADIENTS.length],
        categoryId: cat.id
      });
    }
  });

  return {
    id: cat.id,
    title: cat.title,
    cards
  };
});

export const getCardsFromCategory = (categoryId: string): FuckMarryKillCard[] => {
  const category = CATEGORIES.find(c => c.id === categoryId);
  return category ? category.cards : [];
};

export const getRandomCombos = (categoryId: string, count: number = 5): FuckMarryKillCard[] => {
  const cards = getCardsFromCategory(categoryId);
  const shuffled = [...cards].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
};