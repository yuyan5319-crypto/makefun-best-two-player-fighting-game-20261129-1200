// input.js — keyboard state for both players plus mouse clicks for menus.
// P1: A/D move, W jump, S crouch/block-down, F jab, G heavy, H special, V sweep.
// P2: arrows move/jump/crouch, , jab, . heavy, / special, M sweep.
// Holding away from the opponent blocks; holding down blocks low attacks.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH', sweep: 'KeyV',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash', sweep: 'KeyM',
};

export class Input {
  constructor() {
    this.down = new Set(); // currently held codes
    this.pressed = new Set(); // codes pressed since the last frame was consumed
    this.mouse = { x: 0, y: 0, clicked: false };
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this._onKeyUp = (e) => this.down.delete(e.code);
    this._onMouseMove = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (960 / r.width);
      this.mouse.y = (e.clientY - r.top) * (540 / r.height);
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.clicked = true;
    };
    this._onBlur = () => { this.down.clear(); this.pressed.clear(); };
  }

  attach(canvas) {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  /** Direction + buttons for one player, resolved against who they face. */
  readPlayer(keys, facing) {
    const toward = facing > 0 ? keys.right : keys.left;
    const away = facing > 0 ? keys.left : keys.right;
    return {
      left: this.down.has(keys.left),
      right: this.down.has(keys.right),
      up: this.pressed.has(keys.up),
      down: this.down.has(keys.down),
      toward: this.down.has(toward),
      away: this.down.has(away),
      jab: this.pressed.has(keys.jab),
      heavy: this.pressed.has(keys.heavy),
      special: this.pressed.has(keys.special),
      sweep: this.pressed.has(keys.sweep),
    };
  }

  /** True once when Enter or Space is pressed (menus, rematch). */
  confirmPressed() {
    return this.pressed.has('Enter') || this.pressed.has('Space');
  }

  /** True once when the mouse was clicked since the last frame. */
  clickConsumed() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c;
  }

  /** Call at the end of each frame: edge-triggered presses are spent. */
  endFrame() {
    this.pressed.clear();
  }
}
