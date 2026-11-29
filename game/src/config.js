// Ember Clash: Rooftop Rumble. Shared constants, fighter definitions and move data.
// One source of truth for tuning: every number the fighters use lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 600;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const GRAVITY = 0.9;
export const JUMP_VELOCITY = -15.5;
export const WALK_SPEED = 4.6;
export const BODY_HALF = 32;
export const BODY_HEIGHT = 182;
export const CROUCH_HEIGHT = 118;

// Frames are counted at 60 per second. startup: frames before the hit lands,
// active: frames the strike can connect, recovery: frames before the fighter
// can act again. range is in pixels from the fighter's front edge.
export const MOVES = {
  jab: {
    startup: 5, active: 3, recovery: 9, range: 78, damage: 4,
    hitstun: 12, blockstun: 7, push: 3, hitstop: 4, meterGain: 8, lunge: 0, launch: 0,
  },
  heavy: {
    startup: 10, active: 4, recovery: 18, range: 92, damage: 8,
    hitstun: 17, blockstun: 10, push: 6, hitstop: 6, meterGain: 10, lunge: 6, launch: 0,
  },
  kick: {
    startup: 13, active: 5, recovery: 22, range: 122, damage: 11,
    hitstun: 20, blockstun: 12, push: 9, hitstop: 7, meterGain: 12, lunge: 8, launch: 0,
  },
  special: {
    startup: 15, active: 6, recovery: 26, range: 150, damage: 15,
    hitstun: 26, blockstun: 15, push: 12, hitstop: 9, meterGain: 0, lunge: 15, launch: 9,
  },
};

// Per-fighter tweaks on top of MOVES. Raka is the quicker puncher, Tirta the
// longer kicker. Both share the same four moves so the match-up is readable.
export const FIGHTERS = {
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Ember Fist',
    skin: '#e8b48c',
    hair: '#2b1a12',
    primary: '#e8491d',
    secondary: '#ffb347',
    dark: '#7a1f0a',
    sash: '#ffd23f',
    tweaks: {
      jab: { startup: 4 },
      heavy: { damage: 9 },
      special: { range: 140 },
    },
    blurb: 'A rooftop courier who fights like a spark: fast hands, short fuse.',
  },
  tirta: {
    id: 'tirta',
    name: 'TIRTA',
    title: 'Tide Blade',
    skin: '#d9a06f',
    hair: '#12233a',
    primary: '#1d7fa8',
    secondary: '#7fe3d0',
    dark: '#0a3a52',
    sash: '#c9f2ff',
    tweaks: {
      kick: { range: 136, damage: 12 },
      special: { startup: 12 },
      jab: { range: 84 },
    },
    blurb: 'A harbour diver who fights like a wave: long reach, patient timing.',
  },
};

export function moveData(fighterId, moveName) {
  const base = MOVES[moveName];
  const tweak = (FIGHTERS[fighterId].tweaks[moveName] || {});
  return { ...base, ...tweak };
}

export function moveTotal(fighterId, moveName) {
  const m = moveData(fighterId, moveName);
  return m.startup + m.active + m.recovery;
}
