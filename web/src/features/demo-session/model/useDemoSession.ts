import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  createDemoAccount,
  fetchDemoAccount,
  fetchWalletHistory,
  topupWallet,
  type DemoAccount,
  type WalletHistoryItem,
} from '../../../shared/api';
import {
  clearStoredUserId,
  readStoredUserId,
  writeStoredUserId,
} from '../../../entities/session';

const TOPUP_AMOUNT = 500;

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return 'Не удалось выполнить запрос';
}

export function useDemoSession() {
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [history, setHistory] = useState<WalletHistoryItem[]>([]);
  const [pending, setPending] = useState(() => Boolean(readStoredUserId()));
  const [error, setError] = useState<string | null>(null);

  const applyAccount = useCallback((next: DemoAccount) => {
    writeStoredUserId(next.userId);
    setAccount(next);
  }, []);

  const loadHistory = useCallback(async (userId: string) => {
    const result = await fetchWalletHistory(userId);
    setHistory(result.entries);
  }, []);

  useEffect(() => {
    const userId = readStoredUserId();
    if (!userId) {
      return;
    }

    fetchDemoAccount(userId)
      .then(async (next) => {
        applyAccount(next);
        await loadHistory(next.userId);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
          clearStoredUserId();
          return;
        }
        setError(errorMessage(err));
      })
      .finally(() => {
        setPending(false);
      });
  }, [applyAccount, loadHistory]);

  const login = useCallback(async () => {
    setPending(true);
    setError(null);
    try {
      const next = await createDemoAccount();
      applyAccount(next);
      await loadHistory(next.userId);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }, [applyAccount, loadHistory]);

  const logout = useCallback(() => {
    clearStoredUserId();
    setAccount(null);
    setHistory([]);
    setError(null);
  }, []);

  const applyBalance = useCallback((balance: number) => {
    setAccount((current) => (current ? { ...current, balance } : current));
  }, []);

  const refresh = useCallback(async () => {
    if (!account) {
      return;
    }

    try {
      const next = await fetchDemoAccount(account.userId);
      applyAccount(next);
      await loadHistory(next.userId);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [account, applyAccount, loadHistory]);

  const topup = useCallback(async () => {
    if (!account) {
      setError('Сначала войдите в демо');
      return;
    }

    setPending(true);
    setError(null);
    try {
      const result = await topupWallet(
        account.userId,
        TOPUP_AMOUNT,
        crypto.randomUUID(),
      );
      setAccount({ ...account, balance: result.balance });
      await loadHistory(account.userId);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }, [account, loadHistory]);

  return {
    account,
    history,
    pending,
    error,
    topupAmount: TOPUP_AMOUNT,
    login,
    logout,
    topup,
    applyBalance,
    refresh,
  };
}
