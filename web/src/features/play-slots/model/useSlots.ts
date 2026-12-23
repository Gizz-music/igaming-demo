import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_BET, MAX_BET, MIN_BET } from '../../../entities/slots';
import {
  ApiError,
  fetchSlotsSpin,
  spinSlots,
  type SlotsSpin,
} from '../../../shared/api';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return 'Не удалось выполнить запрос';
}

export function useSlots(
  userId: string | null,
  onBalanceChange: (balance: number) => void,
) {
  const [spin, setSpin] = useState<SlotsSpin | null>(null);
  const [bet, setBet] = useState(DEFAULT_BET);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spinKey = useRef<string | null>(null);

  useEffect(() => {
    spinKey.current = null;

    if (!userId) {
      return;
    }

    let cancelled = false;
    fetchSlotsSpin(userId)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setSpin(result.spin);
        onBalanceChange(result.balance);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(errorMessage(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedUserId(userId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [onBalanceChange, userId]);

  const play = useCallback(async () => {
    if (!userId) {
      setError('Сначала войдите в демо');
      return;
    }

    if (!Number.isInteger(bet) || bet < MIN_BET || bet > MAX_BET) {
      setError(`Ставка должна быть от ${MIN_BET} до ${MAX_BET}`);
      return;
    }

    setBusy(true);
    setError(null);
    spinKey.current = spinKey.current ?? crypto.randomUUID();
    try {
      const next = await spinSlots(userId, bet, spinKey.current);
      spinKey.current = null;
      setSpin(next);
      onBalanceChange(next.balance);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError) {
        spinKey.current = null;
      }
    } finally {
      setBusy(false);
    }
  }, [bet, onBalanceChange, userId]);

  const changeBet = useCallback((nextBet: number) => {
    spinKey.current = null;
    setBet(nextBet);
  }, []);

  return {
    spin: userId && loadedUserId === userId ? spin : null,
    bet,
    pending: busy || (userId !== null && loadedUserId !== userId),
    error: loadedUserId === userId ? error : null,
    minBet: MIN_BET,
    maxBet: MAX_BET,
    setBet: changeBet,
    play,
  };
}
