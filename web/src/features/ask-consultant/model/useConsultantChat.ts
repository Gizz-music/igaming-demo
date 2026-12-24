import { useState } from 'react';
import { CONSULTANT_GREETING, replyTo } from './stub-replies';

export type ConsultantMessage = {
  id: string;
  role: 'assistant' | 'user';
  text: string;
};

const MAX_QUESTION_LENGTH = 280;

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

  function send(rawQuestion: string) {
    const question = rawQuestion.trim().slice(0, MAX_QUESTION_LENGTH);

    if (!question) {
      return;
    }

    setMessages((current) => [
      ...current,
      createMessage('user', question),
      createMessage('assistant', replyTo(question)),
    ]);
  }

  return { messages, send, maxQuestionLength: MAX_QUESTION_LENGTH };
}
