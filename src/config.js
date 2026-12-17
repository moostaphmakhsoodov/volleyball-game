// config.js: o'yinning barcha sozlanadigan sonlari.
// Qiymatlar "Логика" faylining 6.11 qismiga asoslangan (Pikachu Volleyball
// qiymatlari + bizning tasdiqlangan qoidalar).
// Koordinatalar: x chapdan o'ngga, y tepadan PASTGA o'sadi.
(function (root) {
  "use strict";
  var VB = (root.VB = root.VB || {});

  VB.config = {
    // ---- Maydon (mantiqiy piksellar) ----
    GROUND_WIDTH: 432,
    GROUND_HEIGHT: 304,
    FLOOR_Y: 276, // zamin chizig'i (o'yinchi oyog'i va to'p shu yerga tegadi)

    // ---- Setka ----
    NET_X: 216,
    NET_WIDTH: 10,
    NET_TOP_Y: 196, // setkaning eng yuqori nuqtasi (y pastga o'sadi)

    // ---- To'p ----
    BALL_RADIUS: 20,
    BALL_GROUND_Y: 256, // to'p markazi yerga tekkan paytdagi y (FLOOR_Y - radius)
    GRAVITY: 1, // har kadrda yVelocity ga qo'shiladi
    HIT_MIN_UP_SPEED: 15, // zarbadan keyin yuqoriga kamida shuncha tezlik
    HIT_X_DIVISOR: 3, // xVelocity = floor(|dx| / 3)
    SERVE_X: { L: 56, R: 376 }, // xizmat paytida to'p paydo bo'ladigan joy
    SERVE_Y: 24, // to'p ekranda to'liq ko'rinib tursin (Pikachu da 0)

    // ---- O'yinchi ----
    PLAYER_HALF: 32, // zarba to'rtburchagining yarim o'lchami (64 x 64)
    PLAYER_GROUND_Y: 244, // o'yinchi markazining yerdagi y si
    PLAYER_SPEED: 6,
    JUMP_VELOCITY: -16,
    PLAYER_MIN_X: { L: 32, R: 253 }, // setkaga (NET_X +- 5) tegmaydigan chegara
    PLAYER_MAX_X: { L: 179, R: 400 },
    PLAYER_START_X: { L: 56, R: 376 },

    // ---- Qoidalar (tasdiqlangan) ----
    WIN_SCORE: 15,
    WIN_BY: 2,
    TOUCH_LIMIT: 3, // ketma-ket 3-tegish xato
    FIRST_SERVE: "L", // birinchi xizmat chap tarafda, keyin navbat bilan

    // ---- Rejimlar (menyu) ----
    // ai: null = ikki kishi; aks holda kompyuter qiyinligi ("easy" | "medium" | "hard")
    AI_SIDE: "R", // kompyuter o'ng tarafda o'ynaydi
    MENU_ITEMS: [
      { label: "2 o'yinchi", ai: null },
      { label: "Kompyuterga qarshi: oson", ai: "easy" },
      { label: "Kompyuterga qarshi: o'rta", ai: "medium" },
      { label: "Kompyuterga qarshi: qiyin", ai: "hard" },
    ],

    // ---- Vaqt (mantiq kadrlarida) ----
    LOGIC_FPS: 25,
    READY_FRAMES: 30,
    POINT_FRAMES: 50,
    GAME_OVER_LOCK_FRAMES: 25,
  };
})(typeof window !== "undefined" ? window : globalThis);
