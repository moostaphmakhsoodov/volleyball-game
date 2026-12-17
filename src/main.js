// main.js: o'yin sikli. Mantiq qat'iy tezlikda (LOGIC_FPS), chizish esa
// brauzer imkon qadar tez (requestAnimationFrame), harakat silliq ko'rinishi
// uchun kadrlar orasida interpolyatsiya qilinadi.
(function () {
  "use strict";
  var VB = window.VB;
  var C = VB.config;

  var canvas = document.getElementById("game");
  var game = VB.createGame();
  var input = VB.createInput(window);
  var renderer = VB.createRenderer(canvas);
  var sound = VB.createSound();

  // Brauzer tovushga faqat foydalanuvchi harakatidan keyin ruxsat beradi
  window.addEventListener("keydown", sound.unlock);
  window.addEventListener("pointerdown", sound.unlock);

  // Kompyuter o'yinchi (tanlangan rejimga qarab yaratiladi)
  var ai = null;
  var aiLevel = null;
  function sideInput(side) {
    if (game.aiLevel && side === C.AI_SIDE) {
      if (aiLevel !== game.aiLevel) {
        ai = VB.createAI(game.aiLevel);
        aiLevel = game.aiLevel;
      }
      return ai.decide(game, side);
    }
    return side === "L" ? input.left() : input.right();
  }

  var STEP_MS = 1000 / C.LOGIC_FPS;
  var MAX_FRAME_MS = 200; // uzoq kechikishdan keyin yangilashlar to'planib ketmasin
  var last = performance.now();
  var acc = 0;

  function frame(now) {
    acc += Math.min(now - last, MAX_FRAME_MS);
    last = now;

    while (acc >= STEP_MS) {
      var actions = input.takeActions();
      if (actions.mute) sound.toggleMute();
      game.step(sideInput("L"), sideInput("R"), actions);
      sound.play(game.events);
      acc -= STEP_MS;
    }

    // Pauza yoki menyuda interpolyatsiya kerak emas
    var alpha = game.paused || game.phase === "MENU" || game.phase === "GAME_OVER" ? 1 : acc / STEP_MS;
    renderer.draw(game, alpha, { muted: sound.isMuted() });
    requestAnimationFrame(frame);
  }

  document.addEventListener("visibilitychange", function () {
    last = performance.now();
    input.clear();
  });

  // Sinash va keyingi ishlar uchun (masalan, AI) tashqaridan kirish
  window.__game = game;
  window.__sound = sound;

  requestAnimationFrame(frame);
})();
