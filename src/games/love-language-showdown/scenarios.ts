import { LoveLanguage, ShowdownScenario } from './ShowdownTypes';

function options(id: string, lines: Record<LoveLanguage, string>): ShowdownScenario['options'] {
  const order: LoveLanguage[] = ['words', 'time', 'gifts', 'service', 'touch'];
  return order.map(language => ({
    id: `${id}-${language}`,
    language,
    text: lines[language]
  }));
}

export const SHOWDOWN_SCENARIOS: ShowdownScenario[] = [
  {
    id: 'long-week',
    prompt: 'You get home after a long week. What would actually help?',
    options: options('long-week', {
      words: 'Hear that I handled the week well.',
      time: 'An evening with phones put away.',
      gifts: 'A small treat with my name on it.',
      service: 'Dinner already handled, mess included.',
      touch: 'A long hug before we talk about anything.'
    })
  },
  {
    id: 'nailed-it',
    prompt: 'You just pulled off something hard. How do you want it marked?',
    options: options('nailed-it', {
      words: 'Tell me, specifically, what I did well.',
      time: 'Celebrate by spending the night together.',
      gifts: 'A little surprise that says you noticed.',
      service: 'Take one task off me so I can enjoy it.',
      touch: 'Grab my hand and do a happy dance with me.'
    })
  },
  {
    id: 'under-the-weather',
    prompt: 'You are sick on the couch. What do you want from your partner?',
    options: options('under-the-weather', {
      words: 'Check in and tell me you are glad I am resting.',
      time: 'Sit nearby, even if we barely talk.',
      gifts: 'Bring the snack or drink I always want.',
      service: 'Handle the chores so I do not have to.',
      touch: 'A careful cuddle until I fall asleep.'
    })
  },
  {
    id: 'birthday-morning',
    prompt: 'It is your birthday morning. What makes it feel like yours?',
    options: options('birthday-morning', {
      words: 'A note or message that is only about me.',
      time: 'Unrushed time before the day starts.',
      gifts: 'One present you clearly chose for me.',
      service: 'Breakfast made so I can stay in bed.',
      touch: 'Wake up close, no rush to get up.'
    })
  },
  {
    id: 'after-a-fight',
    prompt: 'You argued, and the air is still weird. What helps you come back?',
    options: options('after-a-fight', {
      words: 'Hear “we are okay” in plain language.',
      time: 'Sit down and finish the talk without a timer.',
      gifts: 'A small peace offering, even a silly one.',
      service: 'Do the thing we fought about, without a speech.',
      touch: 'Reach for me first, then we can talk.'
    })
  },
  {
    id: 'free-saturday',
    prompt: 'A rare free Saturday shows up. How do you want to spend it?',
    options: options('free-saturday', {
      words: 'Make a plan out loud so I know I matter in it.',
      time: 'The whole day together, one shared plan.',
      gifts: 'Go get one small thing we have been putting off.',
      service: 'Split the errands so the fun part is real.',
      touch: 'Stay in, close, and let the day be slow.'
    })
  },
  {
    id: 'money-stress',
    prompt: 'Money is tight and you are stressed. What steadies you?',
    options: options('money-stress', {
      words: 'Tell me we will figure it out together.',
      time: 'Look at the numbers with me, side by side.',
      gifts: 'A tiny treat that does not blow the budget.',
      service: 'Take one money task so it is not all on me.',
      touch: 'Hold me while I say the worried part out loud.'
    })
  },
  {
    id: 'their-friends',
    prompt: 'You are about to meet people who matter to your partner. What do you want beforehand?',
    options: options('their-friends', {
      words: 'A pep talk that says I belong there.',
      time: 'A few quiet minutes together before we go.',
      gifts: 'Help me pick something to wear or bring.',
      service: 'Handle the ride, the time, or the details.',
      touch: 'A hand squeeze on the way in.'
    })
  },
  {
    id: 'been-apart',
    prompt: 'You have been apart for a few days. What does the reunion need?',
    options: options('been-apart', {
      words: 'Tell me what you missed, specifically.',
      time: 'The first hour with nowhere else to be.',
      gifts: 'Come back with one small “I thought of you.”',
      service: 'Walk in and take something off my plate.',
      touch: 'A real hello hug before the updates start.'
    })
  },
  {
    id: 'messy-house',
    prompt: 'The place is a mess and you are both tired. What do you want?',
    options: options('messy-house', {
      words: 'Agree out loud that we are a team, not opponents.',
      time: 'Twenty focused minutes, then we stop together.',
      gifts: 'Order something easy so the night still feels kind.',
      service: 'You take the worst chore without being asked.',
      touch: 'A reset hug, then we tackle one corner.'
    })
  },
  {
    id: 'overlooked',
    prompt: 'You have been feeling a little invisible. What reaches you?',
    options: options('overlooked', {
      words: 'Name something you noticed about me this week.',
      time: 'Ask me about my day and stay for the answer.',
      gifts: 'A surprise that proves I was on your mind.',
      service: 'Do a job I usually carry alone.',
      touch: 'Come find me and stay close for a minute.'
    })
  },
  {
    id: 'bad-day-home',
    prompt: 'A bad day followed you home. What do you want first?',
    options: options('bad-day-home', {
      words: 'Let me vent, and tell me it makes sense.',
      time: 'Clear the evening so I do not have to perform.',
      gifts: 'Have my comfort thing ready when I walk in.',
      service: 'Take the evening logistics off my hands.',
      touch: 'Pull me in and let me be quiet there.'
    })
  }
];
