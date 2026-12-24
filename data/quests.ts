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
export const QUEST_COINS = [5, 20, 70, 260, 1000, 2100, 5000, 8000, 12000, 16000, 26000, 40000, 45000, 75000, 120000];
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
    ['imre', 'Five hundred meters', 'The singing is louder. It is not a whale. Light the lamp at five hundred.', 'Light the 500 m lamp', 'checkpoint:500', 1],
    ['odd', 'Arms like ship ropes', 'It guards the last gate. My father called it the Colossus and never dived again.', 'Beat the Colossal Squid', 'boss:4', 1],
  ],
  [
    ['vera', 'The last suit', 'Red steel from the skin of something that fell to the bottom. I will not ask what you do with it. Come back and tell me anyway.', 'Own the Leviathan Exosuit', 'gear:suit', 6],
    ['nox', 'The lost city', 'I can see its towers from here. I do not have your suit, so go for both of us.', 'Enter the Lost City Ruins', 'cave:5', 1],
    ['imre', 'What the walls say', 'Read the walls. I must know why they went down here, and what they were singing to.', 'Find 2 wall drawings in the Lost City', 'drawing:5', 2],
    ['nox', 'The throne room', 'Two switches, one door. Behind it is everything they tried to hide.', 'Reach the treasure room of the Lost City', 'treasure:5', 1],
    ['odd', 'The thing they fed', 'The city did not sink. It was pulled. End it, diver. Then come home. I will put the lamp on.', 'Beat the Leviathan', 'boss:5', 1],
  ],
  // ---------- The Frozen Sea ----------
  [
    ['vera', 'Past the edge of the map', 'With the Leviathan dead, the way north is open. No ship has gone there for a hundred years. I found a captain who hates being alive. Pack warm.', 'Dive in the Frozen Sea', 'ocean:1', 1],
    ['imre', 'It was not alone', 'The walls in the city showed four mouths, not one. You closed the first. The second one is under this ice.', 'Beat 5 creatures of the Broken Ice', 'killzone:6', 5],
    ['odd', 'White as bone', 'There is an eel under the ice that has never seen the sun. It is not blind. I checked.', 'Beat the Pale Eel', 'boss:6', 1],
  ],
  [
    ['vera', 'Armor for the cold', 'My smith in the north works with ice and steel. The Icebreaker is his best work. Below two hundred meters you will need it.', 'Own the Icebreaker Armor', 'gear:suit', 7],
    ['nox', 'Someone was here first', 'A submarine lies in the Glacier Halls. The hull is open from the inside. I would like to know why.', 'Reach the captain\'s room of the K-41', 'sub:1', 1],
    ['imre', 'The horn', 'The people of the ice believed one animal keeps the halls. They gave it a horn in every picture. They did not make that up.', 'Beat the Ice Lancer', 'boss:7', 1],
  ],
  [
    ['imre', 'Where sound stops', 'My instruments hear nothing below seven hundred meters. Nothing at all. Water is never silent. Light a lamp there.', 'Light the 1,100 m lamp', 'checkpoint:1100:1', 1],
    ['nox', 'Their last picture', 'The ice people cut one last picture before they left. Go to the White Silence and find it.', 'Find a wall drawing in the Frozen Tomb', 'drawing:8', 1],
    ['odd', 'The White Whale', 'My grandfather hunted it. His father too. It took both. I am too old, so I will ask you. Please.', 'Beat the White Whale', 'boss:8', 1],
  ],
  // ---------- The Burning Deep ----------
  [
    ['imre', 'The third mouth', 'When the whale died, a mountain under the sea woke up. That is the third mouth, and it breathes fire. We sail tonight.', 'Dive in the Burning Deep', 'ocean:2', 1],
    ['vera', 'Black rain', 'Ash falls on the deck like snow. The sailors want to go home. Show them that things in this water can die.', 'Beat 6 creatures of the Ash Waters', 'killzone:9', 6],
    ['nox', 'Eight arms, no mercy', 'She waits in the ash and does not move for days. She already has two of my friends. They were good divers.', 'Beat the Ash Widow', 'boss:9', 1],
  ],
  [
    ['vera', 'The Magma Shell', 'Steel melts down there. So this suit is not steel. The man who made it does not have hands any more. Wear it well.', 'Own the Magma Shell', 'gear:suit', 8],
    ['odd', 'The forge road', 'The old people had a forge in the boiling fields. They made chains there. Big ones. Go and see what the chains were for.', 'Reach the treasure room of the Old Forge', 'treasure:10', 1],
    ['nox', 'It learned to walk', 'The fire in the forge never went out. Something put it on like a shell, and now it walks.', 'Beat the Living Forge', 'boss:10', 1],
  ],
  [
    ['imre', 'Into the Caldera', 'The rope ends where the water glows. Light our lamp there, at eighteen hundred meters.', 'Light the 1,800 m lamp', 'checkpoint:1800:2', 1],
    ['odd', 'The chain is broken', 'You found the end of the chain. It was not cut. It was bitten through. Be ready for whatever did that.', 'Beat 8 creatures of the Caldera', 'killzone:11', 8],
    ['imre', 'The Caldera Worm', 'It is as old as the mountain, maybe older. If it dies, the fire sleeps. Then only one mouth is left.', 'Beat the Caldera Worm', 'boss:11', 1],
  ],
  // ---------- The Black Ocean ----------
  [
    ['odd', 'The last water', 'I have been to the edge of the Black Ocean once. I turned around. I have never been ashamed of that. You do not have to go either.', 'Dive in the Black Ocean', 'ocean:3', 1],
    ['nox', 'So many ships', 'Every ship that was ever lost is here. They stand upright on the bottom, like stones in a graveyard. Somebody put them there.', 'Beat 8 creatures of the Graveyard Water', 'killzone:12', 8],
    ['vera', 'The Undertaker', 'The one who puts the ships in their rows has ten arms and a lot of time. It has a place ready for our boat. I disagree.', 'Beat the Undertaker', 'boss:12', 1],
  ],
  [
    ['vera', 'Armor of the Drowned', 'I did not buy this one. It was on my table this morning, wet. It fits you. I am scared, and I am never scared.', 'Own the Armor of the Drowned', 'gear:suit', 9],
    ['imre', 'The last signal', 'The submarine on the Silent Plain is still sending. The same four words, for sixty years. Go in and turn it off.', 'Reach the captain\'s room of the Last Signal', 'sub:3', 1],
    ['odd', 'It cannot see you', 'The shark on the plain has no eyes. It hears your heart. Mine is loud too, up here, waiting.', 'Beat the Blind Shark', 'boss:13', 1],
  ],
  [
    ['nox', 'The steps', 'There are steps going down, each one as high as a house. I am holding the rope. I will not let go. Light the lamp at twenty-eight hundred.', 'Light the 2,800 m lamp', 'checkpoint:2800:3', 1],
    ['imre', 'What the king did', 'He closed the gate from the inside, do you remember? He did not die behind it. Read the last wall.', 'Find a wall drawing in the King\'s Halls', 'drawing:14', 1],
    ['odd', 'The Drowned King', 'Four mouths, and one king who fed them. He is the last thing down there that should not be awake. Finish it. Then come home.', 'Beat the Drowned King', 'boss:14', 1],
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
    ['vera', 'Torn paper', 'Smugglers tore their maps into four pieces, so nobody could cheat. Find four pieces, and you have a map. Find the X, and we both smile.', 'Dig up a treasure from a map', 'dug', 1],
  ],
  [
    ['imre', 'The gray whale', 'It passes the Drop-Off every winter. Alone. I would like to have a picture of it.', 'Photograph a whale', 'photo:whale', 1],
    ['vera', 'Gold is gold', 'Three bars. I pay the normal price. I am not a monster.', 'Bring home 3 gold bars', 'loot:goldbar', 3],
    ['nox', 'To the bottom of the hole', 'I dropped a very good lamp in the Blue Hole. Keep it. Just tell me what is down there.', 'Reach the treasure room of the Blue Hole', 'treasure:3', 1],
    ['odd', 'Red squid', 'They hunt in packs and flash red. Hit them when they rest.', 'Beat 8 Humboldt Squid', 'kill:humboldt', 8],
    ['nox', 'The K-19', 'A submarine lies on the Drop-Off. Two locked doors, and the captain took his last box behind the second one.', 'Reach the captain\'s room of the K-19', 'sub:0', 1],
  ],
  [
    ['imre', 'Light in a jar', 'Three glowing shells for my laboratory, please. Whole ones.', 'Bring home 3 glowing shells', 'loot:glowshell', 3],
    ['nox', 'The crystal pictures', 'The pictures in the crystal cave move when your light moves. Go and see.', 'Find a wall drawing in the Crystal Cavern', 'drawing:4', 1],
    ['vera', 'A stone from the sky', 'A buyer wants a meteorite. Two, if you can.', 'Bring home 2 meteorite chunks', 'loot:meteorite', 2],
    ['odd', 'Goblins', 'Their jaws come out of their face. I still dream about it.', 'Beat 6 Goblin Sharks', 'kill:goblin', 6],
    ['odd', 'The Hunter', 'If the water goes quiet, stop. Get beside a rock and do not move. You cannot kill it. Nobody can. Just let it swim past.', 'Escape the Hunter', 'escaped', 1],
  ],
  [
    ['vera', 'Fire glass', 'Volcanic crystals. Four. My best customer cries when she sees them.', 'Bring home 4 volcanic crystals', 'loot:volcanic', 4],
    ['imre', 'False light', 'Some lights down there look like loot and are not. Remove a few.', 'Beat 6 Anglerfish', 'kill:angler', 6],
    ['nox', 'Every room', 'The city is bigger than one visit. Go three times. Bring me a story each time.', 'Enter the Lost City 3 times', 'cave:5', 3],
    ['odd', 'What stalks the trench', 'It has no name. We just call it the stalker, and we call it quietly.', 'Beat 6 Trench Stalkers', 'kill:stalker', 6],
  ],
  [
    ['vera', 'Long teeth', 'They sell narwhal tusk as unicorn horn in the south. I do not correct them. Four, please.', 'Bring home 4 narwhal tusks', 'loot:icetusk', 4],
    ['imre', 'Under the ice', 'The Ice Caves are full of air that is ten thousand years old. Go in as far as you can.', 'Reach the treasure room of the Ice Caves', 'treasure:6', 1],
  ],
  [
    ['odd', 'Wolves', 'Wolf eels bite and do not let go. I have a boot at home that still has one on it.', 'Beat 6 Wolf Eels', 'kill:wolfeel', 6],
    ['nox', 'The cold road', 'The Blue Vault has a picture I could not read. My light died. Yours will not.', 'Find a wall drawing in the Blue Vault', 'drawing:7', 1],
  ],
  [
    ['vera', 'Roses that do not die', 'Frozen sea roses. A widow in the city buys all of them. She never says why. Four.', 'Bring home 4 frozen sea roses', 'loot:frozenrose', 4],
    ['imre', 'The Frozen Tomb', 'They buried their last chief in the ice, with everything he owned. Look, and tell me what he owned.', 'Reach the treasure room of the Frozen Tomb', 'treasure:8', 1],
  ],
  [
    ['odd', 'Hot shells', 'Cinder crabs walk over glowing stone. That is not normal. Make fewer of them.', 'Beat 6 Cinder Crabs', 'kill:cindercrab', 6],
    ['nox', 'The burnt village', 'People lived in the Ash Caves. They left in a hurry, and they left good things.', 'Reach the treasure room of the Ash Caves', 'treasure:9', 1],
  ],
  [
    ['nox', 'Code', 'The submarine in the boiling fields has a machine that writes in code. I know somebody who reads it.', 'Reach the captain\'s room of the U-977', 'sub:2', 1],
    ['vera', 'Yellow stones', 'Sulfur crystals. They smell like the end of the world, and they sell very well.', 'Bring home 5 sulfur crystals', 'loot:sulfur', 5],
  ],
  [
    ['imre', 'The heart of the mountain', 'I want to know what is in the last room of the Magma Tubes. Carefully. It moves.', 'Reach the treasure room of the Magma Tubes', 'treasure:11', 1],
    ['odd', 'Sharks on fire', 'I thought I had seen every shark. Then you told me about these. Hit them for me.', 'Beat 7 Magma Sharks', 'kill:magmashark', 7],
  ],
  [
    ['vera', 'Coins for the dead', 'The dead get a coin for the crossing. They do not need it any more. We do. Five.', 'Bring home 5 dead man\'s coins', 'loot:deadcoin', 5],
    ['nox', 'Below the ships', 'There are tunnels under the graveyard. Something keeps them clean.', 'Reach the treasure room of the Crypts', 'treasure:12', 1],
  ],
  [
    ['odd', 'Lights that lie', 'A light down there is never a good thing. Put some of them out.', 'Beat 8 False Lights', 'kill:falselight', 8],
    ['imre', 'A room without echo', 'Say something in the Hollow and it does not come back. I want to know what is written there.', 'Find a wall drawing in the Hollow', 'drawing:13', 1],
  ],
  [
    ['nox', 'The king\'s gold', 'He took all of it with him. Kings always do. Let us disappoint him.', 'Reach the treasure room of the King\'s Halls', 'treasure:14', 1],
    ['odd', 'His guards', 'They still stand at the doors, after all this time. That is loyal, and it is awful. Let them rest.', 'Beat 8 Throne Guards', 'kill:throneguard', 8],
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
  { id: 'a-ocean', name: 'Conqueror', goal: 'Conquer oceans', key: 'oceans', needs: [1, 2, 4] },
  { id: 'a-dug', name: 'X marks the spot', goal: 'Dig up treasures from maps', key: 'dug', needs: [1, 5, 15] },
  { id: 'a-hunter', name: 'Not today', goal: 'Escape the Hunter', key: 'escaped', needs: [1, 5, 20] },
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
  'People walk over the ice and carry fire. Under the ice, an eye is open.',
  'Hunters kneel in front of an animal with one long horn. It lets them live.',
  'A white whale swallows the moon. After that, nobody in the picture has a mouth.',
  'A mountain opens under the sea. The people throw gold into it, and then each other.',
  'Smiths make a chain as thick as a ship. One end goes down into the fire.',
  'The worm holds the end of the chain in its teeth. It is smiling.',
  'Ships stand in rows. A figure with a crown walks between them and counts.',
  'Four mouths and one hand that feeds them. The hand has your ring on it.',
  '"I closed the gate so that nobody could take them from me. I was never their prisoner. I am their king."',
];
/** Shown when the ruler of an ocean falls. */
export const CONQUERED = [
  ['The singing has stopped.', 'The city was fed for a thousand years, so that something under it would sleep. You did what its king could not.', 'But the walls show four mouths. This was only the first.'],
  ['The ice breaks, and the sun reaches water it has never touched.', 'Old Oddvar holds his grandfather\'s harpoon and says nothing for a long time. Then he says thank you.', 'Far in the south, a mountain under the sea wakes up.'],
  ['The fire sleeps.', 'Ash still falls, but slower. Vera has already sold the first cup of it.', 'One mouth is left. Nobody on the boat wants to say its name.'],
  ['The king is dead, and the four mouths are closed.', 'Oddvar has put the lamp on. Vera poured four glasses and says yours is free. It is the only free thing they ever gave away.', 'Every ocean is quiet now. They are still deep, and they are all yours.'],
];
