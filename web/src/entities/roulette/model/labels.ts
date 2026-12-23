import type {
  RouletteBet,
  RouletteBetKind,
  RoulettePocketColor,
  RouletteSpinResult,
} from '../../../shared/api';

const kindLabels: Record<RouletteBetKind, string> = {
  straight: 'Число',
  red: 'Красное',
  black: 'Чёрное',
  even: 'Чётное',
  odd: 'Нечётное',
  low: '1–18',
  high: '19–36',
};

const colorLabels: Record<RoulettePocketColor, string> = {
  green: 'зеро',
  red: 'красное',
  black: 'чёрное',
};

const resultLabels: Record<RouletteSpinResult, string> = {
  win: 'Ставка сыграла',
  lose: 'Ставка не сыграла',
};

export function betKindLabel(kind: RouletteBetKind): string {
  return kindLabels[kind];
}

export function placedBetLabel(bet: RouletteBet): string {
  if (bet.kind === 'straight' && bet.number !== null) {
    return `Число ${bet.number}`;
  }
  return kindLabels[bet.kind];
}

export function pocketColorLabel(color: RoulettePocketColor): string {
  return colorLabels[color];
}

export function spinResultLabel(result: RouletteSpinResult): string {
  return resultLabels[result];
}
