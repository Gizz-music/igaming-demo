import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_BET,
  MAX_BET,
  MAX_POCKET,
  MIN_BET,
  MIN_POCKET,
} from '../../../entities/roulette';
import {
  ApiError,
  fetchRouletteSpin,
  spinRoulette,
  type RouletteBet,
  type RouletteBetKind,
  type RouletteSpin,
} from '../../../shared/api';

const DEFAULT_PLACED: RouletteBet = { kind: 'red', number: null };

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return 'Не удалось выполнить запрос';
}

export function useRoulette(
  userId: string | null,
  onBalanceChange: (balance: number) => void,
) {
  const [spin, setSpin] = useState<RouletteSpin | null>(null);
  const [bet, setBet] = useState(DEFAULT_BET);
  const [placed, setPlaced] = useState<RouletteBet>(DEFAULT_PLACED);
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
    fetchRouletteSpin(userId)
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

    if (
      placed.kind === 'straight' &&
      (placed.number === null ||
        !Number.isInteger(placed.number) ||
        placed.number < MIN_POCKET ||
        placed.number > MAX_POCKET)
    ) {
      setError('Выберите число от 0 до 36');
      return;
    }

    setBusy(true);
    setError(null);
    spinKey.current = spinKey.current ?? crypto.randomUUID();
    try {
      const next = await spinRoulette(userId, bet, placed, spinKey.current);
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
  }, [bet, onBalanceChange, placed, userId]);

  const changeBet = useCallback((nextBet: number) => {
    spinKey.current = null;
    setBet(nextBet);
  }, []);

  const changeKind = useCallback((kind: RouletteBetKind) => {
    spinKey.current = null;
    setPlaced((current) => {
      if (kind === 'straight') {
        return { kind, number: current.number ?? 0 };
      }
      return { kind, number: null };
    });
  }, []);

  const changeNumber = useCallback((number: number) => {
    spinKey.current = null;
    setPlaced({ kind: 'straight', number });
  }, []);

  return {
    spin: userId && loadedUserId === userId ? spin : null,
    bet,
    placed,
    pending: busy || (userId !== null && loadedUserId !== userId),
    error: loadedUserId === userId ? error : null,
    minBet: MIN_BET,
    maxBet: MAX_BET,
    setBet: changeBet,
    setKind: changeKind,
    setNumber: changeNumber,
    play,
  };
}
