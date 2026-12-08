// ui.js — HUD: papan skor, jam, stamina, banner, layar akhir.
// Satu tugas: semua teks/lapisan antarmuka di atas lapangan.
(function () {
  'use strict';
  var W = 960, H = 640;
  var TEAMS = window.SoccerPlayers.TEAMS;

  function drawScoreboard(ctx, match) {
    var bw = 520, bx = (W - bw) / 2, by = 4, bh = 58;
    ctx.fillStyle = 'rgba(8,28,16,0.92)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    // Nama tim kiri (merah) + skor + jam + nama tim kanan (teal)
    ctx.font = 'bold 17px Verdana';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff8a8a';
    ctx.fillText(TEAMS[0].short, bx + 140, by + 19);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7de3e1';
    ctx.fillText(TEAMS[1].short, bx + bw - 140, by + 19);
    ctx.font = 'bold 28px Verdana';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(match.score[0] + '  -  ' + match.score[1], W / 2, by + 18);
    // Jam di dalam papan skor (baris kedua)
    ctx.font = 'bold 12px Verdana';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(match.clockText() + '  •  BABAK ' + match.half, W / 2, by + 44);
    // Kotak warna tim di ujung papan
    ctx.fillStyle = TEAMS[0].shirt;
    ctx.fillRect(bx + 8, by + 8, 20, 24);
    ctx.fillStyle = TEAMS[1].shirt;
    ctx.fillRect(bx + bw - 28, by + 8, 20, 24);
  }

  function drawControlsHint(ctx, controlled) {
    ctx.font = '11px Verdana';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(8, H - 26, 560, 20);
    ctx.fillStyle = '#eaf6ec';
    ctx.fillText('WASD gerak  •  X operan  •  Spasi tembak  •  Shift sprint  •  Klik oper / Shift+Klik tembak', 14, H - 16);
    // Stamina pemain yang dikontrol
    if (controlled) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#eaf6ec';
      ctx.fillText('STAMINA', W - 128, H - 16);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(W - 120, H - 23, 112, 12);
      ctx.fillStyle = controlled.stamina > 30 ? '#7dff6a' : '#ff5a4d';
      ctx.fillRect(W - 119, H - 22, 110 * controlled.stamina / 100, 10);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.strokeRect(W - 120, H - 23, 112, 12);
    }
  }

  function drawBanner(ctx, match) {
    if (!match.banner) return;
    // FULL-TIME punya overlay sendiri (drawFullTime) — jangan gambar banner ganda.
    if (match.phase === 'fulltime') return;
    var isGoal = match.phase === 'goal';
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Banner gol di atas (di bawah papan skor) supaya gawang + bola tetap terlihat
    var fs = isGoal ? 36 : 26;
    ctx.font = 'bold ' + fs + 'px Verdana';
    var w = ctx.measureText(match.banner).width + 60;
    var bx = (W - w) / 2, by = isGoal ? 108 : 120;
    // Latar banner
    ctx.fillStyle = isGoal ? 'rgba(210,31,43,0.92)' : 'rgba(8,28,16,0.92)';
    ctx.beginPath(); ctx.roundRect(bx, by, w, isGoal ? 76 : 48, 10); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(match.banner, W / 2, by + (isGoal ? 30 : 24));
    if (isGoal) {
      ctx.font = 'bold 16px Verdana';
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('SKOR ' + match.score[0] + ' - ' + match.score[1], W / 2, by + 60);
    }
    ctx.restore();
  }

  function drawFullTime(ctx, match) {
    if (match.phase !== 'fulltime') return;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 52px Verdana';
    ctx.fillText('FULL-TIME', W / 2, H / 2 - 110);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px Verdana';
    ctx.fillText(TEAMS[0].name + '  ' + match.score[0] + ' - ' + match.score[1] + '  ' + TEAMS[1].name,
      W / 2, H / 2 - 50);
    ctx.font = 'bold 22px Verdana';
    ctx.fillStyle = '#7dff6a';
    ctx.fillText(match.statusLine(), W / 2, H / 2 - 8);
    ctx.font = '15px Verdana';
    ctx.fillStyle = '#eaf6ec';
    ctx.fillText('Tembakan: Garuda ' + match.shots[0] + ' — Komodo ' + match.shots[1] +
      '   •   Operan sukses: Garuda ' + match.passes[0] + ' — Komodo ' + match.passes[1],
      W / 2, H / 2 + 34);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('Tekan R untuk main lagi', W / 2, H / 2 + 72);
  }

  function drawPaused(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px Verdana';
    ctx.fillText('JEDA — tekan P untuk lanjut', W / 2, H / 2);
  }

  window.SoccerUI = {
    drawScoreboard: drawScoreboard,
    drawControlsHint: drawControlsHint,
    drawBanner: drawBanner,
    drawFullTime: drawFullTime,
    drawPaused: drawPaused
  };
})();
