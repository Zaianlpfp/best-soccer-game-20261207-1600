// input.js — keyboard + mouse. Satu tugas: membaca input pemain saja.
(function () {
  'use strict';
  function Input(canvas) {
    this.keys = {};
    this.mouse = { x: 0, y: 0, clicked: false, shiftClick: false, rightClick: false };
    this.onPass = null; this.onShoot = null; this.onRestart = null; this.onPause = null;
    var self = this;
    window.addEventListener('keydown', function (e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) >= 0) e.preventDefault();
      if (e.repeat) return;
      self.keys[e.key.toLowerCase()] = true;
      if (e.key === 'x' || e.key === 'X') { if (self.onPass) self.onPass(); }
      if (e.key === ' ' || e.key === 'c' || e.key === 'C') { if (self.onShoot) self.onShoot(); }
      if (e.key === 'r' || e.key === 'R') { if (self.onRestart) self.onRestart(); }
      if (e.key === 'p' || e.key === 'P') { if (self.onPause) self.onPause(); }
    });
    window.addEventListener('keyup', function (e) { self.keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('pointerdown', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      self.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      self.mouse.clicked = true;
      self.mouse.shiftClick = e.shiftKey;
      self.mouse.rightClick = e.button === 2;
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  Input.prototype.moveVector = function () {
    var k = this.keys, x = 0, y = 0;
    if (k['a'] || k['arrowleft']) x -= 1;
    if (k['d'] || k['arrowright']) x += 1;
    if (k['w'] || k['arrowup']) y -= 1;
    if (k['s'] || k['arrowdown']) y += 1;
    if (x && y) { x *= 0.7071; y *= 0.7071; }
    return { x: x, y: y };
  };
  Input.prototype.sprinting = function () { return !!(this.keys['shift']); };
  Input.prototype.consumeClick = function () {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.x, y: this.mouse.y, shoot: this.mouse.shiftClick || this.mouse.rightClick };
  };

  window.SoccerInput = Input;
})();
