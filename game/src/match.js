// match.js — jam pertandingan, skor, babak, gol, kickoff, FULL-TIME.
// Satu tugas: aturan & status pertandingan saja.
(function () {
  'use strict';
  var P = window.SoccerPitch.PITCH;

  var HALF_LEN = 120; // detik per babak (2 x 2 menit)

  function Match(players, ball) {
    this.players = players; this.ball = ball;
    this.halfLen = HALF_LEN; // bisa di-override (?half= di main.js, untuk uji)
    this.score = [0, 0];
    this.half = 1;
    this.clock = this.halfLen;      // hitung mundur dalam babak
    this.elapsed = 0;           // total detik berjalan
    this.phase = 'kickoff';     // kickoff | play | goal | halftime | fulltime
    this.phaseT = 0;
    this.goalScorer = -1;
    this.lastGoalText = '';
    this.shots = [0, 0];
    this.passes = [0, 0];
    this.banner = '';
  }
  Match.prototype.kickoffPositions = function (teamWithBall) {
    var i, p;
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      p.reset();
    }
    // Tim yang kickoff: penyerang di lingkaran tengah; penyerang lawan
    // dimundurkan supaya tidak langsung merebut bola saat kick-off.
    var fw = null, oppFw = null;
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      if (p.team === teamWithBall && p.role === 'FW') fw = p;
      if (p.team !== teamWithBall && p.role === 'FW') oppFw = p;
    }
    if (fw) { fw.x = P.cx - 20 * (teamWithBall === 0 ? 1 : -1); fw.y = P.cy; }
    if (oppFw) { oppFw.x = P.cx + 150 * (teamWithBall === 0 ? 1 : -1); oppFw.y = P.cy + 70; }
    this.ball.reset(P.cx, P.cy);
    var owner = fw;
    this.ball.owner = owner;
    this.ball.lastTouch = owner;
  };
  Match.prototype.start = function () {
    this.score = [0, 0]; this.half = 1; this.clock = this.halfLen; this.elapsed = 0;
    this.shots = [0, 0]; this.passes = [0, 0];
    this.kickoffPositions(0);
    this.phase = 'kickoff'; this.phaseT = 0;
    this.banner = 'KICK-OFF — BABAK 1';
  };
  Match.prototype.goal = function (team) {
    this.score[team]++;
    this.goalScorer = team;
    this.phase = 'goal'; this.phaseT = 0;
    this.lastGoalText = 'GOL! ' + window.SoccerPlayers.TEAMS[team].name;
    this.banner = 'GOOOL! ' + window.SoccerPlayers.TEAMS[team].name + ' CETAK GOL!';
    window.SoccerAudio.goal();
    var gx = team === 0 ? P.right : P.x;
    window.SoccerCrowd.burst(gx, P.cy, 160);
    window.SoccerCrowd.burst(P.cx, P.cy - 100, 80);
  };
  Match.prototype.update = function (dt) {
    this.phaseT += dt;
    if (this.phase === 'kickoff' && this.phaseT > 1.2) {
      this.phase = 'play'; this.phaseT = 0; this.banner = '';
      window.SoccerAudio.whistle(1);
    } else if (this.phase === 'goal' && this.phaseT > 2.6) {
      this.kickoffPositions(1 - this.goalScorer); // tim kebobolan kickoff
      this.phase = 'kickoff'; this.phaseT = 0;
      this.banner = 'KICK-OFF';
    } else if (this.phase === 'halftime' && this.phaseT > 2.5) {
      this.half = 2; this.clock = this.halfLen;
      this.kickoffPositions(1);
      this.phase = 'kickoff'; this.phaseT = 0;
      this.banner = 'BABAK 2 DIMULAI';
      window.SoccerAudio.whistle(1);
    }
    if (this.phase !== 'play') return;
    this.clock -= dt; this.elapsed += dt;
    if (this.clock <= 0) {
      this.clock = 0;
      if (this.half === 1) {
        this.phase = 'halftime'; this.phaseT = 0;
        this.banner = 'HALF-TIME';
        window.SoccerAudio.whistle(2);
      } else {
        this.phase = 'fulltime'; this.phaseT = 0;
        this.banner = 'FULL-TIME';
        window.SoccerAudio.whistle(3);
      }
      return;
    }
    // Deteksi gol
    var g = window.SoccerPitch.goalCrossed(this.ball.x, this.ball.y);
    if (g !== 0) {
      // g=+1: bola masuk gawang kanan -> tim 0 (menyerang kanan) cetak gol
      this.goal(g > 0 ? 0 : 1);
    }
  };
  Match.prototype.clockText = function () {
    var t = Math.max(0, Math.ceil(this.clock));
    var m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  };
  Match.prototype.excitement = function () {
    if (this.phase === 'goal') return Math.max(0, 1 - this.phaseT / 2.6);
    if (this.phase === 'fulltime') return 0.7;
    return 0;
  };
  Match.prototype.statusLine = function () {
    if (this.phase === 'fulltime') {
      if (this.score[0] > this.score[1]) return 'GARUDA MUDA MENANG!';
      if (this.score[1] > this.score[0]) return 'KOMODO UNITED MENANG!';
      return 'HASIL IMBANG!';
    }
    if (this.phase === 'goal') return this.lastGoalText;
    if (this.phase === 'halftime') return 'JEDA BABAK — SKOR ' + this.score[0] + ' - ' + this.score[1];
    return 'BABAK ' + this.half + ' — ' + this.clockText();
  };

  window.SoccerMatch = Match;
})();
