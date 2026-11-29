// Staged scenes for screenshots. Each ?shot= value sets the match to one
// frozen, deterministic frame so the screenshots show the game at its best:
// a title screen, a mid-fight hit, a special, and a knockout.

import { MAX_HP } from './config.js';

export function stageShot(game, name) {
  const p1 = game.p1;
  const p2 = game.p2;
  game.state = 'fight';
  game.frame = 60;
  game.banner = null;
  game.particles = [];
  game.numbers = [];

  if (name === 'title') {
    game.state = 'title';
    game.frame = 40;
    p1.reset(430, 1);
    p2.reset(850, -1);
    return;
  }

  if (name === 'fight') {
    // Raka lands a heavy on Tirta: arm extended, spark at the contact
    // point, damage number rising, Tirta reeling with a white flash.
    p1.reset(560, 1);
    p2.reset(700, -1);
    p1.hp = 100;
    p1.shownHp = 100;
    p2.hp = 62;
    p2.shownHp = 78;
    p1.meter = 64;
    p2.meter = 38;
    p1.state = 'attack';
    p1.move = 'heavy';
    p1.frame = 11;
    p2.state = 'hit';
    p2.frame = 3;
    p2.stunFrames = 17;
    // No white flash in the still: the hit pose, the spark and the damage
    // number already say "hit", and the flash would hide Tirta's colours.
    p2.flash = 0;
    p2.vx = 4;
    game.timerFrames = 42 * 60;
    game.spawnSpark(672, 452, '#ffb347');
    game.numbers.push({
      x: 700, y: 380, text: '-9', color: '#ffd23f', life: 40, maxLife: 45,
    });
    return;
  }

  if (name === 'special') {
    // Tirta unleashes the Tide Surge while Raka holds a block: a blue
    // burst, a block spark, both meters telling the story.
    p1.reset(620, 1);
    p2.reset(470, -1);
    p1.hp = 74;
    p1.shownHp = 74;
    p2.hp = 88;
    p2.shownHp = 88;
    p1.meter = 22;
    p2.meter = 50;
    p1.state = 'block';
    p1.frame = 0;
    p2.state = 'attack';
    p2.move = 'special';
    p2.frame = 17;
    game.timerFrames = 35 * 60;
    game.spawnBurst(560, 470, '#7fe3d0', 85);
    game.spawnSpark(600, 470, '#9fd8ff');
    game.numbers.push({
      x: 620, y: 380, text: 'BLOCK', color: '#9fd8ff', life: 30, maxLife: 35,
    });
    return;
  }

  if (name === 'ko') {
    // The round is over: Tirta is down, Raka stands in a win pose, the
    // K.O. banner fills the screen.
    p1.reset(600, 1);
    p2.reset(760, -1);
    p1.hp = 58;
    p1.shownHp = 58;
    p2.hp = 0;
    p2.shownHp = 0;
    p1.meter = 80;
    p2.meter = 12;
    p1.roundsWon = 1;
    p1.state = 'win';
    p1.frame = 20;
    p2.state = 'ko';
    p2.frame = 30;
    game.timerFrames = 12 * 60;
    game.showBanner('K.O.!', 'RAKA takes the round', 100000);
    game.bannerAt = 20000;
    game.spawnBurst(760, 530, '#ff8c4a', 90);
    for (let i = 0; i < 4; i++) {
      game.particles.push({
        kind: 'dust', x: 700 + i * 36, y: 590, angle: 0,
        size: 7, color: '#d8c8b8', life: 18, maxLife: 20,
      });
    }
    return;
  }

  // Unknown shot name: fall back to a plain mid-fight frame.
  p1.reset(560, 1);
  p2.reset(720, -1);
  p1.hp = MAX_HP;
  p2.hp = MAX_HP;
  game.timerFrames = 55 * 60;
}
