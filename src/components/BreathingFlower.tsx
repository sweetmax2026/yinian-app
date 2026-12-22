import { useLayoutEffect, useRef } from 'react';
import { BREATH_CYCLE_MS, INHALE_MS } from '../core/breathing';

export function BreathingFlower({ startedAt, speed = 1 }: { startedAt?: number; speed?: number }) {
  const rotator = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (startedAt === undefined || !rotator.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = rotator.current.animate([
      { transform: 'scale(.56) rotate(0deg)', opacity: .72, easing: 'ease-in-out' },
      { transform: 'scale(1.12) rotate(55deg)', opacity: 1, offset: INHALE_MS / BREATH_CYCLE_MS, easing: 'ease-in-out' },
      { transform: 'scale(.56) rotate(120deg)', opacity: .72 },
    ], { duration: BREATH_CYCLE_MS / speed, iterations: Infinity });
    const syncAnimation = () => {
      if (document.visibilityState === 'visible') animation.currentTime = Math.max(0, performance.now() - startedAt);
    };
    syncAnimation();
    document.addEventListener('visibilitychange', syncAnimation);
    return () => {
      document.removeEventListener('visibilitychange', syncAnimation);
      animation.cancel();
    };
  }, [startedAt, speed]);

  return (
    <span className="breathing-flower" data-idle={startedAt === undefined} aria-hidden="true">
      <span className="flower-rotator" ref={rotator}>
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className="petal" style={{ transform: `rotate(${index * 60}deg) translateY(-30%)` }} />
        ))}
      </span>
    </span>
  );
}
