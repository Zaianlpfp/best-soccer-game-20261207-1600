// players.js — pemain, tim, kontrol pemain, dan AI (rekan + lawan + kiper).
// Satu tugas: semua perilaku pemain di lapangan.
(function () {
  'use strict';
  var P = window.SoccerPitch.PITCH;

  var TEAMS = [
    { name: 'GARUDA MUDA', short: 'GRD', shirt: '#d21f2b', shorts: '#ffffff', socks: '#d21f2b', trim: '#ffd94d', dir: 1 },
    { name: 'KOMODO UNITED', short: 'KMD', shirt: '#0e7c7b', shorts: '#0b2f2e', socks: '#0e7c7b', trim: '#ffffff', dir: -1 }
  ];

  function Player(team, num, role, homeX, homeY) {
    this.team = team; this.num = num; this.role = role;
    this.homeX = homeX; this.homeY = homeY;
    this.x = homeX; this.y = homeY;
    this.vx = 0; this.vy = 0;
    this.speed = role === 'GK' ? 200 : 185;
    this.stamina = 100; this.sprinting = false;
    this.faceX = TEAMS[team].dir; this.faceY = 0; // team = nomor tim (0/1), bukan objek
    this.controlled = false;
    this.kickCd = 0; this.anim = Math.random() * 10;
    this.diving = false; this.diveAngle = 0; // pose kiper terkalahkan (adegan gol)
  }
  Player.prototype.reset = function (x, y) {
    this.x = x === undefined ? this.homeX : x;
    this.y = y === undefined ? this.homeY : y;
    this.vx = 0; this.vy = 0; this.stamina = 100; this.kickCd = 0;
  };
  Player.prototype.moveToward = function (tx, ty, dt, mult) {
    var dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
    if (d < 2) { this.vx *= 0.8; this.vy *= 0.8; return; }
    var sp = this.speed * (mult || 1);
    if (this.sprinting && this.stamina > 0) sp *= 1.45;
    this.vx = dx / d * sp; this.vy = dy / d * sp;
    this.faceX = dx / d; this.faceY = dy / d;
  };
  Player.prototype.update = function (dt, ball) {
    this.anim += dt * (Math.hypot(this.vx, this.vy) > 20 ? 10 : 3);
    if (this.kickCd > 0) this.kickCd -= dt;
    if (this.sprinting && Math.hypot(this.vx, this.vy) > 30) {
      this.stamina = Math.max(0, this.stamina - 26 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 14 * dt);
    }
    this.x += this.vx * dt; this.y += this.vy * dt;
    // Tetap di dalam lapangan (pemain tidak boleh masuk ke dalam gawang/jaring)
    this.x = Math.max(P.x, Math.min(P.right, this.x));
    this.y = Math.max(P.top - 8, Math.min(P.bottom + 8, this.y));
    // Bola menempel di kaki pemilik
    if (ball.owner === this) {
      ball.x = this.x + this.faceX * 16;
      ball.y = this.y + this.faceY * 16;
      ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
    }
  };
  // Kiper terkalahkan: terbaring miring di tanah setelah diving save gagal.
  // v3: v2 menaruh kiper BERDIRI di adegan gol, jadi "kiper terkalahkan"
  // tidak terbaca sama sekali di screenshot. Pose ini hanya dipakai di
  // adegan gol (setupScene 'goal' mengeset p.diving = true).
  function drawDivingKeeper(ctx, p, t) {
    ctx.save();
    ctx.translate(p.x, p.y + 10);
    ctx.rotate(p.diveAngle || -1.15);
    // Badan horizontal (kostum + nomor tetap terbaca)
    ctx.fillStyle = t.shirt;
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = t.trim; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), 0, 0.5);
    // Kepala di ujung badan + sarung tangan terulur
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath(); ctx.arc(25, -3, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(25, -5, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(30, 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  Player.prototype.draw = function (ctx) {
    var t = TEAMS[this.team];
    var bob = Math.sin(this.anim) * (Math.hypot(this.vx, this.vy) > 20 ? 2 : 0.6);
    // Bayangan
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 17, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (this.diving) { drawDivingKeeper(ctx, this, t); return; }
    var cy = this.y + bob * 0.4;
    // Kaki (dua titik kecil, bergantian saat lari)
    var step = Math.sin(this.anim) * 6;
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(this.x - 6 + step * 0.4, this.y + 16, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(this.x + 6 - step * 0.4, this.y + 16, 3.5, 0, Math.PI * 2); ctx.fill();
    // Badan (kostum)
    ctx.fillStyle = t.shirt;
    ctx.beginPath(); ctx.arc(this.x, cy, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = t.trim; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(this.x, cy, 17, 0, Math.PI * 2); ctx.stroke();
    // Nomor punggung
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px Verdana'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(this.num), this.x, cy + 0.5);
    // Kepala
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath(); ctx.arc(this.x, cy - 20, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(this.x, cy - 22, 9.5, Math.PI, 0); ctx.fill();
    // Cincin pemain yang dikontrol
    if (this.controlled) {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.x, this.y + 2, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.moveTo(this.x, this.y - 40); ctx.lineTo(this.x - 6, this.y - 52); ctx.lineTo(this.x + 6, this.y - 52);
      ctx.closePath(); ctx.fill();
    }
    // Bar stamina kecil di atas pemain yang dikontrol / saat sprint
    if (this.controlled) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(this.x - 20, this.y - 60, 40, 5);
      ctx.fillStyle = this.stamina > 30 ? '#7dff6a' : '#ff5a4d';
      ctx.fillRect(this.x - 19, this.y - 59, 38 * this.stamina / 100, 3);
    }
  };

  // Formasi 5v5 (relatif terhadap gawang sendiri). dir=+1 menyerang ke kanan.
  function formation(team, half) {
    var dir = TEAMS[team].dir;
    var gx = dir > 0 ? P.x : P.right;
    var ax = function (d) { return gx + dir * d; };
    return [
      { role: 'GK', num: 1, x: ax(26), y: P.cy },
      { role: 'DF', num: 2, x: ax(150), y: P.cy - 130 },
      { role: 'DF', num: 3, x: ax(150), y: P.cy + 130 },
      { role: 'MF', num: 8, x: ax(300), y: P.cy },
      { role: 'FW', num: 9, x: ax(430), y: P.cy }
    ];
  }

  function makeTeams() {
    var all = [];
    [0, 1].forEach(function (team) {
      formation(team).forEach(function (f) {
        all.push(new Player(team, f.num, f.role, f.x, f.y));
      });
    });
    return all;
  }

  // --- AI ---
  // Rekan tanpa bola: jaga posisi formasi yang bergeser mengikuti bola.
  function teammateAI(p, ball, dt) {
    var shift = (ball.x - P.cx) * 0.35;
    var tx = p.homeX + shift * TEAMS[p.team].dir;
    var ty = p.homeY + (ball.y - P.cy) * 0.25;
    // Lari tanpa bola: penyerang maju saat tim menguasai bola
    if (ball.owner && ball.owner.team === p.team && (p.role === 'FW' || p.role === 'MF')) {
      var run = offBallRun(p, ball);
      tx = run.x; ty = run.y;
    }
    p.moveToward(tx, ty, dt, 0.75);
  }
  // Lari tanpa bola ke ruang kosong di depan (membuka jalur operan).
  function offBallRun(p, ball) {
    return {
      x: p.homeX + (ball.x - P.cx) * 0.35 * TEAMS[p.team].dir + TEAMS[p.team].dir * 90,
      y: p.homeY + (ball.y - P.cy) * 0.25
    };
  }
  // Lawan: pemain terdekat mengejar bola (pressing), sisanya jaga zona.
  function opponentAI(p, ball, players, dt) {
    if (p.role === 'GK') {
      var gx = TEAMS[p.team].dir > 0 ? P.x + 26 : P.right - 26;
      var gy = P.cy + Math.max(-44, Math.min(44, (ball.y - P.cy) * 0.45));
      p.moveToward(gx, gy, dt, 0.9);
      return;
    }
    var nearest = null, nd = 1e9, i, q;
    for (i = 0; i < players.length; i++) {
      q = players[i];
      if (q.team !== p.team || q.role === 'GK') continue;
      var d = Math.hypot(q.x - ball.x, q.y - ball.y);
      if (d < nd) { nd = d; nearest = q; }
    }
    if (nearest === p) {
      pressBallCarrier(p, ball, dt);
    } else {
      // Jaga zona antara bola dan gawang sendiri
      var gx3 = TEAMS[p.team].dir > 0 ? P.x : P.right;
      var mx = (ball.x + gx3) / 2, my = (ball.y + P.cy) / 2;
      var tx = p.homeX * 0.4 + mx * 0.6, ty = p.homeY * 0.4 + my * 0.6;
      p.moveToward(tx, ty, dt, 0.8);
    }
  }
  // Pressing: penekan terdekat kejar pembawa bola langsung (bukan titik di
  // depannya — kalau tidak, penekan berhenti 30px sebelum bola dan tak pernah
  // merebut).
  function pressBallCarrier(p, ball, dt) {
    p.moveToward(ball.x, ball.y, dt, 1.0);
  }
  // Kiper tim pemain (saat lawan menyerang)
  function keeperAI(p, ball, dt) {
    var gx = TEAMS[p.team].dir > 0 ? P.x + 26 : P.right - 26;
    if (keeperDive(p, ball, dt)) return;
    var gy = P.cy + Math.max(-44, Math.min(44, (ball.y - P.cy) * 0.45));
    p.moveToward(gx, gy, dt, 0.95);
  }
  // Kiper keluar memotong bola lepas yang melaju ke gawang (diving save).
  function keeperDive(p, ball, dt) {
    var gx = TEAMS[p.team].dir > 0 ? P.x + 26 : P.right - 26;
    if (!ball.owner && Math.abs(ball.y - P.cy) < 90) {
      var towardGoal = (TEAMS[p.team].dir > 0 && ball.vx < -80) || (TEAMS[p.team].dir < 0 && ball.vx > 80);
      if (towardGoal && Math.abs(ball.x - gx) < 260) {
        p.moveToward(ball.x, ball.y, dt, 1.05);
        return true;
      }
    }
    return false;
  }

  window.SoccerPlayers = {
    TEAMS: TEAMS, Player: Player, makeTeams: makeTeams,
    teammateAI: teammateAI, opponentAI: opponentAI, keeperAI: keeperAI
  };
})();
