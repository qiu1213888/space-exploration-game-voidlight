// Keyboard + mouse input only. No game logic lives here.
// The game loop polls this object each frame.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed since last frame (edge-triggered)
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.clickQueue = []; // { x, y } clicks waiting to be consumed
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      // Canvas pixels match CSS pixels (1280x720), so no scaling is needed.
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouseDown = true;
      this.clickQueue.push({ x: this.mouseX, y: this.mouseY });
    };
    this._onMouseUp = () => { this.mouseDown = false; };
    this._onBlur = () => { this.keys.clear(); this.mouseDown = false; };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('blur', this._onBlur);
  }

  // Held down right now?
  isDown(code) {
    return this.keys.has(code);
  }

  // Pressed since the last endFrame() call?
  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Any click since last frame? Returns the oldest queued click or null.
  consumeClick() {
    return this.clickQueue.shift() || null;
  }

  hasClick() {
    return this.clickQueue.length > 0;
  }

  // Call once per frame, after the game has read the input.
  endFrame() {
    this.pressed.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('blur', this._onBlur);
  }
}

// Find the nearest surveyable body within range of a point.
// bodies: array of { x, y, size }. Returns the body or null.
export function pickBodyAt(bodies, x, y, extraRange) {
  let best = null;
  let bestDist = Infinity;
  for (const b of bodies) {
    const dx = x - b.x;
    const dy = y - b.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const reach = b.size + (extraRange || 24);
    if (d <= reach && d < bestDist) {
      best = b;
      bestDist = d;
    }
  }
  return best;
}
