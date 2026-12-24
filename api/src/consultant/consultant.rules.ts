import { CONSULTANT_FALLBACK, CONSULTANT_TOPICS } from './consultant.constants';

function normalize(text: string): string {
  return text.toLowerCase().replaceAll('ё', 'е').trim();
}

export function replyTo(question: string): string {
  const normalized = normalize(question);

  if (!normalized) {
    return CONSULTANT_FALLBACK;
  }

  const topic = CONSULTANT_TOPICS.find((item) =>
    item.keywords.some((keyword) => normalized.includes(normalize(keyword))),
  );

  return topic?.reply ?? CONSULTANT_FALLBACK;
}
