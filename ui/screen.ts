// The game is only played sideways. Upright, #turn in public/index.html covers it, and the game keeps the size it had.
import { useSyncExternalStore } from 'react';

const upright = matchMedia('(orientation: portrait)');

interface Screen { upright: boolean; width: number; height: number; inset: { top: number; right: number; bottom: number; left: number } }
function read(before?: Screen): Screen {
  if (upright.matches && before) return { ...before, upright: true };
  const css = getComputedStyle(document.documentElement), px = (k: string) => parseFloat(css.getPropertyValue(k)) || 0;
  const w = document.body.clientWidth, h = document.body.clientHeight;
  return { upright: upright.matches, width: Math.max(w, h), height: Math.min(w, h), inset: { top: px('--top'), right: px('--right'), bottom: px('--bottom'), left: px('--left') } };
}
let now = read();
const users = new Set<() => void>(); // everything on screen must hear about a turn, not only the first one that looks
const look = () => { const next = read(now); if (JSON.stringify(next) !== JSON.stringify(now)) { now = next; for (const changed of users) changed(); } };
new ResizeObserver(look).observe(document.body);
upright.addEventListener('change', () => { look(); scrollTo(0, 0); });
addEventListener('focusout', () => scrollTo(0, 0)); // iPhones can leave the page shifted after the keyboard, and then presses land beside the buttons
addEventListener('resize', look);
// The page must never zoom: iPhones can get stuck that way, with no way back. Two fingers are normal here (swim and attack), a pinch is not.
for (const pinch of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(pinch, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
// If it zooms anyway, writing the page's size rule again puts it back.
const rule = document.querySelector<HTMLMetaElement>('meta[name=viewport]')!, normal = rule.content;
const unzoom = () => {
  if ((visualViewport?.scale ?? 1) < 1.01) return;
  rule.content = normal.replace('initial-scale=1,', 'initial-scale=1.0001,');
  requestAnimationFrame(() => { rule.content = normal; scrollTo(0, 0); });
};
visualViewport?.addEventListener('resize', unzoom);
addEventListener('pageshow', unzoom);
const watch = (changed: () => void) => { users.add(changed); return () => { users.delete(changed); }; };
export const useScreen = () => useSyncExternalStore(watch, () => now);

export const RAIL = 74; // the menu at the right side
/** Room for a page beside the menu, without its side margins. */
export const usePageWidth = () => { const { width, inset } = useScreen(); return width - RAIL - inset.left - inset.right - 32; };
