import { StorySeed } from './StoryTypes';

const SEED_TEXT = [
  'The lighthouse keeper found a suitcase knocking on his door.',
  'Nobody noticed the moon was missing until breakfast.',
  'The last train out of the city was already full of strangers wearing party hats.',
  'A map appeared on the kitchen table, and the kitchen was not ours.',
  'The dog returned from the park carrying a crown.',
  'Rain started falling upward at exactly noon.',
  'The museum sign said the dinosaur was on loan, but the footprint was fresh.',
  'We opened the group chat and found a message from tomorrow.',
  'The elevator stopped between floors and the lights turned carnival gold.',
  'A tiny door in the library stacks was labeled with all of our names.',
  'The birthday cake blinked, then asked who was in charge.',
  'Snow covered the beach, and the lifeguard kept whistling anyway.',
  'The wifi password was a riddle, and the router hummed like it was waiting.',
  'The ship was fine, but the ocean had started answering.',
  'The recipe called for one secret, and we were already out.',
  'At midnight the streetlights voted on which road we should take.',
  'The photograph developed a person who had not been in the room.',
  'Our suitcase was packed, but the front door opened onto a forest.',
  'The vending machine dispensed a key instead of a snack.',
  'A storm walked into town wearing a polite smile.',
  'The board game told us to stop rolling and start running.',
  'Every clock in the house disagreed, except the one in the fridge.',
  'The new neighbor introduced her shadow first.',
  'We followed the music down a stairwell that had not existed yesterday.'
];

export const STORY_SEEDS: StorySeed[] = SEED_TEXT.map((text, index) => ({
  id: `s${String(index + 1).padStart(3, '0')}`,
  text
}));
