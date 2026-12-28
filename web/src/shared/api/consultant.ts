import { apiRequest } from './http';

export type ConsultantAskResponse = {
  reply: string;
};

export async function askConsultant(
  question: string,
): Promise<ConsultantAskResponse> {
  const payload = await apiRequest<ConsultantAskResponse>('/consultant/ask', {
    method: 'POST',
    body: { question },
  });

  if (typeof payload?.reply !== 'string' || !payload.reply.trim()) {
    throw new Error('Не удалось получить ответ консультанта');
  }

  return payload;
}
