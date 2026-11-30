// Ember Clash — tuning, roster and controls. One clear job: every number the
// rest of the game reads lives here, so a balance change is one edit.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const FLOOR_Y = 452;
export const GRAVITY = 0.9;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// Roster: three original fighters, each with a distinct silhouette, speed and
// damage profile so the match-up actually changes how a round plays.
export const CHARACTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fox',
    color: '#ff7a2f',
    dark: '#b34a10',
    accent: '#ffd23e',
    skin: '#ffb37a',
    speed: 3.6,
    jumpPower: 15.5,
    jab: { damage: 5, range: 62, startup: 4, active: 4, recovery: 8, hitstun: 11, push: 4 },
    kick: { damage: 8, range: 86, startup: 8, active: 5, recovery: 14, hitstun: 15, push: 7 },
    special: { name: 'Ember Dash', damage: 14, range: 150, startup: 10, active: 8, recovery: 20, hitstun: 20, push: 12 },
    blurb: 'Fast jabs, quick feet. Win the neutral, then never let go.',
    power: 2,
    reach: 3,
    speedStat: 5,
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'Stone Badger',
    color: '#9c8f7d',
    dark: '#5d5347',
    accent: '#e8dcc8',
    skin: '#cbb9a0',
    speed: 2.5,
    jumpPower: 13.5,
    jab: { damage: 7, range: 58, startup: 6, active: 4, recovery: 10, hitstun: 12, push: 6 },
    kick: { damage: 12, range: 80, startup: 11, active: 5, recovery: 18, hitstun: 18, push: 10 },
    special: { name: 'Boulder Rush', damage: 19, range: 170, startup: 13, active: 10, recovery: 24, hitstun: 24, push: 16 },
    blurb: 'Slow, heavy, unstoppable. One clean hit turns the round.',
    power: 5,
    reach: 3,
    speedStat: 2,
  },
  {
    id: 'vex',
    name: 'VEX',
    title: 'Storm Hare',
    color: '#39c2d7',
    dark: '#14707f',
    accent: '#b8f3ff',
    skin: '#a5e6ef',
    speed: 3.1,
    jumpPower: 16.5,
    jab: { damage: 6, range: 60, startup: 5, active: 4, recovery: 9, hitstun: 12, push: 5 },
    kick: { damage: 9, range: 96, startup: 9, active: 5, recovery: 15, hitstun: 16, push: 8 },
    special: { name: 'Storm Bolt', damage: 15, range: 200, startup: 12, active: 6, recovery: 22, hitstun: 20, push: 12, projectile: true },
    blurb: 'Longest legs in the arena. Poke from range, bolt to finish.',
    power: 3,
    reach: 5,
    speedStat: 4,
  },
];

// Two players, one keyboard. Player 1 on WASD + F/G/H, Player 2 on arrows + K/L/;.
export const PLAYER_KEYS = [
  {
    left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH', confirm: 'KeyF',
  },
  {
    left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
    punch: 'KeyK', kick: 'KeyL', special: 'Semicolon', confirm: 'KeyK',
  },
];

export const GLOBAL_KEYS = {
  start: 'Enter',
  mute: 'KeyM',
  pause: 'KeyP',
};
