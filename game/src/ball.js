// ball.js — fisika bola: gesekan, pantulan, bola melambung (z) + bayangan + jejak.
// Satu tugas: semua perilaku bola, bukan pemain.
(function () {
  'use strict';
  var P = window.SoccerPitch.PITCH;

  function Ball() {
    this.x = P.cx; this.y = P.cy;
    this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;        // tinggi bola saat melambung
    this.r = 12;
    this.trail = [];                // jejak gerak (untuk keterbacaan saat cepat)
    this.owner = null;              // pemain yang menguasai bola
    this.lastTouch = null;
  }
  Ball.prototype.reset = function (x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.z = 0; this.vz = 0;
    this.trail = []; this.owner = null;
  };
  Ball.prototype.kick = function (vx, vy, vz, player) {
    this.vx = vx; this.vy = vy; this.vz = vz || 0;
    this.owner = null;
    this.lastTouch = player || null;
  };
  Ball.prototype.update = function (dt) {
    var i;
    // Jejak: simpan posisi tiap frame saat bola cepat
    var speed = Math.hypot(this.vx, this.vy);
    if (speed > 60) {
      this.trail.push({ x: this.x, y: this.y, z: this.z });
      if (this.trail.length > 14) this.trail.shift();
    } else if (this.trail.length) {
      this.trail.shift();
    }
    this.x += this.vx * dt; this.y += this.vy * dt;
    // Gravitasi untuk bola melambung
    if (this.z > 0 || this.vz !== 0) {
      this.z += this.vz * dt;
      this.vz -= 900 * dt;
      if (this.z <= 0) { this.z = 0; this.vz = 0; }
    }
    // Gesekan rumput (lebih lambat saat bola di udara)
    var fr = this.z > 0 ? 0.55 : 1.6;
    var f = Math.max(0, 1 - fr * dt);
    this.vx *= f; this.vy *= f;
    if (speed < 8) { this.vx = 0; this.vy = 0; }
    // Pantul di garis atas/bawah lapangan (kecuali di mulut gawang)
    if (this.y < P.top + this.r) { this.y = P.top + this.r; this.vy = Math.abs(this.vy) * 0.55; }
    if (this.y > P.bottom - this.r) { this.y = P.bottom - this.r; this.vy = -Math.abs(this.vy) * 0.55; }
    // Pantul di garis kiri/kanan (kecuali di mulut gawang — di sana gol dihitung match.js)
    var inMouth = Math.abs(this.y - P.cy) <= P.goalHalf;
    if (!inMouth) {
      if (this.x < P.left + this.r) { this.x = P.left + this.r; this.vx = Math.abs(this.vx) * 0.55; }
      if (this.x > P.right - this.r) { this.x = P.right - this.r; this.vx = -Math.abs(this.vx) * 0.55; }
    }
    for (i = 0; i < this.trail.length; i++) this.trail[i].a = (i + 1) / this.trail.length;
  };
  Ball.prototype.draw = function (ctx) {
    var i, tp;
    // Jejak gerak (garis memudar) — bola tetap terbaca saat cepat
    if (this.trail.length > 1) {
      ctx.lineCap = 'round';
      for (i = 1; i < this.trail.length; i++) {
        tp = this.trail[i];
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * tp.a).toFixed(2) + ')';
        ctx.lineWidth = 3 + 6 * tp.a;
        ctx.beginPath();
        ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y - (this.trail[i - 1].z || 0) * 0.55);
        ctx.lineTo(tp.x, tp.y - tp.z * 0.55);
        ctx.stroke();
      }
    }
    // Bayangan di rumput (posisi tanah), bola digambar setinggi z
    var lift = this.z * 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 3, this.r * 0.9, this.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    var by = this.y - lift;
    // Bola putih + panel hitam
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(this.x, by, this.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(this.x, by, this.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(this.x - 3, by - 1, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(this.x + 5, by + 4, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(this.x + 4, by - 5, 2.4, 0, Math.PI * 2); ctx.fill();
    // Cincin tinggi saat melambung
    if (this.z > 12) {
      ctx.strokeStyle = 'rgba(255,217,77,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(this.x, by, this.r + 5, 0, Math.PI * 2); ctx.stroke();
    }
  };

  window.SoccerBall = Ball;
})();
