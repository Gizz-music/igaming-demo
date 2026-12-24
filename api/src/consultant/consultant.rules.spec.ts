import { readFileSync } from 'fs';
import { resolve } from 'path';
import { CONSULTANT_FALLBACK, CONSULTANT_TOPICS } from './consultant.constants';
import { replyTo } from './consultant.rules';

const CLIENT_STUB_PATH = resolve(
  __dirname,
  '../../../web/src/features/ask-consultant/model/stub-replies.ts',
);

function readClientStubReplies(): {
  fallback: string;
  topicReplies: string[];
} {
  const source = readFileSync(CLIENT_STUB_PATH, 'utf8');
  const fallback = /export const CONSULTANT_FALLBACK =\s+'([^']+)';/.exec(
    source,
  )?.[1];
  const topicReplies = [...source.matchAll(/reply:\s+'([^']+)',/g)].map(
    (match) => match[1],
  );

  if (!fallback || topicReplies.length === 0) {
    throw new Error(
      'Не удалось прочитать ответы консультанта из клиентского stub-replies.ts',
    );
  }

  return { fallback, topicReplies };
}

describe('consultant rules', () => {
  const clientReplies = readClientStubReplies();

  it('keeps fallback and topic replies identical to the client stub', () => {
    expect(CONSULTANT_FALLBACK).toBe(clientReplies.fallback);
    expect(CONSULTANT_TOPICS.map((topic) => topic.reply)).toEqual(
      clientReplies.topicReplies,
    );
  });

  it('answers each known topic from its keywords', () => {
    expect(replyTo('Это на реальные деньги?')).toBe(
      clientReplies.topicReplies[0],
    );
    expect(replyTo('Как войти?')).toBe(clientReplies.topicReplies[1]);
    expect(replyTo('Как пополнить кошелёк?')).toBe(
      clientReplies.topicReplies[2],
    );
    expect(replyTo('Какие лимиты ставок?')).toBe(clientReplies.topicReplies[3]);
    expect(replyTo('Как играть в блэкджек?')).toBe(
      clientReplies.topicReplies[4],
    );
    expect(replyTo('Как играть в слоты?')).toBe(clientReplies.topicReplies[5]);
    expect(replyTo('Как играть в рулетку?')).toBe(
      clientReplies.topicReplies[6],
    );
  });

  it('returns the fallback reply for an unknown question', () => {
    expect(replyTo('Какая сегодня погода?')).toBe(clientReplies.fallback);
  });

  it('normalizes ё before matching keywords', () => {
    expect(replyTo('Есть ли платёж картой?')).toBe(
      clientReplies.topicReplies[0],
    );
    expect(replyTo('Как играть в блекджек?')).toBe(
      clientReplies.topicReplies[4],
    );
  });

  it('matches keywords regardless of letter case', () => {
    expect(replyTo('КАК ВОЙТИ?')).toBe(clientReplies.topicReplies[1]);
  });

  it('returns the first matching topic when a question hits two topics', () => {
    expect(replyTo('деньги и вход')).toBe(clientReplies.topicReplies[0]);
  });

  it('returns the fallback reply for empty or whitespace-only input', () => {
    expect(replyTo('')).toBe(clientReplies.fallback);
    expect(replyTo('   ')).toBe(clientReplies.fallback);
  });
});
