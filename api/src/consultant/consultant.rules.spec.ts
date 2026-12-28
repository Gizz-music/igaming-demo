import { CONSULTANT_FALLBACK, CONSULTANT_TOPICS } from './consultant.constants';
import { replyTo } from './consultant.rules';

describe('consultant rules', () => {
  it('answers each known topic from its keywords', () => {
    expect(replyTo('Это на реальные деньги?')).toBe(CONSULTANT_TOPICS[0].reply);
    expect(replyTo('Как войти?')).toBe(CONSULTANT_TOPICS[1].reply);
    expect(replyTo('Как пополнить кошелёк?')).toBe(CONSULTANT_TOPICS[2].reply);
    expect(replyTo('Какие лимиты ставок?')).toBe(CONSULTANT_TOPICS[3].reply);
    expect(replyTo('Как играть в блэкджек?')).toBe(CONSULTANT_TOPICS[4].reply);
    expect(replyTo('Как играть в слоты?')).toBe(CONSULTANT_TOPICS[5].reply);
    expect(replyTo('Как играть в рулетку?')).toBe(CONSULTANT_TOPICS[6].reply);
  });

  it('returns the fallback reply for an unknown question', () => {
    expect(replyTo('Какая сегодня погода?')).toBe(CONSULTANT_FALLBACK);
  });

  it('normalizes ё before matching keywords', () => {
    expect(replyTo('Есть ли платёж картой?')).toBe(CONSULTANT_TOPICS[0].reply);
    expect(replyTo('Как играть в блекджек?')).toBe(CONSULTANT_TOPICS[4].reply);
  });

  it('matches keywords regardless of letter case', () => {
    expect(replyTo('КАК ВОЙТИ?')).toBe(CONSULTANT_TOPICS[1].reply);
  });

  it('returns the first matching topic when a question hits two topics', () => {
    expect(replyTo('деньги и вход')).toBe(CONSULTANT_TOPICS[0].reply);
  });

  it('returns the fallback reply for empty or whitespace-only input', () => {
    expect(replyTo('')).toBe(CONSULTANT_FALLBACK);
    expect(replyTo('   ')).toBe(CONSULTANT_FALLBACK);
  });
});
