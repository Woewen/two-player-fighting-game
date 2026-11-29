// input.js — keyboard and mouse state, per-player intents.

const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'],
  down: ['KeyS'], block: ['KeyS'],
  punch: ['KeyF'], kick: ['KeyG'], special: ['KeyH'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'],
  down: ['ArrowDown'], block: ['ArrowDown'],
  punch: ['KeyK'], kick: ['KeyL'], special: ['Semicolon'],
};

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set(); // keys pressed since last frame (edge-triggered)
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); this.pressed.clear(); });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  // Build one player's intent for this frame. Attacks are edge-triggered.
  intent(player, map) {
    const has = (codes) => codes.some((c) => this.down.has(c));
    const hit = (codes) => codes.some((c) => this.pressed.has(c));
    return {
      left: has(map.left), right: has(map.right),
      jump: hit(map.jump), down: has(map.down), block: has(map.block),
      punch: hit(map.punch), kick: hit(map.kick), special: hit(map.special),
    };
  }

  p1() { return this.intent(1, P1_KEYS); }
  p2() { return this.intent(2, P2_KEYS); }

  // A click inside rect {x,y,w,h} this frame.
  clickedIn(rect) {
    if (!this.mouse.clicked) return false;
    return this.mouse.x >= rect.x && this.mouse.x <= rect.x + rect.w
      && this.mouse.y >= rect.y && this.mouse.y <= rect.y + rect.h;
  }

  anyKey() { return this.pressed.size > 0; }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
