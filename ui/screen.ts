// The game is always wide. While the phone is held upright the whole page is turned by the style in public/index.html;
// sizes and touches must then be read through this file, never from the window.
import { useSyncExternalStore } from 'react';

const upright = matchMedia('(orientation: portrait)');

interface Screen { upright: boolean; width: number; height: number; inset: { top: number; right: number; bottom: number; left: number } }
function read(): Screen {
  const css = getComputedStyle(document.documentElement), px = (k: string) => parseFloat(css.getPropertyValue(k)) || 0;
  return { upright: upright.matches, width: document.body.clientWidth, height: document.body.clientHeight, inset: { top: px('--top'), right: px('--right'), bottom: px('--bottom'), left: px('--left') } };
}
let now = read();
const users = new Set<() => void>(); // everything on screen must hear about a turn, not only the first one that looks
const look = () => { const next = read(); if (JSON.stringify(next) !== JSON.stringify(now)) { now = next; for (const changed of users) changed(); } };
new ResizeObserver(look).observe(document.body);
upright.addEventListener('change', look);
addEventListener('resize', look);
const watch = (changed: () => void) => { users.add(changed); return () => { users.delete(changed); }; };
export const useScreen = () => useSyncExternalStore(watch, () => now);

/** Where a finger is, counted in the game's own directions. */
export const fingerAt = (e: { clientX: number; clientY: number }) => (upright.matches ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });

export const RAIL = 74; // the menu at the right side
/** Room for a page beside the menu, without its side margins. */
export const usePageWidth = () => { const { width, inset } = useScreen(); return width - RAIL - inset.left - inset.right - 32; };

// Browsers do not scroll a turned page along with the finger, so while the phone is upright the lists are scrolled here.
type Axis = 'scrollTop' | 'scrollLeft';
let from: { x: number; y: number; target: Element } | null = null;
let list: { el: Element; axis: Axis; at: number; time: number; speed: number } | null = null;
let gliding = 0;
/** The nearest list around `el` that can move along this axis. */
function listAround(el: Element | null, axis: Axis): Element | null {
  for (; el; el = el.parentElement) {
    const css = getComputedStyle(el);
    if (axis === 'scrollTop' ? el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(css.overflowY) : el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(css.overflowX)) return el;
  }
  return null;
}
addEventListener('touchstart', (e) => {
  cancelAnimationFrame(gliding);
  list = null;
  from = upright.matches && e.touches.length === 1 ? { ...fingerAt(e.touches[0]), target: e.target as Element } : null;
}, { passive: true });
addEventListener('touchmove', (e) => {
  if (!from) return;
  const p = fingerAt(e.touches[0]), dx = p.x - from.x, dy = p.y - from.y;
  if (!list) {
    if (Math.hypot(dx, dy) < 8) return; // still a tap
    const axis: Axis = Math.abs(dx) > Math.abs(dy) ? 'scrollLeft' : 'scrollTop', el = listAround(from.target, axis);
    if (!el) { from = null; return; }
    list = { el, axis, at: axis === 'scrollTop' ? p.y : p.x, time: e.timeStamp, speed: 0 };
  }
  e.preventDefault();
  const at = list.axis === 'scrollTop' ? p.y : p.x, move = list.at - at, ms = Math.max(1, e.timeStamp - list.time);
  list.el[list.axis] += move;
  Object.assign(list, { at, time: e.timeStamp, speed: list.speed * 0.4 + (move / ms) * 0.6 });
}, { passive: false });
addEventListener('touchend', (e) => {
  const l = list;
  from = list = null;
  if (!l || e.timeStamp - l.time > 60) return; // the finger had stopped before it lifted
  let last = performance.now(), place = l.el[l.axis];
  const glide = (t: number) => {
    const ms = Math.min(50, Math.max(0, t - last));
    last = t;
    l.el[l.axis] = place += l.speed * ms;
    l.speed *= Math.exp(-ms / 325);
    if (Math.abs(l.speed) > 0.02 && l.el.isConnected) gliding = requestAnimationFrame(glide);
  };
  gliding = requestAnimationFrame(glide);
}, { passive: true });
