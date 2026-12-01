import { DateIdea } from './RedFlagTypes';

const LINES = [
  'Rooftop noodles at sunset.',
  'A thrift-store scavenger hunt.',
  'Mini golf in the rain.',
  'Baking a cake with no recipe.',
  'Picking books for each other.',
  'Late-night bowling with the bumpers up.',
  'A picnic on the living-room floor.',
  'Learning a dance from a video.',
  'A museum on its free afternoon.',
  'Stargazing from a parking garage.',
  'Breakfast for dinner, cooked together.',
  'A walk set to a terrible playlist.',
  'Building a blanket fort.',
  'Karaoke with the lyrics turned off.',
  'Feeding ducks and calling it dinner.',
  'A board game that takes all evening.',
  'Painting mugs that will not match.',
  'A train ride to the next town and back.',
  'Rearranging one bookshelf together.',
  'Ice cream first, and no other plan.',
  'A photo booth with no theme.',
  'Fixing a wobbly chair as the whole date.',
  'People-watching from a cafe window.',
  'A puzzle that is missing a piece.',
  'Trying on ridiculous sunglasses.',
  'A sunrise instead of a dinner.',
  'Writing postcards and not sending them.',
  'A grocery-store taste test.',
  'Teaching each other one card trick.',
  'A bike ride with one working bell.',
  'Cloud-naming from a park bench.',
  'Making a playlist for a road trip that is not happening.',
  'A matinee neither of you picked.',
  'Learning three phrases in another language.',
  'Building the tallest sandwich the kitchen allows.',
  'A coin-flip walk: heads left, tails right.'
];

export const DATE_IDEAS: DateIdea[] = LINES.map((text, index) => ({
  id: `rf${String(index + 1).padStart(3, '0')}`,
  text
}));
