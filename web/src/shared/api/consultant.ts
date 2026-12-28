import { apiRequest } from './http';

export type ConsultantAskResponse = {
  reply: string;
};

export function askConsultant(
  question: string,
): Promise<ConsultantAskResponse> {
  return apiRequest<ConsultantAskResponse>('/consultant/ask', {
    method: 'POST',
    body: { question },
  });
}
