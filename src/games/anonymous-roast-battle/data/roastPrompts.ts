import { RoastDifficulty, RoastPrompt } from '../engine/RoastTypes';

const friendly: [string, string][] = [
  ['PERSONALITY', "What would this person's warning label say?"],
  ['HABITS', 'What is their most ridiculous daily habit?'],
  ['PERSONALITY', 'What would their autobiography be called?'],
  ['HABITS', 'What is their most predictable excuse?'],
  ['FUTURE', 'What would they get famous for accidentally?'],
  ['PERSONALITY', 'What is their biggest unnecessary obsession?'],
  ['PERSONALITY', 'If this person were an app, what would their most annoying feature be?'],
  ['PERSONALITY', 'What is something they would absolutely fail at?'],
  ['SOCIAL', 'What would their theme song be, and why is it slightly embarrassing?'],
  ['HABITS', 'What hobby would they start and abandon within a week?'],
  ['SOCIAL', 'What would their group-chat notification sound be?'],
  ['HABITS', 'What is the most unnecessary thing they own?'],
  ['PERSONALITY', 'If they were a weather forecast, what would it always say?'],
  ['SOCIAL', 'What would their catchphrase be if they were a cartoon?'],
  ['FOOD', 'What snack secretly describes their personality?'],
  ['HABITS', 'What would they dramatically overpack for a weekend trip?'],
  ['FOOD', 'What is their most predictable restaurant order?'],
  ['SOCIAL', 'What award would they win that nobody else wanted?'],
  ['WORK', 'What would their out-of-office reply accidentally reveal?'],
  ['SOCIAL', 'If they starred in a sitcom, what would the title be?'],
  ['PERSONALITY', 'What is the smallest problem they treat like a crisis?'],
  ['HABITS', 'What would their phone autocomplete expose?'],
  ['SOCIAL', 'What costume would they refuse to take off?'],
  ['PERSONALITY', 'What is their most useless hidden talent?'],
  ['SOCIAL', 'What would a museum exhibit about them display?'],
  ['HABITS', 'What chore do they avoid with impressive creativity?'],
  ['PERSONALITY', 'What would their personal mascot be?'],
  ['SOCIAL', 'What is the most dramatic way they enter a room?'],
  ['HABITS', 'What would their recipe for a perfect day get wrong?'],
  ['HABITS', 'What everyday object are they weirdly loyal to?'],
  ['SOCIAL', 'What would their yearbook quote have been?'],
  ['SOCIAL', 'What is their most predictable photo pose?'],
  ['WORK', 'If they ran a shop, what would it only sell?'],
  ['HABITS', 'What would their alarm clock have to say to finally wake them?'],
  ['FRIENDSHIP', 'What is the kindest roast their best friend could get away with?']
];

const savage: [string, string][] = [
  ['PERSONALITY', 'What is the biggest red flag about this person?'],
  ['HABITS', 'What would their search history reveal about them?'],
  ['PERSONALITY', 'What is their most embarrassing personality trait?'],
  ['SOCIAL', 'If they were arrested, what would the most ridiculous reason be?'],
  ['PERSONALITY', 'What is their most delusional belief about themselves?'],
  ['DATING', 'What would their worst dating-profile headline be?'],
  ['PERSONALITY', 'What is one thing they think they are good at but absolutely aren\'t?'],
  ['HABITS', 'What is their most predictable bad decision?'],
  ['PERSONALITY', 'What would their villain origin story actually be?'],
  ['SOCIAL', 'What excuse do they use that nobody believes anymore?'],
  ['SOCIAL', 'What would a reality-show confessional about them sound like?'],
  ['HABITS', 'What habit would make a roommate move out by Friday?'],
  ['SOCIAL', 'What would their statue\'s plaque politely leave out?'],
  ['HABITS', 'What is their most expensive way of being wrong?'],
  ['FRIENDSHIP', 'What would their friends definitely say in a wedding speech?'],
  ['SOCIAL', 'What trend did they join three years too late?'],
  ['WORK', 'What would their manager write in the tiniest font?'],
  ['PERSONALITY', 'What is the fastest way to make them defensive?'],
  ['SOCIAL', 'What would their apology tour be called?'],
  ['SOCIAL', 'What story do they tell that gets longer every time?'],
  ['SOCIAL', 'What would a documentary about their group chat be titled?'],
  ['HABITS', 'What is their most chaotic definition of being on time?'],
  ['PERSONALITY', 'What would their superhero weakness actually be?'],
  ['HABITS', 'What purchase do they still defend out loud?'],
  ['SOCIAL', 'What would their antagonist say in a movie trailer?'],
  ['PERSONALITY', 'What is the pettiest hill they would die on?'],
  ['SOCIAL', 'What would their fan club and their critics agree on?'],
  ['WORK', 'What skill do they list that is really just confidence?'],
  ['SOCIAL', 'What would their blooper reel mostly contain?'],
  ['PERSONALITY', 'What is their signature way of making a moment awkward?'],
  ['SOCIAL', 'What would their rising-star headline get wrong?'],
  ['PERSONALITY', 'What rule do they break and then lecture everyone about?'],
  ['WORK', 'What would their most honest character reference say?'],
  ['PERSONALITY', 'What is the most dramatic conclusion they jump to?'],
  ['PERSONALITY', 'What would a loading screen about their personality warn you?']
];

const uncensored: [string, string][] = [
  ['ADULT HUMOUR', 'What would be the most embarrassing thing to find in their bedroom?'],
  ['DATING', 'What would their ex write in a one-star review?'],
  ['DATING', 'What would their dating profile say if it were brutally honest?'],
  ['DATING', 'What is the funniest excuse they could give after being caught flirting?'],
  ['DATING', 'What would make their romantic partner immediately question their life choices?'],
  ['ADULT HUMOUR', 'What is their most ridiculous bedroom-related misconception?'],
  ['DATING', 'What would their late-night texting history suggest they need?'],
  ['DATING', 'What song would start playing at the worst possible romantic moment?'],
  ['ADULT HUMOUR', 'What would their most awkward morning-after small talk be?'],
  ['DATING', 'What dating red flag do they think is actually charming?'],
  ['DATING', 'What would their romantic gesture look like if it went slightly wrong?'],
  ['ADULT HUMOUR', 'What would a friend find in their bedside drawer that is funny rather than mysterious?'],
  ['DATING', 'What pickup line would they absolutely try, and immediately regret?'],
  ['DATING', 'What would their couple\'s costume accidentally imply?'],
  ['ADULT HUMOUR', 'What is their most suspicious reason for going to bed early?'],
  ['DATING', 'What would their dating-app bio be if their friends wrote it?'],
  ['DATING', 'What romantic plan would collapse because of their personality?'],
  ['ADULT HUMOUR', 'What would their most embarrassing locked-notes title be?'],
  ['DATING', 'What would a bartender say they always order when they are trying to flirt?'],
  ['DATING', 'What would their partner\'s group-chat nickname for them be?'],
  ['DATING', 'What is the least smooth way they would try to be smooth?'],
  ['ADULT HUMOUR', 'What would their honeymoon packing list accidentally include?'],
  ['DATING', 'What flirty text would they send to the wrong person?'],
  ['DATING', 'What would their romance novel be titled?'],
  ['DATING', 'What habit would ruin an otherwise promising date?'],
  ['DATING', 'What would their most dramatic "we need to talk" actually be about?'],
  ['DATING', 'What would their friends dare them to admit about their type?'],
  ['DATING', 'What would a cheeky fortune cookie say about their love life?'],
  ['ADULT HUMOUR', 'What would their walk of fame and their walk of shame have in common?'],
  ['ADULT HUMOUR', 'What playful award would an ex give them at a friendly roast?']
];

function build(
  items: [string, string][],
  difficulty: RoastDifficulty,
  start: number
): RoastPrompt[] {
  return items.map(([category, text], index) => ({
    id: `rp${String(start + index).padStart(3, '0')}`,
    category,
    difficulty,
    text
  }));
}

export const ROAST_PROMPTS: RoastPrompt[] = [
  ...build(friendly, 'FRIENDLY', 1),
  ...build(savage, 'SAVAGE', 36),
  ...build(uncensored, 'UNCENSORED', 71)
];
