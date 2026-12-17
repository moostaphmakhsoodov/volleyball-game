// physics.js: to'p va o'yinchi fizikasi. Hech narsani chizmaydi va
// qoidalarni (ochko) hal qilmaydi: faqat hodisalarni qaytaradi.
// Asos: Pikachu Volleyball (Логика, 2-qism), kuchli zarbasiz.
(function (root) {
  "use strict";
  var VB = (root.VB = root.VB || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function createBall() {
    return { x: 0, y: 0, vx: 0, vy: 0, prevX: 0, prevY: 0, angle: 0 };
  }

  function createPlayer(side, C) {
    return {
      side: side,
      x: C.PLAYER_START_X[side],
      y: C.PLAYER_GROUND_Y,
      vy: 0,
      prevX: C.PLAYER_START_X[side],
      prevY: C.PLAYER_GROUND_Y,
      touching: false, // to'p bilan to'qnashuv davom etyaptimi (bir tegishda bir marta ishlaydi)
    };
  }

  // To'pni xizmat tarafining tepasiga qo'yadi (pastga tushishni kutadi).
  function placeBallForServe(ball, side, C) {
    ball.x = ball.prevX = C.SERVE_X[side];
    ball.y = ball.prevY = C.SERVE_Y;
    ball.vx = 0;
    ball.vy = 1;
  }

  function resetPlayer(p, C) {
    p.x = p.prevX = C.PLAYER_START_X[p.side];
    p.y = p.prevY = C.PLAYER_GROUND_Y;
    p.vy = 0;
    p.touching = false;
  }

  // input: { left, right, jump }
  function stepPlayer(p, input, C) {
    p.prevX = p.x;
    p.prevY = p.y;

    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    p.x = clamp(p.x + dir * C.PLAYER_SPEED, C.PLAYER_MIN_X[p.side], C.PLAYER_MAX_X[p.side]);

    // Sakrash faqat yerda turganda
    if (input.jump && p.y >= C.PLAYER_GROUND_Y) {
      p.vy = C.JUMP_VELOCITY;
    }

    p.y += p.vy;
    if (p.y >= C.PLAYER_GROUND_Y) {
      p.y = C.PLAYER_GROUND_Y;
      p.vy = 0;
    } else {
      p.vy += C.GRAVITY;
    }
  }

  // To'rtburchak usuli: to'p markazi o'yinchi to'rtburchagi ichida.
  function ballOverlapsPlayer(ball, p, C) {
    return Math.abs(ball.x - p.x) <= C.PLAYER_HALF && Math.abs(ball.y - p.y) <= C.PLAYER_HALF;
  }

  // Oddiy zarba (kuchli zarba yo'q).
  function applyHit(ball, p, C, rand) {
    var dx = ball.x - p.x;
    var speed = Math.floor(Math.abs(dx) / C.HIT_X_DIVISOR);
    if (speed === 0) {
      ball.vx = Math.floor(rand() * 3) - 1; // -1, 0 yoki 1
    } else {
      ball.vx = dx < 0 ? -speed : speed;
    }
    ball.vy = -Math.max(Math.abs(ball.vy), C.HIT_MIN_UP_SPEED);
  }

  // To'pni bir kadr harakatlantiradi. Yerga tegsa true qaytaradi.
  function stepBall(ball, C) {
    ball.prevX = ball.x;
    ball.prevY = ball.y;
    ball.angle += ball.vx * 0.06;

    var r = C.BALL_RADIUS;

    // Yon devorlar
    var futureX = ball.x + ball.vx;
    if (futureX < r || futureX > C.GROUND_WIDTH - r) {
      ball.vx = -ball.vx;
    }
    // Shift
    if (ball.y + ball.vy < 0) {
      ball.vy = 1;
    }
    // Yer
    if (ball.y + ball.vy > C.BALL_GROUND_Y) {
      ball.vy = -ball.vy;
      ball.y = C.BALL_GROUND_Y;
      ball.x += ball.vx;
      return true;
    }
    ball.x += ball.vx;
    ball.y += ball.vy;
    ball.vy += C.GRAVITY;
    return false;
  }

  // Doira (to'p) va setka to'rtburchagining kesishishi.
  function ballTouchesNet(ball, C) {
    var left = C.NET_X - C.NET_WIDTH / 2;
    var right = C.NET_X + C.NET_WIDTH / 2;
    var cx = clamp(ball.x, left, right);
    var cy = clamp(ball.y, C.NET_TOP_Y, C.FLOOR_Y);
    var dx = ball.x - cx;
    var dy = ball.y - cy;
    return dx * dx + dy * dy < C.BALL_RADIUS * C.BALL_RADIUS;
  }

  VB.physics = {
    createBall: createBall,
    createPlayer: createPlayer,
    placeBallForServe: placeBallForServe,
    resetPlayer: resetPlayer,
    stepPlayer: stepPlayer,
    ballOverlapsPlayer: ballOverlapsPlayer,
    applyHit: applyHit,
    stepBall: stepBall,
    ballTouchesNet: ballTouchesNet,
  };
})(typeof window !== "undefined" ? window : globalThis);
