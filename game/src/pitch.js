// pitch.js — ukuran lapangan, gawang, dan gambar lapangan.
// Satu tugas: semua geometri + lukisan rumput/garis/gawang.
(function () {
  'use strict';
  var W = 960, H = 640;
  // Lapangan (dalam koordinat canvas)
  var PITCH = {
    x: 64, y: 64, w: 832, h: 512,
    goalDepth: 26, goalHalf: 52,      // gawang di kiri/kanan, setengah lebar 52
    boxW: 120, boxH: 260,             // kotak penalti
    sixW: 52, sixH: 150,              // kotak 6 yard
    spotDist: 84,                     // titik penalti dari garis gawang
    centerR: 64
  };
  PITCH.cx = PITCH.x + PITCH.w / 2;
  PITCH.cy = PITCH.y + PITCH.h / 2;
  PITCH.left = PITCH.x; PITCH.right = PITCH.x + PITCH.w;
  PITCH.top = PITCH.y; PITCH.bottom = PITCH.y + PITCH.h;

  function inPitch(x, y, m) {
    m = m || 0;
    return x >= PITCH.x - m && x <= PITCH.right + m && y >= PITCH.top - m && y <= PITCH.bottom + m;
  }
  // Apakah bola melewati garis gawang (di antara tiang)?
  function goalCrossed(x, y) {
    if (Math.abs(y - PITCH.cy) > PITCH.goalHalf) return 0;
    if (x < PITCH.left - 4) return -1;   // gol ke gawang kiri (tim kanan cetak gol)
    if (x > PITCH.right + 4) return 1;   // gol ke gawang kanan (tim kiri cetak gol)
    return 0;
  }

  function drawPitch(ctx, t) {
    // Rumput belang
    var stripes = 10, sw = PITCH.w / stripes, i;
    for (i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? '#2f8f4a' : '#2a8343';
      ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.h);
    }
    // Garis lapangan
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    // Garis tengah + lingkaran tengah
    ctx.beginPath();
    ctx.moveTo(PITCH.cx, PITCH.y); ctx.lineTo(PITCH.cx, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, PITCH.centerR, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
    // Kotak penalti kiri/kanan + kotak kecil + titik penalti + busur
    [[1, 0], [-1, 0]].forEach(function (s) {
      var dir = s[0];
      var bx = dir > 0 ? PITCH.x : PITCH.right - PITCH.boxW;
      ctx.strokeRect(bx, PITCH.cy - PITCH.boxH / 2, PITCH.boxW, PITCH.boxH);
      var sx = dir > 0 ? PITCH.x : PITCH.right - PITCH.sixW;
      ctx.strokeRect(sx, PITCH.cy - PITCH.sixH / 2, PITCH.sixW, PITCH.sixH);
      var px = dir > 0 ? PITCH.x + PITCH.spotDist : PITCH.right - PITCH.spotDist;
      ctx.beginPath(); ctx.arc(px, PITCH.cy, 4, 0, Math.PI * 2); ctx.fill();
      // Busur penalti
      ctx.beginPath();
      ctx.arc(px, PITCH.cy, 52, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
      ctx.stroke();
      // Titik tendangan sudut
      [[PITCH.x, PITCH.y], [PITCH.x, PITCH.bottom], [PITCH.right, PITCH.y], [PITCH.right, PITCH.bottom]].forEach(function (c) {
        ctx.beginPath(); ctx.arc(c[0], c[1], 9, 0, Math.PI * 2); ctx.stroke();
      });
    });
    // Gawang: tiang + jaring
    [[-1, PITCH.left], [1, PITCH.right]].forEach(function (g) {
      var dir = g[0], gx = g[1];
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(gx, gx + dir * PITCH.goalDepth),
        PITCH.cy - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(gx, PITCH.cy - PITCH.goalHalf); ctx.lineTo(gx + dir * PITCH.goalDepth, PITCH.cy - PITCH.goalHalf);
      ctx.lineTo(gx + dir * PITCH.goalDepth, PITCH.cy + PITCH.goalHalf); ctx.lineTo(gx, PITCH.cy + PITCH.goalHalf);
      ctx.stroke();
      // Jaring (garis silang tipis)
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
      var j;
      for (j = 1; j < 4; j++) {
        ctx.beginPath();
        ctx.moveTo(gx + dir * (PITCH.goalDepth * j / 4), PITCH.cy - PITCH.goalHalf);
        ctx.lineTo(gx + dir * (PITCH.goalDepth * j / 4), PITCH.cy + PITCH.goalHalf);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(gx, PITCH.cy - PITCH.goalHalf, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx, PITCH.cy + PITCH.goalHalf, 5, 0, Math.PI * 2); ctx.fill();
    });
    // Papan nama stadion di strip tribun atas (di luar papan skor tengah).
    // v3: latar SOLID — v2 pakai rgba 0.78 sehingga titik penonton di
    // belakangnya tembus dan label terbaca kotor di ukuran kecil.
    ctx.fillStyle = '#07170d';
    ctx.fillRect(8, 12, 140, 22);
    ctx.fillRect(W - 196, 12, 188, 22);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 11px Verdana';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('STADION GARUDA', 14, 23);
    ctx.textAlign = 'right';
    ctx.fillText('5v5  •  2 x 2 MENIT', W - 18, 23);
    // Bendera sudut (penanda area)
    [[PITCH.x, PITCH.y], [PITCH.x, PITCH.bottom], [PITCH.right, PITCH.y], [PITCH.right, PITCH.bottom]].forEach(function (c) {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0], c[1] - 16); ctx.stroke();
      ctx.fillStyle = '#d21f2b';
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] - 16); ctx.lineTo(c[0] + 11, c[1] - 12); ctx.lineTo(c[0], c[1] - 8);
      ctx.closePath(); ctx.fill();
    });
    // Vignette lembut: tepi lapangan sedikit lebih gelap (kedalaman)
    var vg = ctx.createRadialGradient(PITCH.cx, PITCH.cy, PITCH.h * 0.45, PITCH.cx, PITCH.cy, PITCH.w * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = vg;
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  }

  window.SoccerPitch = { W: W, H: H, PITCH: PITCH, inPitch: inPitch, goalCrossed: goalCrossed, drawPitch: drawPitch };
})();
