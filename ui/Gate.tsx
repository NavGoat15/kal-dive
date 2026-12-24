// The tutorial is not advice: while a lesson is open outside of a dive, only the glowing thing can be pressed.
import { useEffect } from 'react';

const PRESSES = ['pointerdown', 'mousedown', 'touchstart', 'click'] as const;
/** Every other press is swallowed, and the text of the lesson (#coach) shakes. */
export function Gate() {
  useEffect(() => {
    const check = (e: Event) => {
      const at = e.target as Element, coach = document.getElementById('coach');
      if (coach?.contains(at) || [...document.querySelectorAll('.glow')].some((g) => g.parentElement!.contains(at))) return;
      e.stopImmediatePropagation();
      if (e.type === 'click') coach?.animate([0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320);
    };
    for (const k of PRESSES) addEventListener(k, check, true);
    return () => { for (const k of PRESSES) removeEventListener(k, check, true); };
  }, []);
  return null;
}
