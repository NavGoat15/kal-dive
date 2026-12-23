// Small speed meter. The second number is the longest wait between two frames in the last half second (17 is perfect).
import { useEffect, useRef } from 'react';

export function Fps() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0, last = 0, since = 0, frames = 0, slowest = 0;
    const loop = (now: number) => {
      id = requestAnimationFrame(loop);
      if (last) { frames++; slowest = Math.max(slowest, now - last); } else since = now;
      last = now;
      if (now - since < 500) return;
      // Written straight to the page: the meter itself must not slow the game
      if (box.current) box.current.textContent = `${Math.round((frames * 1000) / (now - since))} FPS · ${Math.round(slowest)} ms`;
      since = now;
      frames = slowest = 0;
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);
  return <div ref={box} style={{ position: 'absolute', left: 8, bottom: 'calc(env(safe-area-inset-bottom) + 84px)', zIndex: 50, pointerEvents: 'none', background: '#0B3A53CC', color: '#FFFFFF', font: '700 12px system-ui, sans-serif', padding: '3px 8px', borderRadius: 8 }} />;
}
