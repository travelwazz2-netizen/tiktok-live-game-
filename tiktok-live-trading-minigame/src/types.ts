export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '1d';

export interface Gift {
  name: string;
  cost: number;
  impact: number;
  type: 'long' | 'short';
  icon: string;
}

export const TIMEFRAME_MS: Record<Timeframe, number> = {
  '1m': 60 * 1000,
  '5m': 5 * 60 * 1000,
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '1d': 24 * 60 * 60 * 1000,
};

export interface SideConfig {
  name: string;
  logo: string;
  color: string;
}

export const LONG_GIFTS: Gift[] = [
  { name: 'Rosa', cost: 1, impact: 1, type: 'long', icon: '🌹' },
  { name: 'Hand Heart', cost: 100, impact: 100, type: 'long', icon: '🫶' },
  { name: 'You’re Amazing', cost: 500, impact: 500, type: 'long', icon: '🧸' },
  { name: 'Money Gun', cost: 500, impact: 500, type: 'long', icon: '🔫' },
  { name: 'Galaxy', cost: 1000, impact: 1000, type: 'long', icon: '🌌' },
  { name: 'Sports Car', cost: 2999, impact: 3000, type: 'long', icon: '🏎️' },
];

export const SHORT_GIFTS: Gift[] = [
  { name: 'GG', cost: 1, impact: -1, type: 'short', icon: '🎮' },
  { name: 'Super GG', cost: 20, impact: -20, type: 'short', icon: '🕹️' },
  { name: 'Flame heart', cost: 100, impact: -100, type: 'short', icon: '❤️‍🔥' },
  { name: 'Gold Boxing Gloves', cost: 500, impact: -500, type: 'short', icon: '🥊' },
  { name: 'Black Swan', cost: 1000, impact: -1000, type: 'short', icon: '🦢' },
  { name: 'Diamond Tree', cost: 3000, impact: -3000, type: 'short', icon: '💎' },
];
