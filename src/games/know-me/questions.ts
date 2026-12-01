import { KnowMeQuestion } from './KnowMeTypes';

const choice = (id: string, label: string) => ({ id, label });

export const KNOW_ME_QUESTIONS: KnowMeQuestion[] = [
  {
    id: 'comfort-food',
    prompt: 'What is {name}\'s go-to comfort food?',
    options: [choice('pizza', 'Pizza'), choice('noodles', 'Noodles'), choice('ice-cream', 'Ice cream'), choice('homemade', 'Something homemade')]
  },
  {
    id: 'clock',
    prompt: 'Is {name} a morning person or a night owl?',
    options: [choice('morning', 'Morning person'), choice('night', 'Night owl'), choice('depends', 'Depends on the day')]
  },
  {
    id: 'recharge',
    prompt: 'How does {name} recharge?',
    options: [choice('alone', 'Time alone'), choice('friends', 'Being with friends'), choice('sleep', 'Sleep'), choice('walk', 'A long walk')]
  },
  {
    id: 'phone',
    prompt: 'What does {name} check first on their phone?',
    options: [choice('messages', 'Messages'), choice('social', 'Social apps'), choice('news', 'News'), choice('time', 'Just the time')]
  },
  {
    id: 'weekend',
    prompt: 'What is {name}\'s ideal weekend?',
    options: [choice('in', 'Stay in'), choice('out', 'Go out'), choice('trip', 'A short trip'), choice('chores', 'Catch up on life admin')]
  },
  {
    id: 'drink',
    prompt: 'What does {name} usually order to drink?',
    options: [choice('coffee', 'Coffee'), choice('tea', 'Tea'), choice('soda', 'Soda'), choice('water', 'Water')]
  },
  {
    id: 'bad-day',
    prompt: 'How does {name} handle a bad day?',
    options: [choice('talk', 'Talk it out'), choice('quiet', 'Keep it in'), choice('joke', 'Joke about it'), choice('vanish', 'Disappear for a bit')]
  },
  {
    id: 'pet',
    prompt: 'Which pet would {name} actually get?',
    options: [choice('dog', 'A dog'), choice('cat', 'A cat'), choice('none', 'Neither'), choice('odd', 'Something unexpected')]
  },
  {
    id: 'texting',
    prompt: 'What is {name}\'s texting style?',
    options: [choice('instant', 'Instant replies'), choice('later', 'Whenever they see it'), choice('voice', 'Voice notes'), choice('short', 'One-word answers')]
  },
  {
    id: 'music',
    prompt: 'What music does {name} default to?',
    options: [choice('pop', 'Pop'), choice('hip-hop', 'Hip-hop'), choice('sad', 'Sad songs'), choice('shuffle', 'Whatever is already on')]
  },
  {
    id: 'bedtime',
    prompt: 'How late does {name} usually stay up?',
    options: [choice('early', 'Before 11'), choice('midnight', 'Around midnight'), choice('late', 'Past 1'), choice('crash', 'Until they crash')]
  },
  {
    id: 'role',
    prompt: 'What role does {name} play in a group?',
    options: [choice('planner', 'The planner'), choice('comic', 'The comic'), choice('quiet', 'The quiet one'), choice('chaos', 'The chaos')]
  },
  {
    id: 'snack',
    prompt: 'Which snack would {name} fight for?',
    options: [choice('chips', 'Chips'), choice('chocolate', 'Chocolate'), choice('fries', 'Fries'), choice('fruit', 'Fruit')]
  },
  {
    id: 'travel',
    prompt: 'How does {name} like to travel?',
    options: [choice('planned', 'Plan everything'), choice('wing', 'Wing it'), choice('mix', 'One big plan, then free'), choice('home', 'They would rather stay home')]
  },
  {
    id: 'annoyed',
    prompt: 'How does {name} show they are annoyed?',
    options: [choice('say', 'They say it'), choice('quiet', 'They go quiet'), choice('joke', 'They make a joke'), choice('subject', 'They change the subject')]
  },
  {
    id: 'celebrate',
    prompt: 'How does {name} like to celebrate?',
    options: [choice('dinner', 'A good dinner'), choice('party', 'A party'), choice('gift', 'A small gift'), choice('nothing', 'Doing nothing special')]
  },
  {
    id: 'bored',
    prompt: 'What does {name} do when they are bored?',
    options: [choice('scroll', 'Scroll'), choice('call', 'Call someone'), choice('project', 'Start a project'), choice('nap', 'Nap')]
  },
  {
    id: 'kitchen',
    prompt: 'What is {name} like in the kitchen?',
    options: [choice('cook', 'Cooks a real meal'), choice('snacks', 'Survives on snacks'), choice('bake', 'Bakes'), choice('order', 'Orders in')]
  },
  {
    id: 'movie',
    prompt: 'How does {name} pick a movie?',
    options: [choice('trending', 'Whatever is trending'), choice('rewatch', 'A comfort rewatch'), choice('someone', 'Lets someone else choose'), choice('plot', 'Reads the plot first')]
  },
  {
    id: 'rain',
    prompt: 'What is {name}\'s rainy-day plan?',
    options: [choice('bed', 'Stay in bed'), choice('out', 'Go out anyway'), choice('cook', 'Cook'), choice('games', 'Games')]
  },
  {
    id: 'honest',
    prompt: 'How honest is {name} with friends?',
    options: [choice('blunt', 'Blunt'), choice('gentle', 'Gentle about it'), choice('asked', 'Only if asked'), choice('dodge', 'They dodge it')]
  },
  {
    id: 'power',
    prompt: 'Which superpower would {name} pick?',
    options: [choice('fly', 'Fly'), choice('minds', 'Read minds'), choice('pause', 'Pause time'), choice('invisible', 'Be invisible')]
  },
  {
    id: 'stress',
    prompt: 'What stresses {name} first?',
    options: [choice('late', 'Running late'), choice('plans', 'Plans changing'), choice('ignored', 'Being ignored'), choice('crowd', 'Too many people')]
  },
  {
    id: 'photos',
    prompt: 'What is {name}\'s photo style?',
    options: [choice('lots', 'Lots of photos'), choice('few', 'A few good ones'), choice('never', 'Never the photographer'), choice('candid', 'Candid only')]
  },
  {
    id: 'arrive',
    prompt: 'How does {name} usually arrive?',
    options: [choice('early', 'Early'), choice('time', 'On time'), choice('late', 'Fashionably late'), choice('lost', 'Lost')]
  },
  {
    id: 'gift',
    prompt: 'What gift would {name} actually want?',
    options: [choice('useful', 'Something useful'), choice('personal', 'Something personal'), choice('food', 'Food'), choice('experience', 'An experience')]
  },
  {
    id: 'cash',
    prompt: 'How does {name} spend extra cash?',
    options: [choice('save', 'Save it'), choice('food', 'Food'), choice('clothes', 'Clothes'), choice('night', 'A night out')]
  },
  {
    id: 'argument',
    prompt: 'How does {name} handle an argument?',
    options: [choice('now', 'Talk now'), choice('space', 'Need space first'), choice('text', 'Write it out'), choice('fine', 'Pretend it is fine')]
  },
  {
    id: 'season',
    prompt: 'What is {name}\'s favorite season?',
    options: [choice('spring', 'Spring'), choice('summer', 'Summer'), choice('fall', 'Fall'), choice('winter', 'Winter')]
  },
  {
    id: 'tell',
    prompt: 'What would friends say is {name}\'s tell?',
    options: [choice('face', 'Their face'), choice('jokes', 'Their jokes'), choice('quiet', 'Going quiet'), choice('explain', 'Over-explaining')]
  },
  {
    id: 'group-size',
    prompt: 'What group size does {name} prefer?',
    options: [choice('one', 'One person'), choice('few', 'A few close friends'), choice('big', 'The bigger the better'), choice('depends', 'Depends on the day')]
  },
  {
    id: 'order',
    prompt: 'How does {name} order food?',
    options: [choice('usual', 'The usual'), choice('new', 'Something new'), choice('share', 'Whatever the table gets'), choice('spice', 'The spiciest thing')]
  },
  {
    id: 'alarm',
    prompt: 'What is {name}\'s alarm situation?',
    options: [choice('one', 'One alarm'), choice('five', 'Five alarms'), choice('someone', 'Someone wakes them'), choice('early', 'They wake up early anyway')]
  },
  {
    id: 'room',
    prompt: 'What does {name} notice first in a room?',
    options: [choice('people', 'The people'), choice('music', 'The music'), choice('food', 'The food'), choice('exit', 'An exit')]
  },
  {
    id: 'secret',
    prompt: 'How well does {name} keep a secret?',
    options: [choice('easy', 'Easily'), choice('try', 'They try'), choice('one', 'They tell one person'), choice('forget', 'They forget they know it')]
  },
  {
    id: 'job',
    prompt: 'What kind of work energy fits {name}?',
    options: [choice('creative', 'Creative'), choice('help', 'Helping people'), choice('charge', 'Being in charge'), choice('alone', 'Working alone')]
  },
  {
    id: 'sorry',
    prompt: 'How does {name} apologize?',
    options: [choice('straight', 'Say it straight'), choice('nice', 'Do something nice'), choice('text', 'A long text'), choice('time', 'They need time first')]
  },
  {
    id: 'playlist',
    prompt: 'What does {name} play while getting ready?',
    options: [choice('hype', 'Something hype'), choice('chill', 'Something chill'), choice('same', 'The same three songs'), choice('silence', 'Silence')]
  },
  {
    id: 'island',
    prompt: 'What would {name} bring to a desert island?',
    options: [choice('book', 'A book'), choice('music', 'Music'), choice('friend', 'A friend'), choice('snacks', 'Snacks')]
  },
  {
    id: 'laugh',
    prompt: 'What is {name}\'s laugh like?',
    options: [choice('loud', 'Loud'), choice('quiet', 'Quiet'), choice('snort', 'A snort'), choice('earned', 'You have to earn it')]
  },
  {
    id: 'surprise',
    prompt: 'How does {name} feel about surprises?',
    options: [choice('love', 'Love them'), choice('hate', 'Hate them'), choice('small', 'Small ones only'), choice('planned', 'Only if they helped plan it')]
  },
  {
    id: 'competitive',
    prompt: 'How competitive is {name}?',
    options: [choice('very', 'Very'), choice('games', 'Only at games'), choice('pretend', 'They pretend they are not'), choice('none', 'Not at all')]
  },
  {
    id: 'clean',
    prompt: 'What is {name}\'s cleaning style?',
    options: [choice('now', 'Right away'), choice('later', 'When it gets bad'), choice('else', 'Someone else does it'), choice('burst', 'A sudden deep clean')]
  },
  {
    id: 'come-to',
    prompt: 'What do friends come to {name} for?',
    options: [choice('advice', 'Advice'), choice('joke', 'A joke'), choice('plan', 'A plan'), choice('ride', 'A ride')]
  },
  {
    id: 'holiday',
    prompt: 'What is {name}\'s holiday energy?',
    options: [choice('all-in', 'All in'), choice('low', 'Low key'), choice('host', 'They host'), choice('gone', 'They disappear')]
  },
  {
    id: 'outfit',
    prompt: 'How does {name} pick an outfit?',
    options: [choice('usual', 'The usual'), choice('clean', 'Whatever is clean'), choice('plan', 'They plan it'), choice('overthink', 'They overthink it')]
  },
  {
    id: 'spice',
    prompt: 'What spice level does {name} actually want?',
    options: [choice('mild', 'Mild'), choice('medium', 'Medium'), choice('hot', 'Hot'), choice('surprise', 'Surprise me')]
  }
];
