// sound.js: tovushlar. Tashqi fayllar yo'q: hammasi WebAudio bilan "sintez" qilinadi.
// Brauzer birinchi tugma bosilishigacha tovushga ruxsat bermaydi, shuning uchun
// AudioContext unlock() chaqirilganda (birinchi tugma bosilganda) yaratiladi.
// M tugmasi tovushni o'chiradi/yoqadi (tanlov saqlanadi).
//
// O'yin hodisalari (game.events): hit, jump, net, point, win, ready, go, nav, select.
(function (root) {
  "use strict";
  var VB = (root.VB = root.VB || {});

  var STORAGE_KEY = "vb_muted";

  function createSound() {
    var AC = root.AudioContext || root.webkitAudioContext;
    var ctx = null;
    var master = null;
    var noiseBuf = null;
    var muted = false;

    try {
      muted = !!root.localStorage && root.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (e) {
      muted = false;
    }

    function makeNoiseBuffer() {
      var len = Math.floor(ctx.sampleRate * 0.5);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return buf;
    }

    // Birinchi foydalanuvchi harakatidan keyin chaqiriladi
    function unlock() {
      if (!AC) return;
      if (!ctx) {
        try {
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = 0.5;
          master.connect(ctx.destination);
          noiseBuf = makeNoiseBuffer();
        } catch (e) {
          ctx = null;
          return;
        }
      }
      if (ctx.state === "suspended") ctx.resume();
    }

    function ready() {
      return !!ctx && !muted;
    }

    // Oddiy nota: o = { type, vol, end (oxirgi chastota), delay }
    function tone(freq, dur, o) {
      if (!ready()) return;
      o = o || {};
      var t = ctx.currentTime + (o.delay || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = o.type || "sine";
      osc.frequency.setValueAtTime(freq, t);
      if (o.end) osc.frequency.exponentialRampToValueAtTime(o.end, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.vol || 0.3, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    // Shovqin: o = { filter, freq, vol, delay }
    function noise(dur, o) {
      if (!ready()) return;
      o = o || {};
      var t = ctx.currentTime + (o.delay || 0);
      var src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      var f = ctx.createBiquadFilter();
      f.type = o.filter || "lowpass";
      f.frequency.value = o.freq || 1000;
      var g = ctx.createGain();
      g.gain.setValueAtTime(o.vol || 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t);
      src.stop(t + dur + 0.03);
    }

    var effects = {
      // To'pga zarba: qisqa "pop" + zarba shovqini
      hit: function (e) {
        var base = e.side === "L" ? 210 : 250;
        tone(base, 0.09, { type: "triangle", vol: 0.45, end: base * 0.55 });
        noise(0.05, { filter: "bandpass", freq: 1800, vol: 0.25 });
      },
      jump: function () {
        tone(260, 0.12, { type: "sine", vol: 0.12, end: 520 });
      },
      // Setkaga tegdi: past, bo'g'iq "tarsillash"
      net: function () {
        noise(0.18, { filter: "lowpass", freq: 500, vol: 0.5 });
        tone(95, 0.18, { type: "triangle", vol: 0.35, end: 60 });
      },
      point: function (e) {
        if (e.reason === "ground") {
          // To'p yerga tushdi
          tone(130, 0.16, { type: "sine", vol: 0.5, end: 55 });
          noise(0.08, { filter: "lowpass", freq: 700, vol: 0.3 });
        } else if (e.reason === "touch") {
          // Ketma-ket 3-tegish xatosi
          tone(160, 0.22, { type: "square", vol: 0.16, end: 110 });
        }
        // Ochko olgan tomonga qisqa ikki notali signal
        tone(660, 0.12, { type: "triangle", vol: 0.25, delay: 0.16 });
        tone(880, 0.18, { type: "triangle", vol: 0.25, delay: 0.28 });
      },
      win: function () {
        var notes = [523, 659, 784, 1047];
        for (var i = 0; i < notes.length; i++) {
          tone(notes[i], 0.22, { type: "triangle", vol: 0.3, delay: 0.1 + i * 0.13 });
        }
        tone(1047, 0.5, { type: "sine", vol: 0.2, delay: 0.1 + notes.length * 0.13 });
      },
      ready: function () {
        tone(440, 0.1, { type: "sine", vol: 0.2 });
      },
      go: function () {
        tone(880, 0.16, { type: "sine", vol: 0.25 });
      },
      nav: function () {
        tone(520, 0.05, { type: "square", vol: 0.08 });
      },
      select: function () {
        tone(600, 0.08, { type: "square", vol: 0.1 });
        tone(900, 0.1, { type: "square", vol: 0.1, delay: 0.07 });
      },
    };

    function play(events) {
      if (!ready()) return;
      for (var i = 0; i < events.length; i++) {
        var fn = effects[events[i].type];
        if (fn) fn(events[i]);
      }
    }

    function toggleMute() {
      muted = !muted;
      try {
        if (root.localStorage) root.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
      } catch (e) {
        /* saqlab bo'lmasa ham o'yin davom etadi */
      }
      if (!muted) {
        unlock();
        effects.select();
      }
      return muted;
    }

    return {
      unlock: unlock,
      play: play,
      toggleMute: toggleMute,
      isMuted: function () {
        return muted;
      },
    };
  }

  VB.createSound = createSound;
})(typeof window !== "undefined" ? window : globalThis);
