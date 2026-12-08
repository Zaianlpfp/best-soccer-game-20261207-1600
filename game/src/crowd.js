// crowd.js — penonton di tribun: titik-titik berwarna yang melompat & konfeti saat gol.
// Satu tugas: semua visual tribun/penonton.
(function () {
  'use strict';
  var W = 960, H = 640;
  var P = window.SoccerPitch.PITCH;

  // Bangun tribun deterministik (seeded) supaya screenshot stabil.
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rand = mulberry32(20261207);
  var FANS = [];
  var COLORS = ['#ffd94d', '#ff6b6b', '#6bcBff', '#ffffff', '#ff9f43', '#c56cf0', '#7dff6a'];
  (function build() {
    var i, x, y, c, row;
    // Tribun atas & bawah: penonton duduk berbaris (5 baris tiap tribun),
    // bukan titik acak — supaya terbaca sebagai tribun, bukan noise.
    var rowsTop = [12, 22, 32, 42, 52];
    var rowsBottom = [592, 602, 612, 622, 632];
    for (row = 0; row < rowsTop.length; row++) {
      for (x = 18; x < W - 14; x += 11) {
        y = rowsTop[row] + (rand() - 0.5) * 4;
        c = COLORS[(rand() * COLORS.length) | 0];
        FANS.push({ x: x + (rand() - 0.5) * 5, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
      }
    }
    for (row = 0; row < rowsBottom.length; row++) {
      for (x = 18; x < W - 14; x += 11) {
        y = rowsBottom[row] + (rand() - 0.5) * 4;
        c = COLORS[(rand() * COLORS.length) | 0];
        FANS.push({ x: x + (rand() - 0.5) * 5, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
      }
    }
    // Tribun samping: kolom-kolom vertikal
    for (i = 0; i < 46; i++) {
      y = 70 + rand() * (H - 140);
      c = COLORS[(rand() * COLORS.length) | 0];
      FANS.push({ x: 14 + rand() * 32, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
      FANS.push({ x: W - 46 + rand() * 32, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
    }
  })();

  var confetti = []; // {x,y,vx,vy,c,rot,vr,life}
  function burst(x, y, n) {
    var i;
    for (i = 0; i < (n || 120); i++) {
      confetti.push({
        x: x + (Math.random() - 0.5) * 120, y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 160, vy: 40 + Math.random() * 120,
        c: COLORS[(Math.random() * COLORS.length) | 0],
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 10,
        life: 2.2 + Math.random() * 1.2
      });
    }
  }
  function updateConfetti(dt) {
    var i;
    for (i = confetti.length - 1; i >= 0; i--) {
      var c = confetti[i];
      c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 60 * dt; c.rot += c.vr * dt; c.life -= dt;
      if (c.life <= 0 || c.y > H + 10) confetti.splice(i, 1);
    }
  }

  // Sorakan gol: penonton melompat + konfeti dari dua titik (gawang & tengah).
  function crowdCheerOnGoal(gx, gy) {
    burst(gx, P.cy, 160);
    burst(P.cx, P.cy - 100, 80);
  }

  // excitement 0..1 (0 tenang, 1 gol baru saja terjadi). t = waktu render (detik).
  function draw(ctx, excitement, t) {
    var i, f, jump;
    // Latar tribun + garis baris (tribun bertingkat)
    ctx.fillStyle = '#173a24';
    ctx.fillRect(0, 0, W, P.y - 8);
    ctx.fillRect(0, P.bottom + 8, W, H - P.bottom - 8);
    ctx.fillRect(0, P.y - 8, P.x - 8, P.h + 16);
    ctx.fillRect(P.right + 8, P.y - 8, W - P.right - 8, P.h + 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    [12, 22, 32, 42, 52, 592, 602, 612, 622, 632].forEach(function (ry) {
      ctx.beginPath(); ctx.moveTo(0, ry + 5); ctx.lineTo(W, ry + 5); ctx.stroke();
    });
    for (i = 0; i < FANS.length; i++) {
      f = FANS[i];
      jump = excitement > 0.05 ? Math.abs(Math.sin(t * f.sp + f.ph)) * 16 * excitement : 0;
      ctx.fillStyle = f.c;
      ctx.beginPath(); ctx.arc(f.x, f.y - jump, 4, 0, Math.PI * 2); ctx.fill();
    }
    // Konfeti
    for (i = 0; i < confetti.length; i++) {
      var c = confetti[i];
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.c;
      ctx.fillRect(-3, -2, 6, 4);
      ctx.restore();
    }
  }

  window.SoccerCrowd = { draw: draw, burst: burst, updateConfetti: updateConfetti, crowdCheerOnGoal: crowdCheerOnGoal };
})();
