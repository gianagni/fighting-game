// Keyboard and mouse input for Ember Clash. Tracks held keys and fresh presses
// (edges) so a single tap is never read twice, and maps the two players to
// their own halves of one keyboard.

const GAME_KEYS = [
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH', 'KeyR',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Comma', 'Period', 'Slash', 'Enter', 'Space',
  'KeyC', 'KeyM', 'KeyP', 'Escape', 'KeyH',
];

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.canvas = canvas;
    this.onKeyDown = (event) => {
      if (GAME_KEYS.includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    this.onMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.clicked = true;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  // Call once per frame after the game has read the input.
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }

  isHeld(code) {
    return this.held.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Player 1: WASD to move, F/G/H to strike, R for the special.
  p1Intent() {
    return {
      move: (this.isHeld('KeyA') ? -1 : 0) + (this.isHeld('KeyD') ? 1 : 0),
      jump: this.wasPressed('KeyW'),
      crouch: this.isHeld('KeyS'),
      attack: this.wasPressed('KeyF') ? 'jab'
        : this.wasPressed('KeyG') ? 'heavy'
        : this.wasPressed('KeyH') ? 'kick'
        : this.wasPressed('KeyR') ? 'special' : null,
    };
  }

  // Player 2: arrows to move, comma/period/slash to strike, Enter for special.
  p2Intent() {
    return {
      move: (this.isHeld('ArrowLeft') ? -1 : 0) + (this.isHeld('ArrowRight') ? 1 : 0),
      jump: this.wasPressed('ArrowUp'),
      crouch: this.isHeld('ArrowDown'),
      attack: this.wasPressed('Comma') ? 'jab'
        : this.wasPressed('Period') ? 'heavy'
        : this.wasPressed('Slash') ? 'kick'
        : this.wasPressed('Enter') ? 'special' : null,
    };
  }

  // True when the click landed inside the given canvas rectangle.
  clickedIn(x, y, w, h) {
    return this.clicked
      && this.mouseX >= x && this.mouseX <= x + w
      && this.mouseY >= y && this.mouseY <= y + h;
  }
}
