// ai.js: kompyuter o'yinchi. Faqat o'yin holatini O'QIYDI va kiritish
// ({ left, right, jump }) qaytaradi, shuning uchun fizika va qoidalar o'zgarmaydi.
//
// Asosiy g'oya (Pikachu Volleyball AI siga o'xshash, lekin bizning qoidalarga moslangan):
//   1. To'pning kelajakdagi yo'lini fizika bilan hisoblaydi (to'p tegish
//      balandligiga tushadigan joy va vaqt).
//   2. To'pga qayerdan tegsa, to'p setkaga tegmay raqib tarafiga o'tishini
//      har xil variantlar uchun sinab ko'radi (zarba yo'nalishi to'p va
//      o'yinchi orasidagi masofaga bog'liq).
//   3. Agar to'pni darhol raqib tarafiga o'tkazib bo'lmasa (masalan, to'p
//      burchakda), 2-tegishdan foydalanadi: avval to'pni o'z tarafida
//      qulay joyga ko'taradi, keyin uni o'tkazadi. (3-tegish xato, shuning
//      uchun ko'pi bilan 2 ta teginadi.)
//   4. Eng yaxshi variantga yuradi. Qiyinlik darajasi xatolar bilan sozlanadi.
// Kompyuter faqat yerdan zarba beradi (sakramaydi).
(function (root) {
  "use strict";
  var VB = (root.VB = root.VB || {});
  var C = VB.config;
  var P = VB.physics;

  var NONE = { left: false, right: false, jump: false };

  // replan: necha kadrda bir marta qayta hisoblaydi
  // noise: nishon joydagi tasodifiy xato (piksel)
  // moveProb: har kadrda harakat qilish ehtimoli (sekinlik)
  // pick: variantni tanlash usuli
  var LEVELS = {
    easy: { replan: 10, noise: 24, moveProb: 0.7, pick: "random" },
    medium: { replan: 4, noise: 10, moveProb: 0.95, pick: "top3" },
    hard: { replan: 1, noise: 2, moveProb: 1, pick: "best" },
  };

  var HIT_Y = C.PLAYER_GROUND_Y - C.PLAYER_HALF; // to'p shu balandlikdan pastga tushsa, yerdagi o'yinchiga tegadi
  var HOME_X = { L: 108, R: 324 };
  var MAX_DX = C.PLAYER_HALF; // zarba to'rtburchagi chegarasi

  function cloneBall(b) {
    return { x: b.x, y: b.y, vx: b.vx, vy: b.vy, prevX: b.x, prevY: b.y, angle: 0 };
  }

  function isMySide(x, side) {
    return side === "R" ? x > C.NET_X : x < C.NET_X;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  // To'p keyingi marta yerdagi o'yinchi to'rtburchagiga qachon va qayerda tushadi.
  // Qaytaradi: { t, x, y, vx, vy } (mening tarafimda), { other: true } (raqib
  // tarafida) yoki null (rozigrysh o'zi tugaydi: setka yoki yer).
  function predictContact(ball, side) {
    var b = cloneBall(ball);
    for (var t = 0; t < 400; t++) {
      if (b.y >= HIT_Y && b.vy > 0) {
        if (isMySide(b.x, side)) return { t: t, x: b.x, y: b.y, vx: b.vx, vy: b.vy };
        return { other: true };
      }
      var landed = P.stepBall(b, C);
      if (P.ballTouchesNet(b, C) || landed) return null;
    }
    return null;
  }

  // Zarbadan keyingi to'pni (b) raqib tarafiga tushguncha kuzatadi.
  // Setkaga tegsa yoki noto'g'ri tarafga tushsa null, aks holda tushish x i.
  function landingAfterHit(b, side) {
    for (var i = 0; i < 400; i++) {
      var landed = P.stepBall(b, C);
      if (P.ballTouchesNet(b, C)) return null;
      if (landed) {
        var okSide = side === "R" ? b.x < C.NET_X - 12 : b.x > C.NET_X + 12;
        return okSide ? b.x : null;
      }
    }
    return null;
  }

  // dxAbs masofadan, raqib tomonga zarba berilsa, to'p qayerga tushadi? Setkaga tegsa null.
  function evaluateHit(contact, dxAbs, side) {
    var dir = side === "R" ? -1 : 1; // zarba shu tomonga yo'naltirilishi kerak
    var b = cloneBall(contact);
    // applyHit faqat ball.x - player.x ni ishlatadi
    P.applyHit(b, { x: contact.x - dir * dxAbs }, C, function () {
      return 0.5;
    });
    return landingAfterHit(b, side);
  }

  // Xuddi shu, lekin qo'shni masofalar (+-2) ham to'g'ri bo'lsa. Kichik xatoga chidamli.
  function evaluateHitRobust(contact, dxAbs, side) {
    var land = evaluateHit(contact, dxAbs, side);
    if (land === null) return null;
    var around = [-2, 2];
    for (var i = 0; i < around.length; i++) {
      var d = dxAbs + around[i];
      if (d < 1 || d > MAX_DX) continue;
      if (evaluateHit(contact, d, side) === null) return null;
    }
    return land;
  }

  // To'g'ri zarba variantlari ro'yxati: [{ tx, landX, ... }]
  function directOptions(contact, side, me, opp) {
    var dir = side === "R" ? -1 : 1;
    var minX = C.PLAYER_MIN_X[side];
    var maxX = C.PLAYER_MAX_X[side];
    var reach = C.PLAYER_SPEED * (contact.t + 1) + 2;
    var options = [];
    for (var dxAbs = 4; dxAbs <= MAX_DX; dxAbs += 2) {
      var tx = contact.x - dir * dxAbs; // zarba paytida o'yinchi turishi kerak bo'lgan x
      if (tx < minX || tx > maxX) continue;
      var landX = evaluateHit(contact, dxAbs, side);
      if (landX === null) continue;
      options.push({
        tx: tx,
        landX: landX,
        robust: evaluateHitRobust(contact, dxAbs, side) !== null,
        reachable: Math.abs(tx - me.x) <= reach,
        score: Math.abs(landX - opp.x), // raqibdan qancha uzoqqa tushadi
        dist: Math.abs(tx - me.x),
      });
    }
    return options;
  }

  // 2-tegish rejasi: to'pni o'z tarafimda qulay joyga ko'tarish, so'ng uni o'tkazish.
  // dx (ishorali): zarba paytida to'p.x - o'yinchi.x
  function setupOptions(contact, side, me) {
    var dir = side === "R" ? -1 : 1;
    var minX = C.PLAYER_MIN_X[side];
    var maxX = C.PLAYER_MAX_X[side];
    var reach = C.PLAYER_SPEED * (contact.t + 1) + 2;
    var out = [];
    for (var dx = -MAX_DX; dx <= MAX_DX; dx += 4) {
      var tx = contact.x - dx;
      if (tx < minX || tx > maxX) continue;
      if (Math.abs(tx - me.x) > reach) continue;

      var b = cloneBall(contact);
      P.applyHit(b, { x: contact.x - dx }, C, function () {
        return 0.5;
      });
      var c2 = predictContact(b, side);
      if (!c2 || c2.other) continue;

      // 2-tegishda to'pni o'tkazib bo'ladimi? (yetib borish ham tekshiriladi)
      var n = 0;
      var reach2 = C.PLAYER_SPEED * (c2.t + 1) + 2;
      for (var d2 = 4; d2 <= MAX_DX; d2 += 2) {
        var tx2 = c2.x - dir * d2;
        if (tx2 < minX || tx2 > maxX) continue;
        if (Math.abs(tx2 - tx) > reach2) continue;
        if (evaluateHitRobust(c2, d2, side) !== null) n++;
      }
      if (n === 0) continue;
      out.push({ tx: tx, score: n * 2 - Math.abs(c2.x - HOME_X[side]) / 10 });
    }
    return out;
  }

  function createAI(level, rand) {
    var cfg = LEVELS[level] || LEVELS.medium;
    rand = rand || Math.random;

    var frame = 0;
    var target = null;
    var noise = 0;
    var signature = "";

    // O'yinchi uchun eng yaxshi turish joyini topadi (yoki null).
    function plan(g, side) {
      var me = g.players[side];
      var opp = g.players[side === "R" ? "L" : "R"];
      var contact = predictContact(g.ball, side);
      if (!contact || contact.other) return null;

      var dir = side === "R" ? -1 : 1;
      var minX = C.PLAYER_MIN_X[side];
      var maxX = C.PLAYER_MAX_X[side];

      var options = directOptions(contact, side, me, opp);
      var reachable = options.filter(function (o) {
        return o.reachable;
      });
      var robust = reachable.filter(function (o) {
        return o.robust;
      });
      if (robust.length > 0) reachable = robust;

      if (reachable.length > 0) {
        if (cfg.pick === "random") {
          return reachable[Math.floor(rand() * reachable.length)].tx;
        }
        reachable.sort(function (a, b) {
          return b.score - a.score;
        });
        if (cfg.pick === "top3") {
          return reachable[Math.floor(rand() * Math.min(3, reachable.length))].tx;
        }
        return reachable[0].tx;
      }

      // To'g'ri o'tkazib bo'lmaydi: avval to'pni qulay joyga ko'taramiz (2-tegish)
      var setups = setupOptions(contact, side, me);
      if (setups.length > 0) {
        setups.sort(function (a, b) {
          return b.score - a.score;
        });
        return setups[0].tx;
      }

      if (options.length > 0) {
        // Yetib bo'lmaydi: eng yaqin to'g'ri variantga intilamiz
        options.sort(function (a, b) {
          return a.dist - b.dist;
        });
        return options[0].tx;
      }
      // Hech qaysi variant yo'q: to'p tagida turamiz (kamida tegamiz)
      return clamp(contact.x - dir * 14, minX, maxX);
    }

    function decide(g, side) {
      if (g.phase !== "READY" && g.phase !== "PLAYING") return NONE;
      var me = g.players[side];
      frame += 1;

      // Yangi tegish yoki yangi rozigrysh: yangi tasodifiy xato va qayta hisoblash
      var sig = g.phase + ":" + g.lastTouchSide + ":" + g.touchCount + ":" + g.serveSide;
      var replanNow = sig !== signature;
      if (replanNow) {
        signature = sig;
        noise = (rand() * 2 - 1) * cfg.noise;
      }

      if (target === null || replanNow || frame % cfg.replan === 0) {
        var t = plan(g, side);
        target = t === null ? HOME_X[side] : clamp(t + noise, C.PLAYER_MIN_X[side], C.PLAYER_MAX_X[side]);
      }

      var d = target - me.x;
      if (Math.abs(d) <= 4 || rand() > cfg.moveProb) return NONE;
      return { left: d < 0, right: d > 0, jump: false };
    }

    return { decide: decide, level: level };
  }

  VB.createAI = createAI;
  VB.AI_LEVELS = LEVELS;
  VB.AI_internal = { predictContact: predictContact, evaluateHit: evaluateHit }; // sinash uchun
})(typeof window !== "undefined" ? window : globalThis);
