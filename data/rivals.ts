// The other divers on the depth list. They are part of the story, not real players. Deepest first; the sea floor is at 2000 m.
export const RIVALS: [name: string, meters: number][] = [
  ['Mother Ash', 1940], ['Halvard Rook', 1815], ['The Quiet One', 1660], ['Sable Orr', 1475], ['Nox', 1290], ['Ivo Strand', 1105],
  ['Marrow', 930], ['Greta Holm', 780], ['Tomas Vey', 655], ['Blind Pike', 540], ['Runa Skar', 448], ['Cutter', 366],
  ['Anselm Dray', 298], ['Vera Kosta', 242], ['Hollow Jack', 198], ['Mika Thorn', 163], ['Odile Crane', 134], ['Brack', 109],
  ['Sten Kolder', 88], ['Dr. Imre Sand', 71], ['Yara Flint', 57], ['Two-Knife Lou', 45], ['Pell Harrow', 36], ['Edda Wren', 28],
  ['Rusty Bo', 21], ['Klaas Moor', 16], ['Little Finch', 12], ['Old Oddvar', 8], ['Jory Pale', 5], ['Grey Will', 2],
];

export interface Place { name: string; meters: number; you: boolean }
/** Everybody from the deepest to the shallowest. On a tie the player is ahead. */
export function depthList(name: string, meters: number): Place[] {
  return [{ name: name || 'You', meters, you: true }, ...RIVALS.map(([n, m]) => ({ name: n, meters: m, you: false }))].sort((a, b) => b.meters - a.meters);
}
