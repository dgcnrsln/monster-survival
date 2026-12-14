/* Monster Survival — klavye ve fare girdisi */
(function (MS) {
  'use strict';
  const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];

  const Input = {
    keys: Object.create(null),
    pressed: Object.create(null),
    mouse: { x: 0, y: 0, down: false },
    wheel: 0,
    init(canvas) {
      window.addEventListener('keydown', e => {
        if (!this.keys[e.code]) this.pressed[e.code] = true;
        this.keys[e.code] = true;
        if (BLOCK.includes(e.code) && e.target === document.body) e.preventDefault();
      });
      window.addEventListener('keyup', e => { this.keys[e.code] = false; });
      window.addEventListener('blur', () => { this.keys = Object.create(null); this.mouse.down = false; });
      window.addEventListener('mousemove', e => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; });
      canvas.addEventListener('mousedown', e => {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY;
        if (e.button === 0) this.mouse.down = true;
      });
      window.addEventListener('mouseup', e => { if (e.button === 0) this.mouse.down = false; });
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      canvas.addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    },
    isDown(...codes) { for (const c of codes) if (this.keys[c]) return true; return false; },
    wasPressed(code) { return !!this.pressed[code]; },
    endFrame() { this.pressed = Object.create(null); this.wheel = 0; },
  };
  MS.Input = Input;
})(window.MS);
