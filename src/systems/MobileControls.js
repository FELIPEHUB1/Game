const JOY_RADIUS = 60;

/** Joystick flutuante na metade esquerda + arrastar na direita para olhar. */
export class MobileControls {
  constructor() {
    this.move = { x: 0, y: 0 };   // y > 0 = frente
    this.lookDX = 0; this.lookDY = 0;
    this.moveId = null; this.lookId = null;
    this.origin = { x: 0, y: 0 }; this.last = { x: 0, y: 0 };

    this.layer = document.getElementById('touch');
    this.base = document.getElementById('joy-base');
    this.knob = document.getElementById('joy-knob');

    const L = this.layer;
    L.addEventListener('pointerdown', (e) => this._down(e));
    L.addEventListener('pointermove', (e) => this._move(e));
    L.addEventListener('pointerup', (e) => this._up(e));
    L.addEventListener('pointercancel', (e) => this._up(e));
    L.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _down(e) {
    e.preventDefault();
    this.layer.setPointerCapture(e.pointerId);
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    if (e.clientX < innerWidth * 0.5 && this.moveId === null) {
      this.moveId = e.pointerId;
      this.origin.x = e.clientX; this.origin.y = e.clientY;
      for (const el of [this.base, this.knob]) {
        el.style.display = 'block'; el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px';
      }
    } else if (this.lookId === null) {
      this.lookId = e.pointerId;
      this.last.x = e.clientX; this.last.y = e.clientY;
    }
  }

  _move(e) {
    if (e.pointerId === this.moveId) {
      let dx = e.clientX - this.origin.x, dy = e.clientY - this.origin.y;
      const len = Math.hypot(dx, dy);
      if (len > JOY_RADIUS) { dx *= JOY_RADIUS / len; dy *= JOY_RADIUS / len; }
      this.move.x = dx / JOY_RADIUS; this.move.y = -dy / JOY_RADIUS;
      this.knob.style.left = this.origin.x + dx + 'px';
      this.knob.style.top = this.origin.y + dy + 'px';
    } else if (e.pointerId === this.lookId) {
      this.lookDX += e.clientX - this.last.x;
      this.lookDY += e.clientY - this.last.y;
      this.last.x = e.clientX; this.last.y = e.clientY;
    }
  }

  _up(e) {
    if (e.pointerId === this.moveId) {
      this.moveId = null; this.move.x = this.move.y = 0;
      this.base.style.display = this.knob.style.display = 'none';
    } else if (e.pointerId === this.lookId) {
      this.lookId = null;
    }
  }

  consumeLook() {
    const r = { x: this.lookDX, y: this.lookDY };
    this.lookDX = this.lookDY = 0;
    return r;
  }
}
