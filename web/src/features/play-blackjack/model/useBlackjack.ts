import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_BET, MAX_BET, MIN_BET } from '../../../entities/blackjack';
import {
  ApiError,
  fetchBlackjackRound,
  hitBlackjack,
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

export function useBlackjack(
  userId: string | null,
  onBalanceChange: (balance: number) => void,
) {
  const [round, setRound] = useState<BlackjackRound | null>(null);
  const [bet, setBet] = useState(DEFAULT_BET);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyRound = useCallback(
    (next: BlackjackRound) => {
      setRound(next);
      onBalanceChange(next.balance);
    },
    [onBalanceChange],
  );

  useEffect(() => {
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
  }, [onBalanceChange, userId]);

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
    try {
      applyRound(await startBlackjackRound(userId, bet, crypto.randomUUID()));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [applyRound, bet, userId]);

  const hit = useCallback(async () => {
    if (!userId) {
      setError('Сначала войдите в демо');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      applyRound(await hitBlackjack(userId));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [applyRound, userId]);

  const stand = useCallback(async () => {
    if (!userId) {
      setError('Сначала войдите в демо');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      applyRound(await standBlackjack(userId));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [applyRound, userId]);

  return {
    round: userId ? round : null,
    bet,
    pending: busy || (userId !== null && loadedUserId !== userId),
    error,
    minBet: MIN_BET,
    maxBet: MAX_BET,
    setBet,
    start,
    hit,
    stand,
  };
}
