// The tutorial is not advice: while a lesson is open outside of a dive, only the glowing thing can be pressed.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, T } from './kit';
import { useScreen } from './screen';

const PRESSES = ['pointerdown', 'mousedown', 'touchstart', 'click'] as const;
/** Every other press is swallowed, and the text of the lesson (#coach) shakes. */
export function Gate() {
  useEffect(() => {
    const check = (e: Event) => {
      const at = e.target as Element, coach = document.getElementById('coach');
      if (coach?.contains(at) || at.closest?.('.free') || [...document.querySelectorAll('.glow')].some((g) => g.parentElement!.contains(at))) return;
      e.stopImmediatePropagation();
      if (e.type === 'click') coach?.animate([0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320);
    };
    for (const k of PRESSES) addEventListener(k, check, true);
    return () => { for (const k of PRESSES) removeEventListener(k, check, true); };
  }, []);
  return null;
}

/** No website may turn an iPhone or hide its clock, but the phone does both itself when its rotation lock is off. Gone as soon as the phone lies sideways. */
export function TurnPhone() {
  const { upright } = useScreen();
  const [closed, setClosed] = useState(false);
  if (!upright || closed || !matchMedia('(pointer: coarse)').matches) return null;
  return (
    <div className="free" style={{ position: 'absolute', inset: 0, zIndex: 45, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#04080BE6' }}>
      <Card style={{ width: 470, maxWidth: '94%', gap: 9 }}>
        <T bold caps size={22} style={{ textAlign: 'center' }}>Turn your phone sideways</T>
        <T size={16}>Then the game fills the whole screen, and the clock and wifi are gone.</T>
        <T bold size={16} color="#E9C48C">If it does not turn:</T>
        <View style={{ gap: 3 }}>
          <T size={16}>1. Swipe down from the top right corner of your iPhone.</T>
          <T size={16}>2. Tap the lock with the round arrow, so it is off.</T>
          <T size={16}>3. Come back here and hold the phone sideways.</T>
        </View>
        <Button title="Play like this for now" onPress={() => setClosed(true)} />
      </Card>
    </div>
  );
}
