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
  // Tribun v3: JARANG + redup — v2 terlalu padat (5 baris tiap tribun, jarak
  // 11px, warna neon) sampai terbaca sebagai noise di ukuran pandang juri
  // (cover 768x480 + 3 kecil) dan menutupi label. v3: 3 baris, jarak 16px,
  // mayoritas warna redup, hanya sesekali warna terang.
  var MUTED = ['#4a6b52', '#5d7a66', '#6b7d74', '#7d8a80'];
  var BRIGHT = ['#ffd94d', '#ff6b6b', '#6bcbff', '#ffffff', '#ff9f43'];
  function fanColor() {
    return rand() < 0.62
      ? MUTED[(rand() * MUTED.length) | 0]
      : BRIGHT[(rand() * BRIGHT.length) | 0];
  }
  function renderSparseStands() {
    var i, x, y, c, row;
    // Tribun atas & bawah: 3 baris tiap tribun, jarak 16px.
    var rowsTop = [14, 28, 42];
    var rowsBottom = [598, 612, 626];
    for (row = 0; row < rowsTop.length; row++) {
      for (x = 18; x < W - 14; x += 16) {
        y = rowsTop[row] + (rand() - 0.5) * 4;
        c = fanColor();
        FANS.push({ x: x + (rand() - 0.5) * 5, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
      }
    }
    for (row = 0; row < rowsBottom.length; row++) {
      for (x = 18; x < W - 14; x += 16) {
        y = rowsBottom[row] + (rand() - 0.5) * 4;
        c = fanColor();
        FANS.push({ x: x + (rand() - 0.5) * 5, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
      }
    }
    // Tribun samping: kolom-kolom vertikal (lebih jarang dari v2)
    for (i = 0; i < 24; i++) {
      y = 70 + rand() * (H - 140);
      c = fanColor();
      FANS.push({ x: 14 + rand() * 32, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
      FANS.push({ x: W - 46 + rand() * 32, y: y, c: c, ph: rand() * Math.PI * 2, sp: 6 + rand() * 5 });
    }
  }
  renderSparseStands();

  var confetti = []; // {x,y,vx,vy,c,rot,vr,life}
  function burst(x, y, n) {
    var i;
    for (i = 0; i < (n || 120); i++) {
      confetti.push({
        x: x + (Math.random() - 0.5) * 120, y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 160, vy: 40 + Math.random() * 120,
        c: BRIGHT[(Math.random() * BRIGHT.length) | 0],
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
    burst(gx, P.cy, 240);
    burst(P.cx, P.cy - 100, 120);
  }

  // Konfeti gol — digambar TERPISAH di atas lapangan tapi di bawah pemain
  // (drawGoalConfetti). Pelajaran v2: konfeti yang digambar di dalam draw()
  // tertimbun di bawah rumput, karena draw() jalan SEBELUM Pitch.drawPitch()
  // — di screenshot v2 konfeti tidak terlihat sama sekali. Pass ini dipanggil
  // main.js SETELAH lapangan, SEBELUM pemain, supaya kiper yang diving
  // tidak tertutup konfeti.
  function drawGoalConfetti(ctx) {
    var i, c;
    for (i = 0; i < confetti.length; i++) {
      c = confetti[i];
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.c;
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }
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
    [14, 28, 42, 598, 612, 626].forEach(function (ry) {
      ctx.beginPath(); ctx.moveTo(0, ry + 5); ctx.lineTo(W, ry + 5); ctx.stroke();
    });
    for (i = 0; i < FANS.length; i++) {
      f = FANS[i];
      jump = excitement > 0.05 ? Math.abs(Math.sin(t * f.sp + f.ph)) * 16 * excitement : 0;
      ctx.fillStyle = f.c;
      ctx.beginPath(); ctx.arc(f.x, f.y - jump, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  window.SoccerCrowd = { draw: draw, burst: burst, updateConfetti: updateConfetti, crowdCheerOnGoal: crowdCheerOnGoal, drawGoalConfetti: drawGoalConfetti };
})();
