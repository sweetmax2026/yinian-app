import { useEffect, useRef } from 'react';
import { AMBIENT_GLOW_EVENT } from '../core/audioEngine';

export function AmbientGlow() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let animation: Animation | undefined;
    const pulse = () => {
      animation?.cancel();
      animation = glow.current?.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.42 }, { opacity: 0 }],
        { duration: 1200, easing: 'ease-in-out' },
      );
    };
    window.addEventListener(AMBIENT_GLOW_EVENT, pulse);
    return () => {
      window.removeEventListener(AMBIENT_GLOW_EVENT, pulse);
      animation?.cancel();
    };
  }, []);

  return <div ref={glow} className="ambient-glow" aria-hidden="true" />;
}
