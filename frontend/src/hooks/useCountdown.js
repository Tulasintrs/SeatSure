import { useEffect, useRef, useState } from 'react';

export function useCountdown(expiresAtIso, serverTimeIso, onExpire) {
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const computeRemaining = () => {
    if (!expiresAtIso) return 0;
    const expiresMs = new Date(expiresAtIso).getTime();
    const serverOffset = serverTimeIso
      ? new Date(serverTimeIso).getTime() - Date.now()
      : 0;
    const nowAdjusted = Date.now() + serverOffset;
    return Math.max(0, Math.ceil((expiresMs - nowAdjusted) / 1000));
  };

  const [secondsLeft, setSecondsLeft] = useState(computeRemaining);
  const expiredCalledRef = useRef(false);

  useEffect(() => {
    expiredCalledRef.current = false;
    setSecondsLeft(computeRemaining());

    if (!expiresAtIso) return undefined;

    const interval = setInterval(() => {
      const next = computeRemaining();
      setSecondsLeft(next);
      if (next <= 0 && !expiredCalledRef.current) {
        expiredCalledRef.current = true;
        clearInterval(interval);
        if (onExpireRef.current) {
          onExpireRef.current();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAtIso, serverTimeIso]);

  return secondsLeft;
}
