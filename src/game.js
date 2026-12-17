// game.js: qoidalar va holatlar mashinasi (controller).
// DOM bilan ishlamaydi: kiritish tashqaridan beriladi, shuning uchun Node'da
// ham sinab ko'rish mumkin.
//
// Holatlar: MENU -> READY -> PLAYING -> POINT -> READY ... -> GAME_OVER
(function (root) {
  "use strict";
  var VB = (root.VB = root.VB || {});
  var C = VB.config;
  var P = VB.physics;

  var LEFT = "L";
  var RIGHT = "R";
  function opposite(side) {
    return side === LEFT ? RIGHT : LEFT;
  }
  var SIDE_NAME = { L: "Chap", R: "O'ng" };

  var NO_INPUT = { left: false, right: false, jump: false };

  function createGame(options) {
    options = options || {};
    var rand = options.rand || Math.random;

    var g = {
      phase: "MENU",
      paused: false,
      timer: 0,

      score: { L: 0, R: 0 },
      serveSide: C.FIRST_SERVE,

      // Rozigrysh holati
      lastTouchSide: null, // to'pga oxirgi tekkan taraf
      touchCount: 0, // shu tarafning ketma-ket tegishlari

      ball: P.createBall(),
      players: { L: P.createPlayer(LEFT, C), R: P.createPlayer(RIGHT, C) },

      menuIndex: 0, // menyudagi tanlangan rejim
      aiLevel: null, // null = ikki kishi, yoki "easy" | "medium" | "hard"

      winner: null,
      lastPointSide: null,
      pointReason: null, // "ground" | "net" | "touch" | "serve"
      message: "",
      subMessage: "",

      // Bir kadrda yuz bergan hodisalar (tovush va effektlar uchun)
      events: [],
    };

    function setupRally() {
      P.placeBallForServe(g.ball, g.serveSide, C);
      P.resetPlayer(g.players.L, C);
      P.resetPlayer(g.players.R, C);
      g.lastTouchSide = null;
      g.touchCount = 0;
    }

    // Tomon nomi (kompyuter o'ynasa, "Kompyuter")
    function nameOf(side) {
      if (g.aiLevel && side === C.AI_SIDE) return "Kompyuter";
      return SIDE_NAME[side];
    }

    function startGame() {
      g.events.push({ type: "select" });
      g.aiLevel = C.MENU_ITEMS[g.menuIndex].ai;
      g.score.L = 0;
      g.score.R = 0;
      g.winner = null;
      g.lastPointSide = null;
      g.pointReason = null;
      g.serveSide = C.FIRST_SERVE;
      setupRally();
      enterReady();
    }

    function toMenu() {
      g.phase = "MENU";
      g.paused = false;
      g.message = "";
      g.subMessage = "";
      g.winner = null;
      g.score.L = 0;
      g.score.R = 0;
      g.serveSide = C.FIRST_SERVE;
      setupRally();
    }

    function enterReady() {
      g.phase = "READY";
      g.timer = C.READY_FRAMES;
      g.message = "Tayyor!";
      g.subMessage = "Xizmat: " + nameOf(g.serveSide);
      g.events.push({ type: "ready" });
    }

    // ---- Qoidalar ----

    function hasWinner() {
      var s = g.score;
      if (s.L >= C.WIN_SCORE && s.L - s.R >= C.WIN_BY) return LEFT;
      if (s.R >= C.WIN_SCORE && s.R - s.L >= C.WIN_BY) return RIGHT;
      return null;
    }

    function awardPoint(winnerSide, reason) {
      g.score[winnerSide] += 1;
      g.lastPointSide = winnerSide;
      g.pointReason = reason;
      g.phase = "POINT";
      g.timer = C.POINT_FRAMES;
      if (reason === "net") g.message = "To'p setkaga tegdi!";
      else if (reason === "touch") g.message = C.TOUCH_LIMIT + "-marta ketma-ket tegdi!";
      else g.message = "To'p yerga tushdi!";
      g.subMessage = "+1 ochko: " + nameOf(winnerSide);
      g.events.push({ type: "point", side: winnerSide, reason: reason });
    }

    // loserSide xato qildi: qarshi tarafga ochko
    function fault(loserSide, reason) {
      awardPoint(opposite(loserSide), reason);
    }

    function afterPoint() {
      var w = hasWinner();
      if (w) {
        g.phase = "GAME_OVER";
        g.winner = w;
        g.timer = C.GAME_OVER_LOCK_FRAMES;
        g.message = nameOf(w) + " yutdi!";
        g.subMessage = g.score.L + " : " + g.score.R;
        g.events.push({ type: "win", side: w });
        return;
      }
      // Xizmat NAVBAT BILAN (ochko kimga borishidan qat'i nazar)
      g.serveSide = opposite(g.serveSide);
      setupRally();
      enterReady();
    }

    // To'pga tegish: ketma-ket tegishlarni hisoblaydi.
    // Xato bo'lsa true qaytaradi (rozigrysh tugadi).
    function registerTouch(side) {
      if (g.lastTouchSide === side) {
        g.touchCount += 1;
      } else {
        g.lastTouchSide = side;
        g.touchCount = 1;
      }
      if (g.touchCount >= C.TOUCH_LIMIT) {
        fault(side, "touch");
        return true;
      }
      return false;
    }

    // ---- Kadr ----

    function savePrev() {
      g.ball.prevX = g.ball.x;
      g.ball.prevY = g.ball.y;
      g.players.L.prevX = g.players.L.x;
      g.players.L.prevY = g.players.L.y;
      g.players.R.prevX = g.players.R.x;
      g.players.R.prevY = g.players.R.y;
    }

    function stepPlayers(inL, inR) {
      if (inL.jump && g.players.L.y >= C.PLAYER_GROUND_Y) g.events.push({ type: "jump", side: LEFT });
      if (inR.jump && g.players.R.y >= C.PLAYER_GROUND_Y) g.events.push({ type: "jump", side: RIGHT });
      P.stepPlayer(g.players.L, inL, C);
      P.stepPlayer(g.players.R, inR, C);
    }

    function stepPlaying(inL, inR) {
      stepPlayers(inL, inR);

      // 1) O'yinchi-to'p to'qnashuvi
      var sides = [LEFT, RIGHT];
      for (var i = 0; i < sides.length; i++) {
        var side = sides[i];
        var pl = g.players[side];
        var touching = P.ballOverlapsPlayer(g.ball, pl, C);
        if (touching && !pl.touching) {
          pl.touching = true;
          if (registerTouch(side)) return; // 3-tegish: ochko berildi
          P.applyHit(g.ball, pl, C, rand);
          g.events.push({ type: "hit", side: side });
        } else if (!touching) {
          pl.touching = false;
        }
      }

      // 2) To'pni harakatlantirish
      var hitGround = P.stepBall(g.ball, C);

      // 3) Setka: oxirgi tekkan taraf xato qiladi
      if (P.ballTouchesNet(g.ball, C)) {
        var loser = g.lastTouchSide || g.serveSide; // xizmat tegmagan bo'lsa, xizmat qiluvchi
        g.events.push({ type: "net" });
        fault(loser, "net");
        return;
      }

      // 4) Yer: to'p qaysi tarafga tushsa, shu tarafning qarshisiga ochko
      if (hitGround) {
        var landSide = g.ball.x < C.NET_X ? LEFT : RIGHT;
        fault(landSide, "ground");
      }
    }

    // inL, inR: { left, right, jump }
    // actions: { start, pause, menu }
    function step(inL, inR, actions) {
      g.events.length = 0;
      inL = inL || NO_INPUT;
      inR = inR || NO_INPUT;
      actions = actions || {};

      if (actions.menu && g.phase !== "MENU") {
        toMenu();
        return;
      }

      if (g.phase === "MENU") {
        var n = C.MENU_ITEMS.length;
        if (actions.nav) {
          g.menuIndex = (g.menuIndex + actions.nav + n) % n;
          g.events.push({ type: "nav" });
        }
        if (actions.pick && actions.pick >= 1 && actions.pick <= n) {
          g.menuIndex = actions.pick - 1;
          startGame();
        } else if (actions.start) {
          startGame();
        }
        return;
      }
      if (g.phase === "GAME_OVER") {
        if (g.timer > 0) g.timer -= 1;
        else if (actions.start) startGame();
        return;
      }

      if (actions.pause) g.paused = !g.paused;
      if (g.paused) return;

      savePrev();

      if (g.phase === "READY") {
        stepPlayers(inL, inR);
        g.timer -= 1;
        if (g.timer <= 0) {
          g.phase = "PLAYING";
          g.message = "";
          g.subMessage = "";
          g.events.push({ type: "go" });
        }
      } else if (g.phase === "PLAYING") {
        stepPlaying(inL, inR);
      } else if (g.phase === "POINT") {
        g.timer -= 1;
        if (g.timer <= 0) afterPoint();
      }
    }

    toMenu();

    g.step = step;
    g.startGame = startGame;
    g.nameOf = nameOf;
    return g;
  }

  VB.createGame = createGame;
  VB.SIDE_NAME = SIDE_NAME;
})(typeof window !== "undefined" ? window : globalThis);
