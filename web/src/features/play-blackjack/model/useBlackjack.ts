import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_BET, MAX_BET, MIN_BET } from '../../../entities/blackjack';
import {
  ApiError,
  doubleBlackjack,
  fetchBlackjackRound,
  hitBlackjack,
  splitBlackjack,
  standBlackjack,
  startBlackjackRound,
  type BlackjackRound,
} from '../../../shared/api';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return 'Не удалось выполнить запрос';
}

function nextKey(current: string | null): string {
  return current ?? crypto.randomUUID();
}

export function useBlackjack(
  userId: string | null,
  onBalanceChange: (balance: number) => void,
) {
  const [round, setRound] = useState<BlackjackRound | null>(null);
  const [bet, setBet] = useState(DEFAULT_BET);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startKey = useRef<string | null>(null);
  const hitKey = useRef<string | null>(null);
  const standKey = useRef<string | null>(null);
  const doubleKey = useRef<string | null>(null);
  const splitKey = useRef<string | null>(null);

  const applyRound = useCallback(
    (next: BlackjackRound) => {
      setRound(next);
      onBalanceChange(next.balance);
    },
    [onBalanceChange],
  );

  const clearKeys = useCallback(() => {
    startKey.current = null;
    hitKey.current = null;
    standKey.current = null;
    doubleKey.current = null;
    splitKey.current = null;
  }, []);

  useEffect(() => {
    clearKeys();

    if (!userId) {
      return;
    }

    let cancelled = false;
    fetchBlackjackRound(userId)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setRound(result.round);
        if (result.round) {
          onBalanceChange(result.round.balance);
        }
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
  }, [clearKeys, onBalanceChange, userId]);

  const start = useCallback(async () => {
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
    startKey.current = nextKey(startKey.current);
    try {
      applyRound(await startBlackjackRound(userId, bet, startKey.current));
      startKey.current = null;
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError && err.code === 'IDEMPOTENCY_CONFLICT') {
        const current = await fetchBlackjackRound(userId);
        if (current.round) {
          applyRound(current.round);
        }
        startKey.current = null;
      }
    } finally {
      setBusy(false);
    }
  }, [applyRound, bet, userId]);

  const runAction = useCallback(
    async (
      keyRef: { current: string | null },
      action: (id: string, key: string) => Promise<BlackjackRound>,
    ) => {
      if (!userId) {
        setError('Сначала войдите в демо');
        return;
      }

      setBusy(true);
      setError(null);
      keyRef.current = nextKey(keyRef.current);
      try {
        applyRound(await action(userId, keyRef.current));
        keyRef.current = null;
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setBusy(false);
      }
    },
    [applyRound, userId],
  );

  return {
    round: userId && loadedUserId === userId ? round : null,
    bet,
    pending: busy || (userId !== null && loadedUserId !== userId),
    error: loadedUserId === userId ? error : null,
    minBet: MIN_BET,
    maxBet: MAX_BET,
    setBet,
    start,
    hit: () => runAction(hitKey, hitBlackjack),
    stand: () => runAction(standKey, standBlackjack),
    double: () => runAction(doubleKey, doubleBlackjack),
    split: () => runAction(splitKey, splitBlackjack),
  };
}
