import { useRef, useState } from 'react';
import { ApiError, askConsultant } from '../../../shared/api';
import { CONSULTANT_GREETING } from './stub-replies';

export type ConsultantMessage = {
  id: string;
  role: 'assistant' | 'user';
  text: string;
};

const MAX_QUESTION_LENGTH = 280;

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return 'Не удалось выполнить запрос';
}

function createMessage(
  role: ConsultantMessage['role'],
  text: string,
): ConsultantMessage {
  return {
    id: crypto.randomUUID(),
    role,
    text,
  };
}

export function useConsultantChat() {
  const [messages, setMessages] = useState<ConsultantMessage[]>(() => [
    createMessage('assistant', CONSULTANT_GREETING),
  ]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);

  async function send(rawQuestion: string) {
    const question = rawQuestion.trim().slice(0, MAX_QUESTION_LENGTH);

    if (!question || pendingRef.current) {
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setError(null);
    setMessages((current) => [...current, createMessage('user', question)]);

    try {
      const { reply } = await askConsultant(question);
      setMessages((current) => [
        ...current,
        createMessage('assistant', reply),
      ]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return {
    messages,
    send,
    pending,
    error,
    maxQuestionLength: MAX_QUESTION_LENGTH,
  };
}
