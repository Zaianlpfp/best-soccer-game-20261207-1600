// main.js — boot, loop game, pergantian pemain, operan/tembakan, adegan demo.
// Satu tugas: merangkai semua modul jadi game yang bisa dimainkan.
(function () {
  'use strict';
  var Pitch = window.SoccerPitch;
  var P = Pitch.PITCH;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var params = new URLSearchParams(window.location.search);
  var SCENE = params.get('scene') || null;         // cover | pass | goal | end
  var AUTOPLAY = params.get('autoplay') === '1';    // autopilot untuk uji headless
  var HALF = parseInt(params.get('half') || '120', 10); // durasi babak (detik)

  var players = window.SoccerPlayers.makeTeams();
  var ball = new window.SoccerBall();
  var match = new window.SoccerMatch(players, ball);
  match.halfLen = HALF; // ?half= menimpa durasi babak (default 120 dtk)
  var input = new window.SoccerInput(canvas);
  var controlled = null;
  var paused = false;
  var frozen = !!SCENE;      // adegan screenshot: beku, deterministik
  var renderT = 0;           // jam render (untuk animasi penonton)
  var lastTs = 0;

  // --- Pemilihan pemain yang dikontrol ---
  function nearestTeammate(team, x, y, excludeGK) {
    var best = null, bd = 1e9, i, p;
    for (i = 0; i < players.length; i++) {
      p = players[i];
      if (p.team !== team) continue;
      if (excludeGK && p.role === 'GK') continue;
      var d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function refreshControlled() {
    var target;
    if (ball.owner && ball.owner.team === 0) target = ball.owner;
    else if (ball.owner) target = nearestTeammate(0, ball.x, ball.y, true);
    else target = nearestTeammate(0, ball.x, ball.y, true);
    if (target && target !== controlled) {
      if (controlled) controlled.controlled = false;
      controlled = target;
      controlled.controlled = true;
    }
  }

  // --- Operan & tembakan ---
  function bestReceiver(from, ax, ay) {
    var best = null, bs = -1e9, i, p;
    for (i = 0; i < players.length; i++) {
      p = players[i];
      if (p.team !== from.team || p === from || p.role === 'GK') continue;
      var dx = p.x - from.x, dy = p.y - from.y, d = Math.hypot(dx, dy);
      if (d < 30) continue;
      var align = (dx * ax + dy * ay) / (d || 1);
      var score = align * 2 - d / 400;
      if (score > bs) { bs = score; best = p; }
    }
    return best;
  }
  // Operan terobosan: oper ke depan arah lari penerima (membuka ruang).
  function passThroughBall(from, tx, ty) {
    if (!from || ball.owner !== from || from.kickCd > 0) return false;
    var ax = tx - from.x, ay = ty - from.y, ad = Math.hypot(ax, ay) || 1;
    var recv = bestReceiver(from, ax / ad, ay / ad);
    if (!recv) return false;
    // Terobosan: oper ke depan arah lari penerima
    var lead = 26;
    var gx = recv.x + recv.vx * 0.12 + (recv.x - from.x) * 0.08;
    var gy = recv.y + recv.vy * 0.12 + (recv.y - from.y) * 0.08;
    var dx = gx - ball.x, dy = gy - ball.y, d = Math.hypot(dx, dy) || 1;
    var sp = Math.min(620, 300 + d * 0.9);
    ball.kick(dx / d * sp, dy / d * sp, 0, from);
    from.kickCd = 0.35;
    window.SoccerAudio.pass();
    match.passes[from.team]++;
    return true;
  }
  // Tembakan melambung: bola naik (vz) lalu jatuh ke sudut gawang.
  function shootRisingBall(from, tx, ty) {
    if (!from || ball.owner !== from || from.kickCd > 0) return false;
    var dx = tx - from.x, dy = ty - from.y, d = Math.hypot(dx, dy) || 1;
    var spread = (Math.random() - 0.5) * 26; // sedikit variasi arah
    var nx = dx / d, ny = dy / d;
    var px = -ny * spread, py = nx * spread;
    var power = 680 + Math.min(160, d * 0.25);
    // Tembakan melambung: vz acak 120–260
    ball.kick((nx * power + px), (ny * power + py), 130 + Math.random() * 130, from);
    from.kickCd = 0.45;
    window.SoccerAudio.kick(power / 800);
    match.shots[from.team]++;
    return true;
  }
  function goalTarget(team) {
    // Tembakan mengarah ke sudut gawang (sulit dijangkau kiper), bukan ke tengah
    return { x: team === 0 ? P.right + 6 : P.x - 6, y: P.cy + (Math.random() - 0.5) * 88 };
  }

  input.onPass = function () { if (controlled) passThroughBall(controlled, controlled.x + controlled.faceX * 100, controlled.y + controlled.faceY * 100); };
  input.onShoot = function () { if (controlled) { var g = goalTarget(0); shootRisingBall(controlled, g.x, g.y); } };
  input.onRestart = function () { match.start(); refreshControlled(); };
  input.onPause = function () { if (match.phase !== 'fulltime') paused = !paused; };

  // --- AI lawan saat menguasai bola: dribel, oper saat ditekan, tembak dekat gawang ---
  var aiThink = 0;
  function aiWithBall(dt) {
    if (!ball.owner || ball.owner.team !== 1) return;
    var p = ball.owner;
    var myGoal = { x: P.x, y: P.cy };
    var dGoal = Math.hypot(myGoal.x - p.x, myGoal.y - p.y);
    aiThink -= dt;
    if (dGoal < 300) {
      var g = goalTarget(1);
      shootRisingBall(p, g.x, g.y);
      return;
    }
    // Ditekan? oper ke rekan
    var presser = nearestTeammate(0, p.x, p.y, true);
    if (presser && Math.hypot(presser.x - p.x, presser.y - p.y) < 55 && aiThink <= 0) {
      if (passThroughBall(p, p.x + window.SoccerPlayers.TEAMS[1].dir * 100, p.y)) { aiThink = 0.8; return; }
    }
    // Dribel ke gawang lawan + hindari penjaga terdekat; sprint kalau tidak ditekan
    // (flag sprint dibiarkan sampai possession() membacanya — jangan di-clear di sini)
    p.sprinting = !presser || Math.hypot(presser.x - p.x, presser.y - p.y) > 70;
    var tx = P.x + (p.x - P.x) * 0.92, ty = p.y;
    if (presser) { ty += (p.y > presser.y ? 40 : -40); }
    p.moveToward(tx, ty, dt, 0.85);
  }

  // --- Rebut bola / tangkap bola lepas ---
  function possession(dt) {
    var i, p, d, speed = Math.hypot(ball.vx, ball.vy);
    if (ball.owner) {
      // Lawan merebut: sentuh pemilik bola saat bola di kaki.
      // Pelari sprint lebih sulit direbut (radius kecil) — dribel tetap hidup.
      var stealR = (ball.owner.sprinting && ball.owner.stamina > 0) ? 12 : 19;
      for (i = 0; i < players.length; i++) {
        p = players[i];
        if (p.team === ball.owner.team || p.kickCd > 0) continue;
        d = Math.hypot(p.x - ball.x, p.y - ball.y);
        if (d < stealR && ball.z < 10) {
          ball.owner = p; p.kickCd = 0.6; // perlindungan singkat pasca-rebut
          window.SoccerAudio.bounce();
          refreshControlled();
          return;
        }
      }
      return;
    }
    // Bola lepas: siapa pun bisa mengambil (bola cepat memantul, kiper menangkap)
    for (i = 0; i < players.length; i++) {
      p = players[i];
      if (p.kickCd > 0) continue;
      d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < 20 && ball.z < 24) {
        var catchSpeed = p.role === 'GK' ? 680 : 430;
        if (speed <= catchSpeed) {
          ball.owner = p; p.kickCd = 0.25;
          refreshControlled();
        } else {
          // Pantulan: bola berbalik arah dengan kecepatan berkurang
          var nx = (ball.x - p.x) / (d || 1), ny = (ball.y - p.y) / (d || 1);
          ball.vx = nx * speed * 0.45; ball.vy = ny * speed * 0.45;
          p.kickCd = 0.4;
          window.SoccerAudio.bounce();
        }
        return;
      }
    }
  }

  // --- Autopilot (uji headless): kendalikan tim Garuda otomatis ---
  var autoT = 0;
  function autopilot(dt) {
    if (!controlled) return;
    autoT -= dt;
    var mv = { x: 0, y: 0 };
    if (ball.owner === controlled) {
      // Bergerak ke depan gawang lawan (berhenti di depan garis, jangan masuk gawang)
      var moveTarget = { x: P.right - 60, y: P.cy };
      var dGoal = Math.hypot(goalTarget(0).x - controlled.x, goalTarget(0).y - controlled.y);
      if (dGoal < 300 && autoT <= 0) { var g2 = goalTarget(0); shootRisingBall(controlled, g2.x, g2.y); autoT = 1.5; return; }
      if (dGoal > 320 && autoT <= 0 && Math.random() < 0.02) {
        passThroughBall(controlled, controlled.x + 120, controlled.y); autoT = 1.2; return;
      }
      mv.x = (moveTarget.x - controlled.x); mv.y = (moveTarget.y - controlled.y);
      // Hindari penekan di depan: geser tegak lurus saat lawan menghadang jalur
      var opp = null, od = 1e9, oi;
      for (oi = 0; oi < players.length; oi++) {
        if (players[oi].team === controlled.team) continue;
        var dd = Math.hypot(players[oi].x - controlled.x, players[oi].y - controlled.y);
        if (dd < od) { od = dd; opp = players[oi]; }
      }
      if (opp && od < 85) {
        var md = Math.hypot(mv.x, mv.y) || 1;
        var ahead = ((opp.x - controlled.x) * mv.x + (opp.y - controlled.y) * mv.y) / md;
        if (ahead > 0) mv.y += (controlled.y > opp.y ? 110 : -110);
      }
    } else {
      mv.x = ball.x - controlled.x; mv.y = ball.y - controlled.y;
    }
    var d = Math.hypot(mv.x, mv.y) || 1;
    controlled.vx = mv.x / d * controlled.speed;
    controlled.vy = mv.y / d * controlled.speed;
    controlled.faceX = mv.x / d; controlled.faceY = mv.y / d;
    controlled.sprinting = controlled.stamina > 20 && d > 120;
  }

  // --- Adegan deterministik untuk screenshot ---
  function setupScene(name) {
    match.start();
    var grd = players.filter(function (p) { return p.team === 0; });
    var kmd = players.filter(function (p) { return p.team === 1; });
    function at(p, x, y) { p.x = x; p.y = y; p.vx = 0; p.vy = 0; }
    if (name === 'cover') {
      // Serangan Garuda dari tengah: operan terobosan sedang melayang ke
      // penyerang yang lari tanpa bola, bek lawan menekan pengoper — semua
      // elemen terlihat + ada aksi (bola + jejak operan).
      match.phase = 'play'; match.phaseT = 0; match.clock = 83; match.half = 1; match.banner = '';
      at(grd[0], P.x + 26, P.cy);
      at(grd[1], P.x + 170, P.cy - 140); at(grd[2], P.x + 170, P.cy + 140);
      at(grd[3], P.cx + 190, P.cy - 70); at(grd[4], P.cx - 40, P.cy + 10);
      at(kmd[0], P.right - 26, P.cy);
      at(kmd[1], P.right - 170, P.cy - 130); at(kmd[2], P.right - 170, P.cy + 130);
      at(kmd[3], P.cx + 30, P.cy + 55); at(kmd[4], P.cx + 260, P.cy - 60);
      ball.owner = null;
      ball.x = P.cx + 60; ball.y = P.cy - 25;
      ball.vx = 520; ball.vy = -140; ball.z = 0;
      var i;
      ball.trail = [];
      for (i = 10; i >= 1; i--) {
        ball.trail.push({ x: ball.x - ball.vx * 0.016 * i, y: ball.y - ball.vy * 0.016 * i, z: 0, a: (11 - i) / 10 });
      }
      renderT = 0.6;
    } else if (name === 'pass') {
      // Operan MELAMBUNG dari MF ke FW — bola di udara (z=30: bayangan +
      // cincin emas) supaya adegan ini beda jelas dari cover (bola tanah).
      match.phase = 'play'; match.phaseT = 0; match.clock = 65; match.half = 2;
      match.score = [1, 0]; match.banner = '';
      at(grd[0], P.x + 26, P.cy);
      at(grd[1], P.x + 200, P.cy - 150); at(grd[2], P.x + 200, P.cy + 150);
      at(grd[3], P.cx - 140, P.cy + 90); at(grd[4], P.cx + 190, P.cy - 70);
      at(kmd[0], P.right - 26, P.cy);
      at(kmd[1], P.right - 150, P.cy - 120); at(kmd[2], P.right - 150, P.cy + 120);
      at(kmd[3], P.cx + 60, P.cy - 20); at(kmd[4], P.cx + 300, P.cy + 30);
      ball.owner = null;
      ball.x = P.cx + 20; ball.y = P.cy + 10;
      ball.vx = 520; ball.vy = -140; ball.z = 30; ball.vz = 0;
      var i;
      ball.trail = [];
      for (i = 10; i >= 1; i--) {
        ball.trail.push({ x: ball.x - ball.vx * 0.016 * i, y: ball.y - ball.vy * 0.016 * i, z: 0, a: (11 - i) / 10 });
      }
      renderT = 0.6;
    } else if (name === 'goal') {
      // Bola sudah masuk jaring kanan, kiper terkalahkan TERBARING di tanah
      // (pose diving, v3 — v2 kipernya berdiri), banner GOOOL + penonton
      // melompat + konfeti besar yang kini digambar di atas lapangan.
      match.score = [1, 0]; match.phase = 'goal'; match.phaseT = 0.8; match.half = 1; match.clock = 54;
      match.goalScorer = 0;
      match.banner = 'GOOOL! GARUDA MUDA CETAK GOL!';
      match.lastGoalText = 'GOL! GARUDA MUDA';
      at(grd[0], P.x + 26, P.cy);
      at(grd[1], P.x + 220, P.cy - 120); at(grd[2], P.x + 220, P.cy + 120);
      at(grd[3], P.cx + 60, P.cy + 80); at(grd[4], P.right - 120, P.cy - 30);
      at(kmd[0], P.right - 64, P.cy + 34);
      kmd[0].diving = true; kmd[0].diveAngle = -1.15;
      at(kmd[1], P.right - 140, P.cy - 110); at(kmd[2], P.right - 140, P.cy + 110);
      at(kmd[3], P.cx + 200, P.cy - 40); at(kmd[4], P.cx + 320, P.cy + 60);
      ball.owner = null;
      ball.x = P.right + 18; ball.y = P.cy - 12;
      ball.vx = 180; ball.vy = 0; ball.z = 26; ball.vz = 0;
      window.SoccerCrowd.crowdCheerOnGoal(P.right - 40, P.cy);
      window.SoccerCrowd.burst(P.cx, P.cy - 80, 120);
      window.SoccerCrowd.burst(P.right - 120, P.cy - 60, 120);
      renderT = 1.0;
    } else if (name === 'end') {
      // Layar FULL-TIME — pertandingan berakhir
      match.score = [2, 1]; match.phase = 'fulltime'; match.phaseT = 0; match.half = 2; match.clock = 0;
      match.banner = 'FULL-TIME';
      match.shots = [7, 4]; match.passes = [23, 17];
      at(grd[0], P.x + 26, P.cy);
      at(grd[1], P.x + 200, P.cy - 120); at(grd[2], P.x + 200, P.cy + 120);
      at(grd[3], P.cx - 60, P.cy + 40); at(grd[4], P.cx + 40, P.cy - 20);
      at(kmd[0], P.right - 26, P.cy);
      at(kmd[1], P.right - 200, P.cy - 120); at(kmd[2], P.right - 200, P.cy + 120);
      at(kmd[3], P.cx + 100, P.cy + 30); at(kmd[4], P.cx + 220, P.cy - 50);
      ball.owner = null;
      ball.x = P.cx; ball.y = P.cy;
      renderT = 2.0;
    }
    refreshControlled();
  }

  function update(dt) {
    match.update(dt);
    // Di luar fase 'play' (kick-off, gol, jeda, full-time): pemain diam,
    // bola tidak direbut — hanya animasi & konfeti yang jalan.
    if (match.phase !== 'play') {
      ball.update(dt);
      window.SoccerCrowd.updateConfetti(dt);
      return;
    }
    // Input pemain
    if (match.phase === 'play' && !paused && controlled) {
      if (AUTOPLAY) {
        autopilot(dt);
      } else {
        var mv = input.moveVector();
        controlled.sprinting = input.sprinting() && controlled.stamina > 0;
        var sp = controlled.speed * (controlled.sprinting ? 1.45 : 1);
        controlled.vx = mv.x * sp; controlled.vy = mv.y * sp;
        if (mv.x || mv.y) { controlled.faceX = mv.x; controlled.faceY = mv.y; }
        var click = input.consumeClick();
        if (click) {
          if (click.shoot) { var g = { x: click.x, y: click.y }; shootRisingBall(controlled, g.x, g.y); }
          else passThroughBall(controlled, click.x, click.y);
        }
      }
    } else if (controlled) {
      controlled.vx *= 0.8; controlled.vy *= 0.8;
    }
    // AI
    var i, p;
    for (i = 0; i < players.length; i++) {
      p = players[i];
      if (p === controlled && match.phase === 'play') continue;
      p.sprinting = false; // sprint hanya di-set pemilik bola / pemain kontrol tiap frame
      if (p.team === 0) {
        if (p.role === 'GK') window.SoccerPlayers.keeperAI(p, ball, dt);
        else if (ball.owner === p) { /* rekan menguasai bola: dribel pelan ke depan */ p.moveToward(p.x + 60, p.y, dt, 0.5); }
        else window.SoccerPlayers.teammateAI(p, ball, dt);
      } else {
        if (ball.owner === p) { /* ditangani aiWithBall */ }
        else window.SoccerPlayers.opponentAI(p, ball, players, dt);
      }
    }
    aiWithBall(dt);
    for (i = 0; i < players.length; i++) players[i].update(dt, ball);
    ball.update(dt);
    possession(dt);
    window.SoccerCrowd.updateConfetti(dt);
    // Ganti kontrol otomatis saat bola lepas / direbut
    if (match.phase === 'play') refreshControlled();
  }

  function render() {
    // Latar luar lapangan
    ctx.fillStyle = '#0b3d1e';
    ctx.fillRect(0, 0, Pitch.W, Pitch.H);
    window.SoccerCrowd.draw(ctx, match.excitement(), renderT);
    Pitch.drawPitch(ctx, renderT);
    // Konfeti gol di atas rumput tapi DI BAWAH pemain — v3 awal menaruhnya
    // di atas pemain sehingga kiper yang diving tertutup awan konfeti.
    window.SoccerCrowd.drawGoalConfetti(ctx);
    // Urutkan gambar berdasar Y (yang di bawah digambar belakangan)
    var drawables = players.slice();
    drawables.sort(function (a, b) { return a.y - b.y; });
    var ballDrawn = false;
    drawables.forEach(function (p) {
      if (!ballDrawn && ball.y - (ball.z * 0.55) < p.y) { ball.draw(ctx); ballDrawn = true; }
      p.draw(ctx);
    });
    if (!ballDrawn) ball.draw(ctx);
    window.SoccerUI.drawScoreboard(ctx, match);
    window.SoccerUI.drawControlsHint(ctx, controlled);
    window.SoccerUI.drawBanner(ctx, match);
    window.SoccerUI.drawFullTime(ctx, match);
    if (paused) window.SoccerUI.drawPaused(ctx);
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    if (!frozen) {
      renderT += dt;
      if (!paused) update(dt);
    }
    render();
  }

  // Boot
  match.start();
  refreshControlled();
  if (SCENE) setupScene(SCENE);
  requestAnimationFrame(loop);

  // Kait uji (dipakai skrip headless): baca status + simulasi deterministik
  window.__game = {
    match: match, ball: ball, players: players,
    state: function () {
      return {
        phase: match.phase, half: match.half, clock: match.clockText(),
        score: match.score.slice(), ball: { x: Math.round(ball.x), y: Math.round(ball.y), owner: ball.owner ? ball.owner.team + ':' + ball.owner.num : null },
        controlled: controlled ? controlled.num : null,
        shots: match.shots.slice(), passes: match.passes.slice()
      };
    },
    // Simulasikan N detik dengan langkah tetap (untuk uji headless)
    step: function (seconds) {
      var n = Math.round(seconds / 0.016), i;
      for (i = 0; i < n; i++) { renderT += 0.016; update(0.016); }
      return this.state();
    },
    shootNow: function () { if (controlled && ball.owner === controlled) { var g = goalTarget(0); return shootRisingBall(controlled, g.x, g.y); } return false; },
    passNow: function () { if (controlled && ball.owner === controlled) return passThroughBall(controlled, controlled.x + 150, controlled.y); return false; }
  };
})();
