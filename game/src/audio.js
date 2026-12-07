// audio.js — suara sintetis WebAudio saja (peluit, tendangan, sorakan).
// Satu tugas: semua bunyi game, tanpa file audio.
(function () {
  'use strict';
  var ctx = null, enabled = true;
  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled) return;
    var a = ac(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.15, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    o.start(); o.stop(a.currentTime + dur);
  }
  function noise(dur, vol, filterFreq) {
    if (!enabled) return;
    var a = ac(); if (!a) return;
    var len = Math.floor(a.sampleRate * dur);
    var buf = a.createBuffer(1, len, a.sampleRate);
    var d = buf.getChannelData(0), i;
    for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = a.createBufferSource(); src.buffer = buf;
    var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq || 900; f.Q.value = 0.6;
    var g = a.createGain(); g.gain.value = vol || 0.25;
    src.connect(f); f.connect(g); g.connect(a.destination);
    src.start();
  }
  var Sfx = {
    kick: function (power) { tone(160 + power * 120, 0.09, 'triangle', 0.22, 60); noise(0.06, 0.12, 500); },
    pass: function () { tone(300, 0.06, 'sine', 0.12, 180); },
    bounce: function () { tone(120, 0.05, 'square', 0.06, 80); },
    whistle: function (times) {
      var i;
      for (i = 0; i < (times || 1); i++) {
        setTimeout(function () { tone(2200, 0.28, 'square', 0.07); tone(2350, 0.28, 'square', 0.05); }, i * 320);
      }
    },
    cheer: function () { noise(1.6, 0.35, 1000); noise(1.2, 0.2, 1600); tone(523, 0.5, 'sine', 0.06, 784); },
    goal: function () { Sfx.cheer(); setTimeout(function () { tone(660, 0.3, 'sine', 0.1, 880); }, 150); }
  };
  // Aktifkan audio saat interaksi pertama (kebijakan browser).
  document.addEventListener('pointerdown', function () { ac(); }, { once: true });
  document.addEventListener('keydown', function () { ac(); }, { once: true });

  window.SoccerAudio = Sfx;
})();
