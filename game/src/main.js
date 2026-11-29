// Ember Clash: Rooftop Rumble. Game orchestration: screens, rounds, timer,
// hitstop, screen shake, particles and floating numbers. The fighters and
// the hit rules live in fighter.js and combat.js; this file only runs the
// match around them.

import {
  FLOOR_Y, MAX_HP, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W, moveData,
} from './config.js';
import { FIGHTERS } from './config.js';
import { Fighter } from './fighter.js';
import { CpuBrain, makeRng, resolveAttack } from './combat.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import {
  drawBanner, drawFighter, drawHowTo, drawHud, drawNumbers,
  drawParticles, drawStage, drawTitle,
} from './render.js';
import { stageShot } from './shots.js';

const P1_START_X = 430;
const P2_START_X = 850;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.cpu = new CpuBrain();
    this.rng = Math.random;
    this.p1 = new Fighter('raka', FIGHTERS.raka, P1_START_X, 1);
    this.p2 = new Fighter('tirta', FIGHTERS.tirta, P2_START_X, -1);
    this.state = 'title';
    this.cpuMode = false;
    this.frame = 0;
    this.round = 1;
    this.timerFrames = ROUND_TIME * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.banner = null;
    this.bannerAt = 0;
    this.particles = [];
    this.numbers = [];
    this.frozen = false;
    this.lastTime = 0;
    this.accumulator = 0;
  }

  showBanner(text, sub, frames) {
    this.banner = { text, sub: sub || '', total: frames };
    this.bannerAt = 0;
  }

  startMatch(cpuMode) {
    this.cpuMode = cpuMode;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(P1_START_X, 1);
    this.p2.reset(P2_START_X, -1);
    this.timerFrames = ROUND_TIME * 60;
    this.particles = [];
    this.numbers = [];
    this.hitstop = 0;
    this.shake = 0;
    this.state = 'intro';
    this.frame = 0;
    this.showBanner(`ROUND ${this.round}`, 'First to 2 round wins', 110);
    this.sounds.play('round');
  }

  endRound(winner, reason) {
    this.state = 'roundEnd';
    this.frame = 0;
    if (winner) {
      winner.roundsWon += 1;
      winner.state = 'win';
      winner.frame = 0;
      const loser = winner === this.p1 ? this.p2 : this.p1;
      if (loser.state !== 'ko') loser.state = 'idle';
    }
    this.showBanner(reason === 'time' ? 'TIME UP' : 'K.O.!', winner ? `${winner.def.name} takes the round` : 'A draw, no point', 150);
    this.sounds.play('bell');
  }

  endMatch(winner) {
    this.state = 'matchEnd';
    this.frame = 0;
    this.showBanner(`${winner.def.name} WINS`, 'Press Enter or click REMATCH to fight again', 100000);
    this.sounds.play('round');
  }

  // ---- combat callbacks from fighter.js ----

  onHitLanded(move, attacker, defender) {
    this.hitstop = Math.max(this.hitstop, move.hitstop);
    this.shake = Math.max(this.shake, move.damage >= 11 ? 9 : 5);
    const box = attacker.attackBox();
    const hx = box ? (box[0] + box[2]) / 2 : defender.x;
    const hy = box ? (box[1] + box[3]) / 2 : defender.y - 120;
    this.spawnSpark(hx, hy, attacker.defId === 'raka' ? '#ffb347' : '#7fe3d0');
    this.numbers.push({
      x: defender.x, y: defender.y - 200, text: `-${move.damage}`,
      color: '#ffd23f', life: 45, maxLife: 45,
    });
    this.sounds.play(move.damage >= 11 ? 'heavy' : move.damage >= 8 ? 'heavy' : 'jab');
    if (defender.hp <= 0) {
      defender.knockOut(this);
      this.sounds.play('ko');
      this.shake = 14;
      this.hitstop = 12;
    }
  }

  onHitBlocked(move, attacker, defender) {
    this.hitstop = Math.max(this.hitstop, 3);
    const box = attacker.attackBox();
    const hx = box ? (box[0] + box[2]) / 2 : defender.x;
    const hy = box ? (box[1] + box[3]) / 2 : defender.y - 120;
    this.spawnSpark(hx, hy, '#9fd8ff');
    this.numbers.push({
      x: defender.x, y: defender.y - 200, text: 'BLOCK',
      color: '#9fd8ff', life: 35, maxLife: 35,
    });
    this.sounds.play('block');
  }

  onKnockOut(fighter) {
    this.spawnBurst(fighter.x, fighter.y - 100, '#ff8c4a');
  }

  spawnSpark(x, y, color) {
    this.particles.push({
      kind: 'spark', x, y, angle: this.rng() * Math.PI * 2,
      size: 34, color, life: 14, maxLife: 14,
    });
    this.particles.push({
      kind: 'ring', x, y, angle: 0, size: 30, color,
      life: 12, maxLife: 12,
    });
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        kind: 'dust', x: x + (this.rng() - 0.5) * 40,
        y: y + (this.rng() - 0.5) * 30, angle: 0,
        size: 5 + this.rng() * 5, color: '#d8c8b8', life: 20, maxLife: 20,
      });
    }
  }

  spawnBurst(x, y, color, size) {
    this.particles.push({
      kind: 'burst', x, y, angle: 0, size: size || 120, color,
      life: 22, maxLife: 22,
    });
  }

  updateParticles() {
    for (const p of this.particles) p.life -= 1;
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const n of this.numbers) {
      n.life -= 1;
      n.y -= 0.8;
    }
    this.numbers = this.numbers.filter((n) => n.life > 0);
  }

  // ---- per-frame update ----

  update() {
    this.frame += 1;
    // Any real key press is a gesture that may start audio.
    if (this.input.pressed.size > 0 || this.input.clicked) this.sounds.unlock();
    if (this.banner) {
      this.bannerAt += 1;
      if (this.bannerAt >= this.banner.total) this.banner = null;
    }
    if (this.shake > 0) this.shake -= 0.5;
    this.updateParticles();
    for (const f of [this.p1, this.p2]) {
      if (f.shownHp === undefined) f.shownHp = f.hp;
      f.shownHp += (f.hp - f.shownHp) * 0.08;
      if (Math.abs(f.hp - f.shownHp) < 0.2) f.shownHp = f.hp;
    }

    if (this.state === 'title' || this.state === 'howto') {
      this.updateTitle();
      return;
    }
    if (this.state === 'matchEnd') {
      this.updateMatchEnd();
      return;
    }
    if (this.state === 'intro') {
      if (this.frame >= 110) {
        this.state = 'fight';
        this.frame = 0;
        this.showBanner('FIGHT!', '', 45);
        this.sounds.play('bell');
      }
      return;
    }
    if (this.state === 'roundEnd') {
      if (this.frame >= 170) {
        const winner = this.p1.roundsWon >= ROUNDS_TO_WIN ? this.p1
          : this.p2.roundsWon >= ROUNDS_TO_WIN ? this.p2 : null;
        if (winner) this.endMatch(winner);
        else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }
    if (this.state !== 'fight') return;

    // Hitstop freezes both fighters for a few frames after a clean hit.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }

    const p1Intent = this.input.p1Intent();
    const p2Intent = this.cpuMode
      ? this.cpu.decide(this.p2, this.p1, this.frame)
      : this.input.p2Intent();
    this.p1.lastIntent = p1Intent;
    this.p2.lastIntent = p2Intent;
    this.p1.faceOpponent(this.p2);
    this.p2.faceOpponent(this.p1);
    this.p1.update(p1Intent, this.p2, this.sounds);
    this.p2.update(p2Intent, this.p1, this.sounds);
    this.p1.separateFrom(this.p2);
    resolveAttack(this.p1, this.p2, this);
    resolveAttack(this.p2, this.p1, this);

    if (this.timerFrames > 0) this.timerFrames -= 1;
    if (this.p1.hp <= 0 && this.p1.state === 'ko' && this.state === 'fight') {
      this.endRound(this.p2, 'ko');
    } else if (this.p2.hp <= 0 && this.p2.state === 'ko' && this.state === 'fight') {
      this.endRound(this.p1, 'ko');
    } else if (this.timerFrames <= 0) {
      if (this.p1.hp === this.p2.hp) this.endRound(null, 'time');
      else this.endRound(this.p1.hp > this.p2.hp ? this.p1 : this.p2, 'time');
    }
    this.sounds.musicTick(this.state === 'fight');
  }

  updateTitle() {
    // Audio only starts after a real gesture, never on page load.
    if (this.input.pressed.size > 0 || this.input.clicked) this.sounds.unlock();
    if (this.input.wasPressed('Enter')) {
      this.startMatch(false);
      return;
    }
    if (this.input.wasPressed('KeyC')) {
      this.startMatch(true);
      return;
    }
    if (this.input.wasPressed('KeyH')) {
      this.state = 'howto';
      return;
    }
    if (this.input.wasPressed('KeyM')) this.sounds.toggleMute();
    if (this.titleButtons) {
      for (const b of this.titleButtons) {
        if (this.input.clickedIn(b.x, b.y, b.w, 44)) {
          if (b.action === '2p') this.startMatch(false);
          else if (b.action === 'cpu') this.startMatch(true);
          else if (b.action === 'howto') this.state = 'howto';
          return;
        }
      }
    }
    // Idle spar on the title screen: the two fighters sway in place.
    this.p1.frame += 1;
    this.p2.frame += 1;
  }

  updateMatchEnd() {
    if (this.input.wasPressed('Enter')) {
      this.startMatch(this.cpuMode);
      return;
    }
    if (this.input.wasPressed('Escape')) {
      this.state = 'title';
      this.p1.reset(P1_START_X, 1);
      this.p2.reset(P2_START_X, -1);
      return;
    }
    const bw = 300;
    const bx = VIEW_W / 2 - bw / 2;
    const by = 470;
    if (this.input.clickedIn(bx, by, bw, 48)) this.startMatch(this.cpuMode);
  }

  // ---- render ----

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((this.rng() - 0.5) * this.shake, (this.rng() - 0.5) * this.shake);
    }
    drawStage(ctx, this.frame);
    if (this.state === 'title') {
      drawTitle(ctx, this, this.input.mouseX, this.input.mouseY);
    } else if (this.state === 'howto') {
      drawHowTo(ctx);
    } else {
      drawFighter(ctx, this.p1, this.frame);
      drawFighter(ctx, this.p2, this.frame);
      drawParticles(ctx, this.particles);
      drawNumbers(ctx, this.numbers);
      drawHud(ctx, this);
      if (this.banner) {
        drawBanner(ctx, this.banner.text, this.banner.sub, this.bannerAt / this.banner.total);
      }
      if (this.state === 'matchEnd') {
        ctx.fillStyle = 'rgba(10, 6, 16, 0.45)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        if (this.banner) {
          drawBanner(ctx, this.banner.text, this.banner.sub, 1);
        }
        ctx.textAlign = 'center';
        ctx.font = '800 22px sans-serif';
        ctx.fillStyle = '#ffffff';
        const bw = 300;
        const bx = VIEW_W / 2 - bw / 2;
        ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
        ctx.fillRect(bx, 470, bw, 48);
        ctx.strokeStyle = '#ffd23f';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, 470, bw, 48);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('REMATCH  -  Enter', VIEW_W / 2, 500);
        ctx.font = '400 15px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillText('Esc returns to the title screen', VIEW_W / 2, 540);
      }
    }
    ctx.restore();
  }

  loop(time) {
    if (this.frozen) return;
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(100, time - this.lastTime);
    this.lastTime = time;
    this.accumulator += dt;
    // Fixed 60fps steps so a fight plays the same on any display.
    let steps = 0;
    while (this.accumulator >= 1000 / 60 && steps < 4) {
      this.update();
      this.accumulator -= 1000 / 60;
      steps += 1;
    }
    if (steps === 4) this.accumulator = 0;
    this.render();
    this.input.endFrame();
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) {
      // Staged screenshot mode: set up one frozen frame and render it once.
      this.rng = makeRng(20261129);
      stageShot(this, shot);
      this.frozen = true;
      this.render();
      document.title = `Ember Clash - ${shot}`;
      return;
    }
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game;
game.start();
