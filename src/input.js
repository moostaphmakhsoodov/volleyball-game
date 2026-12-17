// input.js: klaviatura. e.code ishlatiladi, shuning uchun klaviatura tili
// (lotin yoki kirill) ahamiyatga ega emas.
//   1-o'yinchi (chap):  A / D / W
//   2-o'yinchi (o'ng):  <- / -> / ^
//   Menyuda: ^ / v tanlash, Enter yoki Space boshlash, 1-4 darhol boshlash
//   P: pauza, Esc: menyu, M: tovushni o'chirish/yoqish
(function (root) {
  "use strict";
  var VB = (root.VB = root.VB || {});

  function createInput(target) {
    var down = {};
    var pressed = { start: false, pause: false, menu: false, mute: false, nav: 0, pick: 0 };
    var DIGITS = {
      Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4,
      Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4,
    };

    var BLOCK = {
      ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1, Enter: 1,
    };

    function onKeyDown(e) {
      if (BLOCK[e.code]) e.preventDefault(); // sahifa aylanib ketmasin
      if (!down[e.code] && !e.repeat) {
        if (e.code === "Enter" || e.code === "Space") pressed.start = true;
        if (e.code === "KeyP") pressed.pause = true;
        if (e.code === "Escape") pressed.menu = true;
        if (e.code === "KeyM") pressed.mute = true;
        if (e.code === "ArrowUp") pressed.nav = -1;
        if (e.code === "ArrowDown") pressed.nav = 1;
        if (DIGITS[e.code]) pressed.pick = DIGITS[e.code];
      }
      down[e.code] = true;
    }
    function onKeyUp(e) {
      down[e.code] = false;
    }
    function onBlur() {
      down = {};
    }

    target.addEventListener("keydown", onKeyDown);
    target.addEventListener("keyup", onKeyUp);
    target.addEventListener("blur", onBlur);

    return {
      left: function () {
        return { left: !!down.KeyA, right: !!down.KeyD, jump: !!down.KeyW };
      },
      right: function () {
        return { left: !!down.ArrowLeft, right: !!down.ArrowRight, jump: !!down.ArrowUp };
      },
      // Bir marta bosilgan tugmalar (o'qilgandan keyin tozalanadi)
      takeActions: function () {
        var a = {
          start: pressed.start, pause: pressed.pause, menu: pressed.menu,
          mute: pressed.mute, nav: pressed.nav, pick: pressed.pick,
        };
        pressed.start = pressed.pause = pressed.menu = pressed.mute = false;
        pressed.nav = pressed.pick = 0;
        return a;
      },
      clear: onBlur,
    };
  }

  VB.createInput = createInput;
})(typeof window !== "undefined" ? window : globalThis);
