// Content provider for Start Up or Scam
// Items organized by category (column position in CSV)

export interface StartupOrScamContent {
  id: string;
  statement: string;
  answer: string;
  pack: string;
  isReal: boolean;
}

const CSV_CONTENT = `1,A $700 smart juicer that squeezes pre-packed juice bags,STARTUP (Juicero),,31,A smart fork that tracks how fast you eat,STARTUP (HAPIfork),,61,A startup creating meat from plants that "bleeds",STARTUP (Impossible Foods),,91,A smart ring that tracks sleep and health,STARTUP (Oura),,1,"A $700 "Smart" juicer that squeezes pre-packaged bags of juice you could just squeeze by hand.",STARTUP (Juicero)
2,An app that only sends the word "Yo" and raised $1.5M,STARTUP (Yo),,32,An app that pays you to stay off your phone,STARTUP (Forest/others),,62,A helmet that reads your dreams,SCAM,,92,A startup promising immortality through uploads,SCAM,,2,"An app that literally only sends the word "Yo" to your friends and raised $1.5 million.",STARTUP (Yo)
3,A blockchain-powered smart salt shaker,SCAM,,33,A VR headset for pets,SCAM,,63,A company offering cryotherapy freezing sessions,STARTUP,,93,A service that delivers groceries in 10 minutes,STARTUP,,3,"A subscription service that sends you a random "mystery box" of dirt from famous landmarks.",SCAM
4,A startup delivering ice cream via drones,STARTUP,,34,A service that sends you potatoes with messages,STARTUP,,64,A smart mirror with built-in fitness trainer,STARTUP,,94,A company that sells digital land in virtual worlds,STARTUP,,4,"A company that sells "Raw Water"—unfiltered, untreated, and unsterilized spring water for $16 a gallon.",STARTUP (Live Water)
5,A subscription service for renting luxury socks monthly,SCAM,,35,A device that translates baby cries into words,SCAM,,65,A device that turns thoughts into tweets instantly,SCAM,,95,A wearable that lets you taste food in VR,SCAM,,5,"A "Smart Salt Shaker" that connects to Bluetooth, tracks sodium, and has a built-in mood light.",STARTUP (Smalt)
6,A company selling flamethrowers as "not flamethrowers",STARTUP (The Boring Company),,36,A smart mattress that adjusts temperature automatically,STARTUP,,66,A toothbrush that connects to WiFi,STARTUP,,96,A company making reusable rockets,STARTUP (SpaceX),,6,"An AI-powered toothbrush that rewards you with "Smile-Coin" cryptocurrency for every 2 minutes of brushing.",SCAM
7,A device that tracks your dog's thoughts using AI,SCAM,,37,A robot lawyer app to fight parking tickets,STARTUP (DoNotPay),,67,A startup selling invisible sculptures as NFTs,STARTUP,,97,A startup offering AI girlfriends,STARTUP,,7,"Uber for Kittens"—an on-demand service where a driver brings kittens to your office for 15 minutes of snuggling.,STARTUP (Uber/Cheezburger collab)
8,A social network for neighbors to report suspicious activity,STARTUP (Nextdoor),,38,A startup selling bottled fresh air,STARTUP,,68,A robot that folds laundry perfectly,SCAM,,98,A device that lets you breathe underwater without tank,SCAM,,8,"A $1,000 iPhone app called "I Am Rich" that does absolutely nothing except display a red glowing gem.",STARTUP (I Am Rich)
9,A wearable that shocks you when you procrastinate,STARTUP (Pavlok),,39,A coffee mug that keeps your drink at exact temp,STARTUP (Ember),,69,A company offering AI-generated influencers,STARTUP,,99,A company creating brain-computer interfaces,STARTUP (Neuralink),,9,"Cloud-9": A service that uses drones to dry your clothes on a line by flying them at high speeds.,SCAM
10,A service that lets you rent chickens for eggs,STARTUP,,40,A wearable that makes you feel hugs remotely,STARTUP,,70,A drone that follows you and records your life,STARTUP,,100,A startup that lets you invest in sneakers,STARTUP,,10,"A company that leases "Cool Friends" to attend parties with you and boost your social status.",SCAM
11,,101,A smart fridge that orders groceries automatically,STARTUP,,11,"An automated vending machine called "Bodega" intended to replace traditional mom-and-pop corner stores.",STARTUP (Bodega/Stockwell)
12,,102,A startup that prints houses using 3D printers,STARTUP,,12,A wearable device that gives you a mild electric shock every time you spend money over your budget.,STARTUP (Pavlok)
13,,103,A device that charges phone using body heat,SCAM,,13,"AirBnB for Pools"—an app where you can rent out your neighbor's private backyard pool by the hour.,STARTUP (Swimply)
14,,104,A startup offering flying taxis,STARTUP,,14,"A blockchain-based coffee machine that won't brew unless it verifies the "ethical origin" of the beans.,SCAM
15,,105,A company that builds tunnels for fast transport,STARTUP (Boring Company),,15,"A $400 "Smart Hairbrush" that uses a microphone to listen to your hair breaking and tells you if it's dry.",STARTUP (Kérastase/Withings)
16,,106,A wearable that detects lies instantly,SCAM,,16,"A "Smart" wine bottle with a touchscreen that displays the label and prevents the wine from oxidizing.",STARTUP (Kuvée)
17,,107,A startup that rents out designer clothes monthly,STARTUP,,17,"An app called "Tinder for Dogs" that helps owners find playmates for their pets based on breed and energy.,STARTUP (Dig)
18,,108,A company offering AI resume writing tools,STARTUP,,18,"Rent-A-Chicken"—a service that delivers a coop and two hens to your house so you can try urban farming.,STARTUP (Rent The Chicken)
19,,109,A startup selling smart luggage that follows you,STARTUP,,19,"A Bluetooth-enabled toaster that sends a notification to your phone when your bread is "perfectly browned.",STARTUP (Griffin Technology)
20,,110,A device that predicts future stock market perfectly,SCAM,,20,"Solar Roadways"—a plan to replace all asphalt roads with glass solar panels that light up and melt snow.,STARTUP (Solar Roadways)
21,,111,A company offering remote workspaces in VR,STARTUP,,21,"An AI mirror that uses facial recognition to tell you if you look "tired" and orders you an espresso.,SCAM
22,,112,A startup making plant-based seafood,STARTUP,,22,"A company that sells "Canned Air" from the Rocky Mountains to people living in polluted cities.,STARTUP (Vitality Air)
23,,113,A device that translates animal thoughts,SCAM,,23,"A luxury "Commuter Bus" with private sleeping pods and a barista that travels between SF and LA.,STARTUP (Cabin)
24,,114,A company building delivery robots for sidewalks,STARTUP,,24,"Uber for Laundry"—you leave your dirty clothes on the porch, and someone picks them up and washes them.,STARTUP (Rinse/Laundrapp)
25,,115,A startup offering carbon capture technology,STARTUP,,25,"A "Smart Mirror" that uses AI to analyze your skin and then 3D-prints custom makeup onto your face.,SCAM
26,,116,A device that stops aging completely,SCAM,,26,A startup that claimed it could run 200 medical tests using just a single drop of blood from a finger prick.,STARTUP (Theranos)
27,,117,A startup selling solar roof tiles,STARTUP (Tesla),,27,"A "Gravity Powered" electric truck that was actually just rolling down a hill during its demo video.,STARTUP (Nikola)
28,,118,A company offering AI music generation,STARTUP,,28,"Crypto-Cribs"—a high-security nursery that uses the blockchain to track your baby's feeding and sleep cycles.,SCAM
29,,119,A startup making lab-grown diamonds,STARTUP,,29,"A $200 "Smart Candle" that you can light, extinguish, and change the scent of using an app on your phone.",STARTUP (LuDela)
30,,120,"The NoPhone"—a $10 piece of plastic shaped like a smartphone, designed to help people addicted to screens.,STARTUP (NoPhone)`;

const parseCsv = (): StartupOrScamContent[] => {
  const items: StartupOrScamContent[] = [];
  const lines = CSV_CONTENT.trim().split('\n');
  
  const packs = ['classic', 'tech-gadgets', 'health', 'ai-future', 'weird-wild'];
  
  lines.forEach((line) => {
    const groups = line.split(/,,/);
    groups.forEach((group, groupIndex) => {
      const fields = group.split(',');
      if (fields.length >= 3) {
        const id = fields[0].trim();
        const statement = fields[1]?.trim().replace(/^"|"$/g, '') || '';
        const answer = fields[2]?.trim().replace(/^"|"$/g, '') || '';
        
        if (id && statement) {
          const isReal = answer.includes('STARTUP');
          
          items.push({
            id: `sus_${items.length + 1}`,
            statement,
            answer,
            pack: packs[groupIndex] || 'classic',
            isReal,
          });
        }
      }
    });
  });
  
  return items;
};

const ALL_ITEMS = parseCsv();

export const itemsByPack: Record<string, StartupOrScamContent[]> = {
  'classic': ALL_ITEMS.filter(item => item.pack === 'classic'),
  'tech-gadgets': ALL_ITEMS.filter(item => item.pack === 'tech-gadgets'),
  'health': ALL_ITEMS.filter(item => item.pack === 'health'),
  'ai-future': ALL_ITEMS.filter(item => item.pack === 'ai-future'),
  'weird-wild': ALL_ITEMS.filter(item => item.pack === 'weird-wild'),
};

export const getAllItems = (selectedPacks: string[]): StartupOrScamContent[] => {
  if (selectedPacks.length === 0) {
    return [];
  }
  
  const allItems: StartupOrScamContent[] = [];
  selectedPacks.forEach(pack => {
    const packItems = itemsByPack[pack] || [];
    allItems.push(...packItems);
  });
  
  return allItems;
};

export const getRandomItems = (selectedPacks: string[], count: number = 5): StartupOrScamContent[] => {
  const allItems = getAllItems(selectedPacks);
  if (allItems.length === 0) {
    return [];
  }
  const shuffled = [...allItems].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
};