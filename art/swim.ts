// How the diver moves: turns speed and time into the angles of the skeleton in art/diver.ts.
import type { Pose } from './diver';

/** Standing on land: slow breathing, weight on both legs. */
export function standPose(t: number): Pose {
  const b = Math.sin(t * 1.5);
  return {
    turn: 0, face: 1, chest: 1 + b * 0.5, hips: 0, head: 1 - b * 0.8,
    nearArm: [-9 - b, 4 - b], farArm: [9 + b, 13 + b * 1.5],
    nearLeg: [-4, -6, 0], farLeg: [9, 3, 0],
    hand: 0, weapon: 0, hair: b * 1.2, bag: b * 2, breath: 1 + b * 0.008, blink: t % 4.3 < 0.12,
  };
}

/** In the water. `power` 0..1 is how hard the diver swims. */
export function swimPose(t: number, power: number, turn: number, face: number): Pose {
  const k = t * (2.4 + power * 7), a = 8 + power * 15, s = Math.sin(k), late = Math.sin(k - 0.9);
  const calm = 1 - power;
  return {
    turn, face, chest: 4 * calm, hips: 2, head: -14 - 26 * power,
    nearArm: [-8 + 20 * calm + 5 * Math.sin(t * 1.3), 4 + 34 * calm], farArm: [30 + 118 * power, 48 + 118 * power],
    nearLeg: [4 + a * s, -8 - a * 0.7 * (1 + late), -62 - a * late], farLeg: [6 - a * s, -8 - a * 0.7 * (1 - late), -62 + a * late],
    hand: 0, weapon: 0, hair: 6 * Math.sin(t * 1.6), bag: 5 * Math.sin(t * 1.4), breath: 1 + Math.sin(t * 1.7) * 0.012, blink: t % 4.3 < 0.12,
  };
}
