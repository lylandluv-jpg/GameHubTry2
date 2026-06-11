export interface InfoVsInfoxContent {
  id: string;
  text: string;
  answer: 'INFO' | 'INFOX';
  category: string;
  subcategory: string;
}

const DATA: InfoVsInfoxContent[] = [
  { id: 'GK-1', text: 'Octopuses have three hearts', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-2', text: 'Humans can breathe underwater with enough practice', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-3', text: 'Bananas are radioactive', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-4', text: 'Gold is magnetic', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-5', text: 'There are more trees on Earth than stars in the Milky Way', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-6', text: 'Sharks can smell a drop of blood from miles away', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-7', text: 'A day on Venus is longer than its year', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-8', text: 'Lightning never strikes the same place twice', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-9', text: 'Honey never spoils', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-10', text: 'Humans have blue blood inside their bodies', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-11', text: 'The human body glows faintly in the dark', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-12', text: 'You can see the Great Wall of China from space easily', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-13', text: 'Water can boil and freeze at the same time under special conditions', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-14', text: 'Penguins live only in Antarctica', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-15', text: 'Some turtles can breathe through their rear end', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-16', text: 'The brain stops working during sleep', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-17', text: 'A cloud can weigh over a million kilograms', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-18', text: 'Sound travels faster than light', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-19', text: 'Sloths can hold their breath longer than dolphins', answer: 'INFO', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },
  { id: 'GK-20', text: 'Humans only have five senses', answer: 'INFOX', category: 'General Knowledge', subcategory: 'Real fact vs fake fact' },

  // History
  { id: 'H-1', text: 'A war once started because of a stolen bucket in Italy', answer: 'INFO', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-2', text: 'Napoleon invented pizza for his army', answer: 'INFOX', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-3', text: 'A pope once put a dead pope on trial', answer: 'INFO', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-4', text: 'Vikings used smartphones made of crystals', answer: 'INFOX', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-5', text: 'The shortest war in history lasted under an hour', answer: 'INFO', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-6', text: 'Cleopatra invented makeup', answer: 'INFOX', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-7', text: 'Napoleon was once attacked by rabbits', answer: 'INFO', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-8', text: 'Romans had Wi-Fi-like communication towers', answer: 'INFOX', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-9', text: 'The Great Fire of London killed very few people', answer: 'INFO', category: 'History', subcategory: 'Real history vs fake story' },
  { id: 'H-10', text: 'Medieval knights used guns in early battles', answer: 'INFOX', category: 'History', subcategory: 'Real history vs fake story' },

  // Animals
  { id: 'A-1', text: 'Wombat poop is cube-shaped', answer: 'INFO', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-2', text: 'Cats can see in complete darkness', answer: 'INFOX', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-3', text: 'Penguins have knees hidden under their bodies', answer: 'INFO', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-4', text: 'Octopuses have three hearts', answer: 'INFO', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-5', text: 'Sharks can blink both eyes', answer: 'INFOX', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-6', text: 'Slugs have four noses', answer: 'INFO', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-7', text: 'Elephants cannot jump', answer: 'INFO', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-8', text: 'Bats are blind', answer: 'INFOX', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-9', text: 'Koalas have fingerprints like humans', answer: 'INFO', category: 'Animals', subcategory: 'Weird animal fact vs fake' },
  { id: 'A-10', text: 'Dolphins sleep with both eyes closed', answer: 'INFOX', category: 'Animals', subcategory: 'Weird animal fact vs fake' },

  // Pop Culture
  { id: 'PC-1', text: 'Keanu Reeves gave away a large portion of his movie earnings', answer: 'INFO', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-2', text: 'Beyoncé can speak 10 languages fluently', answer: 'INFOX', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-3', text: 'Ed Sheeran has a ketchup tattoo', answer: 'INFO', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-4', text: 'Tom Cruise refuses to use any stunt doubles at all', answer: 'INFOX', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-5', text: 'Lady Gaga\'s real name is Stefani Germanotta', answer: 'INFO', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-6', text: 'Elon Musk invented Tesla from scratch', answer: 'INFOX', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-7', text: 'Eminem\'s real name is Marshall Mathers', answer: 'INFO', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-8', text: 'Taylor Swift has never written her own songs', answer: 'INFOX', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-9', text: 'Jackie Chan performs many of his own stunts', answer: 'INFO', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },
  { id: 'PC-10', text: 'Rihanna started as a fashion designer before music', answer: 'INFOX', category: 'Pop Culture', subcategory: 'Real celebrity fact vs fake rumor' },

  // Space & Universe
  { id: 'S-1', text: 'Space is completely silent', answer: 'INFO', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-2', text: 'You explode instantly in space', answer: 'INFOX', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-3', text: 'A day on Venus is longer than its year', answer: 'INFO', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-4', text: 'Black holes suck everything like vacuum cleaners', answer: 'INFOX', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-5', text: 'Astronauts grow taller in space', answer: 'INFO', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-6', text: 'There is no gravity in space', answer: 'INFOX', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-7', text: 'Neutron stars are extremely dense', answer: 'INFO', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-8', text: 'The Sun is made of fire', answer: 'INFOX', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-9', text: 'The Moon is slowly moving away from Earth', answer: 'INFO', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },
  { id: 'S-10', text: 'You can hear explosions in space', answer: 'INFOX', category: 'Space & Universe', subcategory: 'Real space fact vs sci-fi myth' },

  // Food & Drink
  { id: 'F-1', text: 'French fries originated in Belgium', answer: 'INFO', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-2', text: 'Pizza was invented in the USA', answer: 'INFOX', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-3', text: 'Sushi originally started as a method of preserving fish', answer: 'INFO', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-4', text: 'Pasta was invented by Marco Polo in China', answer: 'INFOX', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-5', text: 'Ketchup was originally used as medicine', answer: 'INFO', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-6', text: 'Ice cream was first made in America', answer: 'INFOX', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-7', text: 'Chocolate was consumed as a bitter drink in ancient times', answer: 'INFO', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-8', text: 'Burgers originated in Germany (Hamburg)', answer: 'INFO', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-9', text: 'Croissants were invented in France', answer: 'INFOX', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },
  { id: 'F-10', text: 'Tea originated in China', answer: 'INFO', category: 'Food & Drink', subcategory: 'Real food origin vs fake' },

  // Laws & Weird Rules
  { id: 'L-1', text: 'It is illegal to own just one guinea pig in Switzerland', answer: 'INFO', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-2', text: 'It is illegal to breathe loudly in public in Canada', answer: 'INFOX', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-3', text: 'In Arizona, it\'s illegal for a donkey to sleep in a bathtub', answer: 'INFO', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-4', text: 'In Japan, it\'s illegal to laugh after 10 PM', answer: 'INFOX', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-5', text: 'In Florida, it\'s illegal to sing in a swimsuit', answer: 'INFO', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-6', text: 'In Germany, it\'s illegal to walk backward on Sundays', answer: 'INFOX', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-7', text: 'In Denmark, you must check for children under your car before driving', answer: 'INFO', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-8', text: 'In France, it\'s illegal to name your dog "Napoleon" everywhere', answer: 'INFOX', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-9', text: 'In Australia, it\'s illegal to change a light bulb without a license in some places', answer: 'INFO', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },
  { id: 'L-10', text: 'In the UK, it\'s illegal to smile at strangers', answer: 'INFOX', category: 'Laws & Weird Rules', subcategory: 'Real bizarre law vs fake law' },

  // Tech & Internet
  { id: 'T-1', text: 'A startup delivers groceries in under 10 minutes', answer: 'INFO', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-2', text: 'A startup sells bottled "fresh air" globally as main product', answer: 'INFOX', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-3', text: 'A company rents out private workspaces by the hour', answer: 'INFO', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-4', text: 'A startup charges people to delete their emails manually', answer: 'INFOX', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-5', text: 'A platform connects freelancers with clients worldwide', answer: 'INFO', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-6', text: 'A startup sells invisible clothing as a fashion line', answer: 'INFOX', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-7', text: 'A company delivers home-cooked meals from local kitchens', answer: 'INFO', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-8', text: 'A startup sells dreams as a subscription service', answer: 'INFOX', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-9', text: 'A ride-sharing app connects drivers with passengers', answer: 'INFO', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },
  { id: 'T-10', text: 'A company offers teleportation-based travel services', answer: 'INFOX', category: 'Tech & Internet', subcategory: 'Real startup vs fake idea' },

  // Psychology
  { id: 'P-1', text: 'Humans use most parts of their brain over time', answer: 'INFO', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-2', text: 'Humans only use 10% of their brain', answer: 'INFOX', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-3', text: 'The brain consumes about 20% of body energy', answer: 'INFO', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-4', text: 'The brain stops working during sleep', answer: 'INFOX', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-5', text: 'The brain can form new connections (neuroplasticity)', answer: 'INFO', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-6', text: 'Brain size directly determines intelligence', answer: 'INFOX', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-7', text: 'Different brain areas control different functions', answer: 'INFO', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-8', text: 'Left-brain people are logical, right-brain people are creative only', answer: 'INFOX', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-9', text: 'The brain processes visual information very quickly', answer: 'INFO', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
  { id: 'P-10', text: 'Alcohol kills brain cells instantly in large numbers', answer: 'INFOX', category: 'Psychology', subcategory: 'Real brain fact vs misconception' },
];

export function getRandomStatements(category?: string, count: number = 10): InfoVsInfoxContent[] {
  let filtered = DATA;

  if (category) {
    const normalizedCategory = category.trim().toLowerCase();
    filtered = DATA.filter(item => item.category.trim().toLowerCase() === normalizedCategory);
  }

  const shuffled = [...filtered].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function getAllCategories(): string[] {
  const categories = new Set(DATA.map(item => item.category));
  return Array.from(categories);
}

export default DATA;
