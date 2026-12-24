// Quests, daily missions, achievements and skills. `key` is what gets counted, see `progress` in game/quests.ts.
import type { Look } from './looks.ts';

export type Who = 'odd' | 'vera' | 'imre' | 'nox';
const face = (o: Partial<Look>): Look => ({ name: '', body: 'guy', skin: 'light', hair: 'shaggy', hairColor: 'gray', beard: 'none', eyes: 'relaxed', eyeColor: 'blue', brows: 'thick', nose: 'straight', mouth: 'calm', ...o });
export const PEOPLE: Record<Who, { name: string; job: string; look: Look }> = {
  odd: { name: 'Old Oddvar', job: 'Retired diver', look: face({ beard: 'full' }) },
  vera: { name: 'Vera Kosta', job: 'Black market trader', look: face({ body: 'girl', skin: 'tan', hair: 'bun', hairColor: 'black', eyes: 'almond', eyeColor: 'dark', brows: 'arched' }) },
  imre: { name: 'Dr. Imre Sand', job: 'Marine scientist', look: face({ skin: 'deep', hair: 'buzz', hairColor: 'black', beard: 'short', eyes: 'round', eyeColor: 'hazel', nose: 'wide' }) },
  nox: { name: 'Nox', job: 'Treasure hunter', look: face({ body: 'girl', skin: 'porcelain', hair: 'straight', hairColor: 'red', eyes: 'lashes', eyeColor: 'green', brows: 'arched' }) },
};

export interface Quest { id: string; who: Who; zone: number; title: string; text: string; goal: string; key: string; need: number; coins: number }

/** What one quest pays in each zone. All of a zone's quests together add about a fifth to what dives earn there. */
export const QUEST_COINS = [5, 20, 70, 260, 1000, 2100];
type Row = [who: Who, title: string, text: string, goal: string, key: string, need: number];
const list = (kind: string, rows: Row[][]) => rows.flatMap((zone, z) => zone.map(([who, title, text, goal, key, need], i): Quest => ({ id: `${kind}${z}-${i}`, who, zone: z, title, text, goal, key, need, coins: QUEST_COINS[z] })));

export const STORY: Quest[] = list('s', [
  [
    ['odd', 'First breath', 'The storm took my boat and my knees. You still have yours. Dive, touch what glows, and come back up before the air is gone.', 'Finish a dive safely', 'home', 1],
    ['vera', 'Everything has a price', 'I buy what the sea gives back. No questions. Bring me a few things and we will get along.', 'Sell 5 items', 'sold', 5],
    ['odd', 'Something to carry it in', 'Two hands hold four things. Get a bag, a real one. Then we can talk about depth.', 'Own a bag', 'gear:bag', 1],
    ['odd', 'Ten meters', 'There is an iron anchor at ten meters. Light its lamp and it will always bring you home.', 'Light the 10 m lamp', 'checkpoint:10', 1],
    ['odd', 'The king of scrap', 'A crab as big as a car sits below the shallows. It took a brass plate from my boat. That plate had a map on it.', 'Beat the Giant King Crab', 'boss:0', 1],
  ],
  [
    ['imre', 'A dead reef', 'The plate shows a city under the trench. I thought it was a story. But this reef died in one night, and stories do not do that. Buy a wetsuit and see.', 'Own the Shorty Wetsuit', 'gear:suit', 2],
    ['imre', 'Who lives here now', 'Only the things with poison stayed. Thin them out, and stay away from the spines.', 'Beat 5 creatures of the reef', 'killzone:1', 5],
    ['nox', 'Another hunter', 'You are the one with the plate. I have been in these tunnels. People drew on the walls long before us. Go and look.', 'Find a wall drawing in the Coral Tunnels', 'drawing:1', 1],
    ['odd', 'Thirty meters', 'I lost a friend at thirty. Light the lamp there. For them.', 'Light the 30 m lamp', 'checkpoint:30', 1],
    ['nox', 'It swallowed the key', 'The drawing shows an eel with a key in its throat. I have seen that eel. It has seen me too.', 'Beat the Titan Moray', 'boss:1', 1],
  ],
  [
    ['vera', 'The coast of wrecks', 'The key has a ship\'s name on it: the Halvard. It went down on the coast of wrecks with a crown on board. You need the thick suit.', 'Own the 7mm Full Wetsuit', 'gear:suit', 3],
    ['odd', 'Bring a light', 'It gets dim down there. A diver without a light is just bait.', 'Own a Rare light', 'gear:light', 3],
    ['nox', 'Inside the Halvard', 'The key opens a door inside the sunken ship. Find the key, find the door, take what is behind it.', 'Reach the treasure room of the Sunken Ship', 'treasure:2', 1],
    ['imre', 'Seventy meters', 'The captain\'s notes speak of singing from below. Light the lamp at seventy and listen.', 'Light the 70 m lamp', 'checkpoint:70', 1],
    ['nox', 'The ghost of the Halvard', 'The crew did not drown. Something with eight arms kept the ship. It still does.', 'Beat the Ghost Ship Octopus', 'boss:2', 1],
  ],
  [
    ['imre', 'Where the floor ends', 'After seventy meters the ground just stops. The octopus had a stone in its nest, warm to the touch. It points down.', 'Own the Drysuit', 'gear:suit', 4],
    ['odd', 'Teeth', 'Sharks do not hate you. They are just very good at one thing. Be better at yours.', 'Beat 8 creatures of the Drop-Off', 'killzone:3', 8],
    ['nox', 'The blue hole', 'A straight shaft, with a current that pulls. The old divers of the city trained there. Their marks are on the wall.', 'Find a wall drawing in the Blue Hole', 'drawing:3', 1],
    ['imre', 'Two hundred meters', 'No sunlight has ever touched what is past two hundred. Light our lamp there.', 'Light the 200 m lamp', 'checkpoint:200', 1],
    ['odd', 'The scar', 'White, one eye, a scar down its side. That was my harpoon, thirty years ago. Finish it.', 'Beat the Scarred Great White', 'boss:3', 1],
  ],
  [
    ['vera', 'A suit made of steel', 'Nobody has ordered this suit since the war. I had to wake up a man in a very old factory. Do not scratch it.', 'Own the Atmospheric Diving Suit', 'gear:suit', 5],
    ['imre', 'Living light', 'Everything makes its own light here. It is beautiful. Most of it wants to eat you.', 'Beat 8 creatures of the Twilight Zone', 'killzone:4', 8],
    ['nox', 'The crystal road', 'The crystals in the cavern grow in straight lines. Nature does not do that. It is a road, and it goes to the city.', 'Reach the treasure room of the Crystal Cavern', 'treasure:4', 1],
    ['imre', 'Seven hundred meters', 'The singing is louder. It is not a whale. Light the lamp at seven hundred.', 'Light the 700 m lamp', 'checkpoint:700', 1],
    ['odd', 'Arms like ship ropes', 'It guards the last gate. My father called it the Colossus and never dived again.', 'Beat the Colossal Squid', 'boss:4', 1],
  ],
  [
    ['vera', 'The last suit', 'Red steel from the skin of something that fell to the bottom. I will not ask what you do with it. Come back and tell me anyway.', 'Own the Leviathan Exosuit', 'gear:suit', 6],
    ['nox', 'The lost city', 'I can see its towers from here. I do not have your suit, so go for both of us.', 'Enter the Lost City Ruins', 'cave:5', 1],
    ['imre', 'What the walls say', 'Read the walls. I must know why they went down here, and what they were singing to.', 'Find 2 wall drawings in the Lost City', 'drawing:5', 2],
    ['nox', 'The throne room', 'Two switches, one door. Behind it is everything they tried to hide.', 'Reach the treasure room of the Lost City', 'treasure:5', 1],
    ['odd', 'The thing they fed', 'The city did not sink. It was pulled. End it, diver. Then come home. I will put the lamp on.', 'Beat the Leviathan', 'boss:5', 1],
  ],
]);

export const SIDE: Quest[] = list('e', [
  [
    ['imre', 'An old friend', 'A turtle older than me lives in the shallows. Stay near it for a moment and take its picture.', 'Photograph a turtle', 'photo:turtle', 1],
    ['odd', 'My ring', 'I lost my ring in the grotto. I will not say how. Look in the deepest room.', 'Reach the treasure room of the Sea Grotto', 'treasure:0', 1],
    ['vera', 'Shells sell', 'Black shells. City people pay for them. Do not ask me why.', 'Bring home 6 black shells', 'loot:seashell', 6],
    ['odd', 'Pests', 'Those crabs cut my nets. Return the favor.', 'Beat 4 Scrap Crabs', 'kill:crab', 4],
  ],
  [
    ['imre', 'Map the tunnels', 'I want to know how far the Coral Tunnels go. Go to the end for me.', 'Reach the treasure room of the Coral Tunnels', 'treasure:1', 1],
    ['vera', 'Pearls', 'Two pearls, one buyer, no names.', 'Bring home 2 pearls', 'loot:pearl', 2],
    ['imre', 'Clever animals', 'The dolphins here lead divers to chests. I need proof, or nobody will believe me.', 'Photograph 2 dolphins', 'photo:dolphin', 2],
    ['odd', 'Holes in the wall', 'Every hole has a moray. Clear some holes.', 'Beat 5 Moray Eels', 'kill:moray', 5],
  ],
  [
    ['vera', 'Silver from the Halvard', 'Coins with the old king on them. Three will do.', 'Bring home 3 silver coins', 'loot:silvercoins', 3],
    ['nox', 'Behind the wall', 'Some cave walls are cracked. Hit them. You are welcome.', 'Break 2 cracked walls', 'secret', 2],
    ['imre', 'Drawings of the ship', 'Someone on the Halvard drew the city on the ship\'s wall. Before it sank. Think about that.', 'Find a wall drawing in the Sunken Ship', 'drawing:2', 1],
    ['odd', 'Bulls', 'Bull sharks follow my friends\' boats. Make them afraid of us.', 'Beat 5 Bull Sharks', 'kill:bullshark', 5],
  ],
  [
    ['imre', 'The gray whale', 'It passes the Drop-Off every winter. Alone. I would like to have a picture of it.', 'Photograph a whale', 'photo:whale', 1],
    ['vera', 'Gold is gold', 'Three bars. I pay the normal price. I am not a monster.', 'Bring home 3 gold bars', 'loot:goldbar', 3],
    ['nox', 'To the bottom of the hole', 'I dropped a very good lamp in the Blue Hole. Keep it. Just tell me what is down there.', 'Reach the treasure room of the Blue Hole', 'treasure:3', 1],
    ['odd', 'Red squid', 'They hunt in packs and flash red. Hit them when they rest.', 'Beat 8 Humboldt Squid', 'kill:humboldt', 8],
  ],
  [
    ['imre', 'Light in a jar', 'Three glowing shells for my laboratory, please. Whole ones.', 'Bring home 3 glowing shells', 'loot:glowshell', 3],
    ['nox', 'The crystal pictures', 'The pictures in the crystal cave move when your light moves. Go and see.', 'Find a wall drawing in the Crystal Cavern', 'drawing:4', 1],
    ['vera', 'A stone from the sky', 'A buyer wants a meteorite. Two, if you can.', 'Bring home 2 meteorite chunks', 'loot:meteorite', 2],
    ['odd', 'Goblins', 'Their jaws come out of their face. I still dream about it.', 'Beat 6 Goblin Sharks', 'kill:goblin', 6],
  ],
  [
    ['vera', 'Fire glass', 'Volcanic crystals. Four. My best customer cries when she sees them.', 'Bring home 4 volcanic crystals', 'loot:volcanic', 4],
    ['imre', 'False light', 'Some lights down there look like loot and are not. Remove a few.', 'Beat 6 Anglerfish', 'kill:angler', 6],
    ['nox', 'Every room', 'The city is bigger than one visit. Go three times. Bring me a story each time.', 'Enter the Lost City 3 times', 'cave:5', 3],
    ['odd', 'What stalks the trench', 'It has no name. We just call it the stalker, and we call it quietly.', 'Beat 6 Trench Stalkers', 'kill:stalker', 6],
  ],
]);

/** Daily missions. `need` grows with nothing: each can be done in a dive or two. Three are picked each day. */
export const DAILY: { id: string; goal: string; key: string; need: number }[] = [
  { id: 'd-sell', goal: 'Sell 8 items', key: 'sold', need: 8 }, { id: 'd-kill', goal: 'Beat 5 creatures', key: 'kill', need: 5 },
  { id: 'd-home', goal: 'Finish 3 dives safely', key: 'home', need: 3 }, { id: 'd-clean', goal: 'Finish a dive with full health', key: 'clean', need: 1 },
  { id: 'd-chest', goal: 'Open 3 chests', key: 'chest', need: 3 }, { id: 'd-cave', goal: 'Visit a cave', key: 'cave', need: 1 },
  { id: 'd-loot', goal: 'Bring home 15 items', key: 'loot', need: 15 }, { id: 'd-photo', goal: 'Photograph a friendly animal', key: 'photo', need: 1 },
  { id: 'd-supply', goal: 'Use a supply in a dive', key: 'supply', need: 1 }, { id: 'd-treasure', goal: 'Reach a treasure room', key: 'treasure', need: 1 },
];

export const MEDALS = ['Bronze', 'Silver', 'Gold'];
export const ACHIEVEMENTS: { id: string; name: string; goal: string; key: string; needs: [number, number, number] }[] = [
  { id: 'a-dives', name: 'Sea legs', goal: 'Finish dives', key: 'dives', needs: [10, 50, 150] },
  { id: 'a-meters', name: 'Long way down', goal: 'Meters dived in total', key: 'meters', needs: [200, 5000, 50000] },
  { id: 'a-kill', name: 'Hunter', goal: 'Beat creatures', key: 'kill', needs: [25, 150, 500] },
  { id: 'a-boss', name: 'Giant slayer', goal: 'Beat different bosses', key: 'bosses', needs: [1, 3, 6] },
  { id: 'a-cave', name: 'Cave diver', goal: 'Reach treasure rooms', key: 'treasure', needs: [2, 12, 40] },
  { id: 'a-found', name: 'Collector', goal: 'Find different things', key: 'found', needs: [9, 27, 54] },
  { id: 'a-coins', name: 'Rich', goal: 'Earn coins in total', key: 'earned', needs: [500, 15000, 200000] },
  { id: 'a-draw', name: 'Reader of walls', goal: 'Find wall drawings', key: 'drawing', needs: [1, 6, 18] },
  { id: 'a-photo', name: 'Friend of the sea', goal: 'Photograph animals', key: 'photo', needs: [2, 12, 40] },
];

export const SKILLS = {
  lungs: { name: 'Big lungs', does: '+2% air' }, kick: { name: 'Strong kick', does: '+1% swim speed' }, luck: { name: 'Lucky find', does: 'Slightly better loot' },
  haggle: { name: 'Haggler', does: '+1% selling price' }, fight: { name: 'Fighter', does: '+2% damage' },
} as const;
export type Skill = keyof typeof SKILLS;
export const SKILL_MAX = 10;

/** What the wall drawings tell, one part for each cave. */
export const DRAWINGS = [
  'People stand on a shore. They hold hands with the waves.',
  'The reef is alive and full of color. A long shadow swims under it.',
  'A ship meets a tower that stands in the sea. Gold goes down, songs come up.',
  'Divers with stone lamps sink along a rope. Only half of them come back.',
  'A road of crystals. At its end the city kneels in front of an open mouth.',
  'The king closes the gate from the inside. "We fed it so that it would sleep. Do not wake it."',
];
