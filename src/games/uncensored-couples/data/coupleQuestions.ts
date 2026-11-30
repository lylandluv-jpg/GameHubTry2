import {
  CoupleDifficulty,
  CoupleQuestion,
  DIFFICULTY_ORDER
} from '../engine/CouplesMatchTypes';

function text(
  id: string,
  category: string,
  difficulty: CoupleDifficulty,
  prompt: string
): CoupleQuestion {
  return {
    id,
    category,
    difficulty,
    text: prompt,
    type: 'TEXT'
  };
}

function choice(
  id: string,
  category: string,
  difficulty: CoupleDifficulty,
  prompt: string,
  labels: [string, string, string, string]
): CoupleQuestion {
  return {
    id,
    category,
    difficulty,
    text: prompt,
    type: 'MULTIPLE_CHOICE',
    options: labels.map((label, index) => ({
      id: `${id}-${String.fromCharCode(97 + index)}`,
      label
    }))
  };
}

const WHO: [string, string, string, string] = [
  'Partner A',
  'Partner B',
  'Both of us',
  'Neither of us'
];

const FUN: CoupleQuestion[] = [
  text('cq001', 'HABITS', 'FUN', "What is Partner A's most annoying habit?"),
  text('cq002', 'FOOD', 'FUN', 'What food could Partner A eat every day?'),
  text('cq003', 'HABITS', 'FUN', "What is Partner A's favourite way to spend a lazy Sunday?"),
  choice('cq004', 'MEMORIES', 'FUN', 'Who is more likely to forget an anniversary?', WHO),
  text('cq005', 'PERSONALITY', 'FUN', "What is Partner A's biggest guilty pleasure?"),
  text('cq006', 'PERSONALITY', 'FUN', 'What makes Partner A laugh uncontrollably?'),
  choice('cq007', 'HABITS', 'FUN', 'Who takes longer to get ready?', WHO),
  text('cq008', 'DATING', 'FUN', "What is Partner A's dream holiday destination?"),
  text('cq009', 'PERSONALITY', 'FUN', "What is Partner A's biggest pet peeve?"),
  text('cq010', 'EMBARRASSING', 'FUN', "What is Partner A's most embarrassing habit?"),
  choice('cq011', 'HABITS', 'FUN', 'Partner A is usually which kind of sleeper?', [
    'Morning person',
    'Night owl',
    'Depends on the day',
    'A professional snooze-button athlete'
  ]),
  text('cq012', 'FOOD', 'FUN', "What snack does Partner A pretend they are not hiding?"),
  text('cq013', 'PERSONALITY', 'FUN', 'Which song can Partner A sing from start to finish?'),
  choice('cq014', 'HABITS', 'FUN', 'Who is more likely to leave dishes in the sink?', WHO),
  text('cq015', 'FOOD', 'FUN', "What is Partner A's exact coffee or tea order?"),
  text('cq016', 'PERSONALITY', 'FUN', 'What did Partner A want to be when they were a kid?'),
  text('cq017', 'EMBARRASSING', 'FUN', 'What phrase does Partner A repeat far too often?'),
  choice('cq018', 'HABITS', 'FUN', 'Who is messier around the house?', WHO),
  text('cq019', 'FOOD', 'FUN', "What pizza topping does Partner A always ask for?"),
  text('cq020', 'PERSONALITY', 'FUN', 'Which film does Partner A quote in everyday conversation?'),
  choice('cq021', 'HABITS', 'FUN', 'Who is more likely to get lost on a simple trip?', WHO),
  text('cq022', 'HABITS', 'FUN', "What is Partner A's worst habit in the car?"),
  choice('cq023', 'HABITS', 'FUN', 'Who takes longer to text back?', WHO),
  text('cq024', 'PERSONALITY', 'FUN', 'What is the first thing Partner A does after waking up?'),
  text('cq025', 'FOOD', 'FUN', 'Which dessert will Partner A never turn down?'),
  choice('cq026', 'HABITS', 'FUN', 'Who hogs the blanket?', WHO),
  text('cq027', 'PERSONALITY', 'FUN', 'Which hobby would Partner A start tomorrow if time and money were free?'),
  text('cq028', 'EMBARRASSING', 'FUN', 'What is a ridiculous fear Partner A will admit out loud?'),
  choice('cq029', 'PERSONALITY', 'FUN', 'Who is more stubborn in a friendly argument?', WHO),
  text('cq030', 'HABITS', 'FUN', "What is Partner A's favourite way to procrastinate?"),
  text('cq031', 'FOOD', 'FUN', 'Which kitchen skill is Partner A secretly proud of?'),
  choice('cq032', 'PERSONALITY', 'FUN', 'Who is more likely to cry at a film?', WHO),
  text('cq033', 'PERSONALITY', 'FUN', 'What secret talent does Partner A have?'),
  choice('cq034', 'HABITS', 'FUN', 'Who spends more time getting dressed for a casual plan?', WHO),
  text('cq035', 'DATING', 'FUN', 'What would Partner A put on a perfect rainy-day playlist?'),
  text('cq036', 'EMBARRASSING', 'FUN', 'What is the most chaotic thing in Partner A\'s camera roll?'),
  choice('cq037', 'MEMORIES', 'FUN', 'Who is better at remembering birthdays?', WHO),
  text('cq038', 'PERSONALITY', 'FUN', 'Which celebrity crush would Partner A actually admit to?'),
  text('cq039', 'HABITS', 'FUN', 'How does Partner A behave in a group chat?'),
  text('cq040', 'FOOD', 'FUN', 'What meal does Partner A cook when they want to impress?')
];

const ROMANTIC: CoupleQuestion[] = [
  text('cq041', 'ROMANCE', 'ROMANTIC', 'What makes Partner A feel most loved?'),
  choice('cq042', 'AFFECTION', 'ROMANTIC', 'Where does Partner A enjoy being kissed the most?', [
    'Lips',
    'Forehead',
    'Neck',
    'Hands'
  ]),
  text('cq043', 'ROMANCE', 'ROMANTIC', "What is Partner A's favourite romantic gesture?"),
  text('cq044', 'DATING', 'ROMANTIC', "What is Partner A's ideal date night?"),
  text('cq045', 'ATTRACTION', 'ROMANTIC', 'What outfit does Partner A find most attractive on their partner?'),
  text('cq046', 'ROMANCE', 'ROMANTIC', "What is Partner A's biggest romantic fantasy?"),
  choice('cq047', 'AFFECTION', 'ROMANTIC', 'Who usually initiates a kiss?', WHO),
  text('cq048', 'ATTRACTION', 'ROMANTIC', 'What makes Partner A feel butterflies?'),
  choice('cq049', 'AFFECTION', 'ROMANTIC', "What is Partner A's favourite way to receive affection?", [
    'Words',
    'Touch',
    'Quality time',
    'Little gifts'
  ]),
  text('cq050', 'MEMORIES', 'ROMANTIC', "What is Partner A's most memorable romantic moment together?"),
  choice('cq051', 'AFFECTION', 'ROMANTIC', "Which love language fits Partner A best?", [
    'Words of affirmation',
    'Physical touch',
    'Acts of service',
    'Quality time'
  ]),
  text('cq052', 'ROMANCE', 'ROMANTIC', 'Which song feels like your relationship to Partner A?'),
  text('cq053', 'AFFECTION', 'ROMANTIC', 'What does a perfect goodnight look like for Partner A?'),
  choice('cq054', 'ROMANCE', 'ROMANTIC', 'Who usually says "I love you" first in the day?', WHO),
  text('cq055', 'DATING', 'ROMANTIC', 'Where would Partner A want a first dance, even if it is imaginary?'),
  text('cq056', 'ATTRACTION', 'ROMANTIC', 'Which compliment makes Partner A melt?'),
  choice('cq057', 'ROMANCE', 'ROMANTIC', 'Who is more likely to plan a surprise?', WHO),
  text('cq058', 'DATING', 'ROMANTIC', 'What slow activity does Partner A love doing together?'),
  text('cq059', 'DATING', 'ROMANTIC', 'What small detail makes a date feel special to Partner A?'),
  choice('cq060', 'PERSONALITY', 'ROMANTIC', 'Who gets jealous more easily?', WHO),
  choice('cq061', 'AFFECTION', 'ROMANTIC', 'How does Partner A prefer a sweet message?', [
    'Handwritten note',
    'Voice note',
    'Text',
    'Said in person'
  ]),
  text('cq062', 'MEMORIES', 'ROMANTIC', 'What would Partner A plan for a dream anniversary?'),
  text('cq063', 'AFFECTION', 'ROMANTIC', 'What nickname does Partner A secretly like?'),
  choice('cq064', 'ROMANCE', 'ROMANTIC', 'Who usually apologises first after a spat?', WHO),
  text('cq065', 'ATTRACTION', 'ROMANTIC', 'What scent feels romantic to Partner A?'),
  text('cq066', 'MEMORIES', 'ROMANTIC', 'Which photo of the two of you would Partner A frame?'),
  choice('cq067', 'AFFECTION', 'ROMANTIC', 'Who is more affectionate in public?', WHO),
  text('cq068', 'ROMANCE', 'ROMANTIC', 'What tiny daily gesture does Partner A always notice?'),
  choice('cq069', 'DATING', 'ROMANTIC', 'Which setting does Partner A find more romantic?', [
    'Rain on the window',
    'City lights',
    'Sunrise',
    'A quiet kitchen'
  ]),
  text('cq070', 'MEMORIES', 'ROMANTIC', 'What moment together does Partner A replay in their head?'),
  text('cq071', 'ROMANCE', 'ROMANTIC', 'What gift would Partner A keep forever?'),
  choice('cq072', 'AFFECTION', 'ROMANTIC', 'Who reaches for the other person\'s hand more often?', WHO),
  text('cq073', 'DATING', 'ROMANTIC', 'What trip for two is at the top of Partner A\'s list?'),
  text('cq074', 'AFFECTION', 'ROMANTIC', 'What does "I am thinking of you" look like to Partner A?'),
  choice('cq075', 'DATING', 'ROMANTIC', 'Which date would Partner A choose tonight?', [
    'Dancing in the kitchen',
    'A rooftop',
    'Dinner at home',
    'A long walk'
  ]),
  text('cq076', 'MEMORIES', 'ROMANTIC', 'What is the first thing Partner A noticed about their partner?'),
  choice('cq077', 'ROMANCE', 'ROMANTIC', 'Who is the bigger romantic?', WHO),
  text('cq078', 'ROMANCE', 'ROMANTIC', 'What promise does Partner A most want kept?'),
  text('cq079', 'ROMANCE', 'ROMANTIC', 'What is Partner A\'s favourite way to end a disagreement?'),
  text('cq080', 'AFFECTION', 'ROMANTIC', 'What makes Partner A feel chosen?')
];

const UNCENSORED: CoupleQuestion[] = [
  text('cq081', 'INTIMACY', 'UNCENSORED', "What is Partner A's biggest turn-on?"),
  text('cq082', 'INTIMACY', 'UNCENSORED', "What is Partner A's favourite intimate position?"),
  text('cq083', 'FANTASIES', 'UNCENSORED', "What is Partner A's biggest bedroom fantasy?"),
  choice('cq084', 'INTIMACY', 'UNCENSORED', "What is Partner A's favourite place to be kissed?", [
    'Lips',
    'Neck',
    'Chest',
    'Inner thigh'
  ]),
  text('cq085', 'INTIMACY', 'UNCENSORED', "What is Partner A's biggest intimate pet peeve?"),
  text('cq086', 'FANTASIES', 'UNCENSORED', 'What is one adventurous thing Partner A would like to try, only if you both want it?'),
  text('cq087', 'INTIMACY', 'UNCENSORED', "What is Partner A's favourite way to initiate intimacy?"),
  text('cq088', 'ATTRACTION', 'UNCENSORED', "What is Partner A's biggest weakness when their partner flirts?"),
  text('cq089', 'INTIMACY', 'UNCENSORED', "What is Partner A's favourite kind of intimate surprise?"),
  text('cq090', 'FANTASIES', 'UNCENSORED', 'What is something Partner A has always wanted to try with their partner?'),
  text('cq091', 'ATTRACTION', 'UNCENSORED', 'What makes Partner A feel most desired?'),
  choice('cq092', 'INTIMACY', 'UNCENSORED', 'When does Partner A prefer intimacy?', [
    'Morning',
    'Late at night',
    'Whenever the mood arrives',
    'After a planned date'
  ]),
  choice('cq093', 'INTIMACY', 'UNCENSORED', 'What lighting does Partner A prefer?', [
    'Lights on',
    'Lights off',
    'Candlelight',
    'They do not mind'
  ]),
  text('cq094', 'INTIMACY', 'UNCENSORED', 'Which words or kind of touch undo Partner A?'),
  choice('cq095', 'INTIMACY', 'UNCENSORED', 'What pace does Partner A prefer when you are both in the mood?', [
    'Slow',
    'Playful',
    'Intense',
    'A surprise, if they already said yes'
  ]),
  text('cq096', 'ATTRACTION', 'UNCENSORED', 'What outfit is an immediate yes for Partner A?'),
  choice('cq097', 'INTIMACY', 'UNCENSORED', 'Who usually starts things?', WHO),
  text('cq098', 'BOUNDARIES', 'UNCENSORED', 'What boundary does Partner A want respected every time?'),
  text('cq099', 'INTIMACY', 'UNCENSORED', 'What kind of aftercare or closeness does Partner A like afterwards?'),
  text('cq100', 'AFFECTION', 'UNCENSORED', 'What compliment during intimacy would Partner A love to hear?'),
  text('cq101', 'FANTASIES', 'UNCENSORED', 'Where at home would Partner A love a spontaneous moment, if you both agree?'),
  choice('cq102', 'INTIMACY', 'UNCENSORED', 'How does Partner A like to be teased?', [
    'Eye contact',
    'Whispers',
    'Playful texts earlier in the day',
    'Slow touch'
  ]),
  choice('cq103', 'INTIMACY', 'UNCENSORED', 'Does Partner A want music on?', [
    'Music on',
    'Quiet',
    'Whatever is already playing',
    'They would rather decide in the moment'
  ]),
  text('cq104', 'INTIMACY', 'UNCENSORED', 'What does Partner A wish their partner knew about desire?'),
  text('cq105', 'INTIMACY', 'UNCENSORED', 'What kind of build-up does Partner A enjoy most?'),
  choice('cq106', 'FANTASIES', 'UNCENSORED', 'Who is more adventurous when you both consent?', WHO),
  text('cq107', 'INTIMACY', 'UNCENSORED', 'What signal does Partner A use when they want attention?'),
  text('cq108', 'BOUNDARIES', 'UNCENSORED', 'What instantly kills the mood for Partner A?'),
  text('cq109', 'FANTASIES', 'UNCENSORED', 'What sweet-and-spicy fantasy would Partner A actually talk about?'),
  text('cq110', 'INTIMACY', 'UNCENSORED', 'How does Partner A like to be asked for a yes?'),
  choice('cq111', 'INTIMACY', 'UNCENSORED', 'Does Partner A prefer intimacy to be planned or spontaneous?', [
    'Spontaneous',
    'Planned',
    'A mix',
    'Only when they bring it up'
  ]),
  text('cq112', 'ATTRACTION', 'UNCENSORED', 'What scent, fabric, or detail does it for Partner A?'),
  choice('cq113', 'PERSONALITY', 'UNCENSORED', 'Who is more expressive in private?', WHO),
  text('cq114', 'INTIMACY', 'UNCENSORED', 'What should "come here" sound like to Partner A?'),
  text('cq115', 'INTIMACY', 'UNCENSORED', 'What is Partner A\'s favourite way to start slowly?'),
  choice('cq116', 'FANTASIES', 'UNCENSORED', 'Who is more likely to suggest trying something new?', WHO),
  text('cq117', 'BOUNDARIES', 'UNCENSORED', 'What privacy rule matters most to Partner A?'),
  text('cq118', 'INTIMACY', 'UNCENSORED', 'What is Partner A\'s favourite way to say yes?'),
  text('cq119', 'INTIMACY', 'UNCENSORED', 'What does Partner A want more of between you?'),
  text('cq120', 'FANTASIES', 'UNCENSORED', 'What flirtatious message would Partner A want to receive today?')
];

export const COUPLE_QUESTIONS: CoupleQuestion[] = [...FUN, ...ROMANTIC, ...UNCENSORED];

function assertDeck(questions: CoupleQuestion[]): void {
  const counts: Record<CoupleDifficulty, number> = {
    FUN: 0,
    ROMANTIC: 0,
    UNCENSORED: 0
  };
  const ids = new Set<string>();
  const prompts = new Set<string>();

  questions.forEach(question => {
    counts[question.difficulty] += 1;
    if (ids.has(question.id)) {
      throw new Error(`Duplicate couple question id ${question.id}`);
    }
    ids.add(question.id);
    if (prompts.has(question.text)) {
      throw new Error(`Duplicate couple question text ${question.id}`);
    }
    prompts.add(question.text);
    if (question.type === 'MULTIPLE_CHOICE') {
      if (!question.options || question.options.length !== 4) {
        throw new Error(`Multiple choice question ${question.id} needs 4 options`);
      }
    }
  });

  DIFFICULTY_ORDER.forEach(difficulty => {
    if (counts[difficulty] !== 40) {
      throw new Error(`Expected 40 ${difficulty} questions, found ${counts[difficulty]}`);
    }
  });
}

assertDeck(COUPLE_QUESTIONS);

export function questionsFor(difficulties: CoupleDifficulty[]): CoupleQuestion[] {
  const selected = new Set(difficulties);
  return COUPLE_QUESTIONS.filter(question => selected.has(question.difficulty));
}

export function contentPreview(): { difficulty: CoupleDifficulty; text: string }[] {
  return DIFFICULTY_ORDER.map(difficulty => {
    const question = COUPLE_QUESTIONS.find(item => item.difficulty === difficulty);
    return {
      difficulty,
      text: question ? question.text : ''
    };
  });
}
