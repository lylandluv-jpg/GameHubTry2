import { SecretWord } from './JustOneTypes';

const WORD_TEXT = [
  'umbrella', 'lighthouse', 'volcano', 'bicycle', 'sandwich', 'pirate', 'telescope',
  'waterfall', 'backpack', 'tornado', 'popcorn', 'submarine', 'castle', 'firework',
  'dinosaur', 'compass', 'rainbow', 'spaceship', 'hammock', 'glacier', 'cactus',
  'violin', 'iceberg', 'kangaroo', 'pancake', 'treasure', 'snowman', 'dragon',
  'parachute', 'library', 'octopus', 'carousel', 'meteor', 'mosquito', 'anchor',
  'balloon', 'chocolate', 'elevator', 'garden', 'helmet', 'island', 'jungle',
  'keyboard', 'lantern', 'magnet', 'notebook', 'orchestra', 'penguin', 'quilt',
  'rocket', 'saxophone', 'trophy', 'unicorn', 'vineyard', 'wallet', 'xylophone',
  'yacht', 'zipper', 'airport', 'bridge', 'camera', 'desert', 'eclipse',
  'fountain', 'gorilla', 'hospital', 'jellyfish', 'kitchen', 'ladder', 'mirror',
  'needle', 'orchard', 'pyramid', 'robot', 'stadium', 'tunnel', 'vacuum',
  'whisper', 'yogurt', 'zebra', 'candle', 'diamond', 'elephant', 'feather',
  'guitar', 'hurricane', 'invitation', 'jigsaw', 'kayak', 'mushroom', 'necklace',
  'oven', 'puzzle', 'railroad', 'skeleton', 'tractor', 'wizard', 'avocado'
];

export const JUST_ONE_WORDS: SecretWord[] = WORD_TEXT.map((text, index) => ({
  id: `w${String(index + 1).padStart(3, '0')}`,
  text
}));
