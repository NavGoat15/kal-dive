// The other divers on the depth list. They are part of the story, not real players. Deepest first; the deepest sea floor is at 4000 m.
export const RIVALS: [name: string, meters: number][] = [
  ['Mother Ash', 3950], ['Halvard Rook', 3600], ['The Quiet One', 3200], ['Sable Orr', 2750], ['Nox', 2300], ['Ivo Strand', 1900],
  ['Marrow', 1500], ['Greta Holm', 1150], ['Tomas Vey', 850], ['Blind Pike', 620], ['Runa Skar', 480], ['Cutter', 390],
  ['Anselm Dray', 310], ['Vera Kosta', 245], ['Hollow Jack', 198], ['Mika Thorn', 163], ['Odile Crane', 134], ['Brack', 109],
  ['Sten Kolder', 88], ['Dr. Imre Sand', 71], ['Yara Flint', 57], ['Two-Knife Lou', 45], ['Pell Harrow', 36], ['Edda Wren', 28],
  ['Rusty Bo', 21], ['Klaas Moor', 16], ['Little Finch', 12], ['Old Oddvar', 8], ['Jory Pale', 5], ['Grey Will', 2],
];

export interface Place { name: string; meters: number; you: boolean }
/** Everybody from the deepest to the shallowest. On a tie the player is ahead. */
export function depthList(name: string, meters: number): Place[] {
  return [{ name: name || 'You', meters, you: true }, ...RIVALS.map(([n, m]) => ({ name: n, meters: m, you: false }))].sort((a, b) => b.meters - a.meters);
}
