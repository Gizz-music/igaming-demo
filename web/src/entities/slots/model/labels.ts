import type { SlotSymbol, SlotsSpinResult } from '../../../shared/api';

const symbolLabels: Record<SlotSymbol, string> = {
  cherry: 'Вишня',
  lemon: 'Лимон',
  bell: 'Колокол',
  bar: 'BAR',
  seven: '7',
};

const resultLabels: Record<SlotsSpinResult, string> = {
  three_kind: 'Три одинаковых',
  pair: 'Два одинаковых. Ставка возвращена',
  lose: 'Нет совпадений',
};

export function symbolLabel(symbol: SlotSymbol): string {
  return symbolLabels[symbol];
}

export function spinResultLabel(result: SlotsSpinResult): string {
  return resultLabels[result];
}
