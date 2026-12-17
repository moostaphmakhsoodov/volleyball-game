// render.js: faqat chizadi (view). O'yin holatini o'zgartirmaydi.
(function (root) {
  "use strict";
  var VB = (root.VB = root.VB || {});
  var C = VB.config;

  var COLORS = {
    L: { body: "#e8453c", dark: "#a02820", name: "Chap" },
    R: { body: "#2f7de1", dark: "#1b4f9c", name: "O'ng" },
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createRenderer(canvas) {
    var ctx = canvas.getContext("2d");
    var W = C.GROUND_WIDTH;
    var H = C.GROUND_HEIGHT;

    // Oyna o'lchamiga moslash (aniq, xira bo'lmagan chizish uchun dpr hisobga olinadi)
    function resize() {
      var availW = Math.max(240, window.innerWidth - 24);
      var availH = Math.max(180, window.innerHeight - 110);
      var scale = Math.min(availW / W, availH / H);
      var dpr = window.devicePixelRatio || 1;
      canvas.style.width = Math.floor(W * scale) + "px";
      canvas.style.height = Math.floor(H * scale) + "px";
      canvas.width = Math.floor(W * scale * dpr);
      canvas.height = Math.floor(H * scale * dpr);
      ctx.setTransform((W * scale * dpr) / W, 0, 0, (H * scale * dpr) / H, 0, 0);
    }

    function drawBackground() {
      var sky = ctx.createLinearGradient(0, 0, 0, C.FLOOR_Y);
      sky.addColorStop(0, "#6ec1ff");
      sky.addColorStop(1, "#d9f1ff");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, C.FLOOR_Y);

      // Bulutlar
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      [[70, 60, 1], [300, 42, 0.8], [380, 100, 0.6]].forEach(function (c) {
        ctx.beginPath();
        ctx.arc(c[0], c[1], 16 * c[2], 0, Math.PI * 2);
        ctx.arc(c[0] + 16 * c[2], c[1] + 4 * c[2], 13 * c[2], 0, Math.PI * 2);
        ctx.arc(c[0] - 16 * c[2], c[1] + 5 * c[2], 12 * c[2], 0, Math.PI * 2);
        ctx.fill();
      });

      // Zamin
      ctx.fillStyle = "#e6c27d";
      ctx.fillRect(0, C.FLOOR_Y, W, H - C.FLOOR_Y);
      ctx.fillStyle = "#c9a15c";
      ctx.fillRect(0, C.FLOOR_Y, W, 3);
    }

    function drawNet() {
      var x = C.NET_X - C.NET_WIDTH / 2;
      var top = C.NET_TOP_Y;
      var h = C.FLOOR_Y - top;
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(x, top, C.NET_WIDTH, h);
      ctx.strokeStyle = "#555";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, top, C.NET_WIDTH, h);
      // To'r chiziqlari
      ctx.strokeStyle = "#bbb";
      ctx.lineWidth = 1;
      for (var y = top + 8; y < C.FLOOR_Y; y += 8) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + C.NET_WIDTH, y);
        ctx.stroke();
      }
    }

    function shadow(x, y, radius, height) {
      // height: yerdan balandlik; balandroq bo'lsa soya kichikroq va xiraroq
      var k = Math.max(0.3, 1 - height / 260);
      ctx.fillStyle = "rgba(0,0,0," + (0.22 * k).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(x, C.FLOOR_Y + 3, radius * k, 4 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawPlayer(p, alpha) {
      var x = lerp(p.prevX, p.x, alpha);
      var y = lerp(p.prevY, p.y, alpha);
      var col = COLORS[p.side];
      var r = C.PLAYER_HALF;

      shadow(x, C.FLOOR_Y, r, C.FLOOR_Y - (y + r));

      // Tana
      ctx.fillStyle = col.body;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = col.dark;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Ko'zlar setka tomonga qaraydi
      var dir = p.side === "L" ? 1 : -1;
      [-9, 9].forEach(function (ox) {
        var ex = x + ox + dir * 6;
        var ey = y - 6;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ex, ey, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(ex + dir * 2.5, ey + 1, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      // Og'iz
      ctx.strokeStyle = col.dark;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + dir * 6, y + 10, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    function drawBall(b, alpha) {
      var x = lerp(b.prevX, b.x, alpha);
      var y = lerp(b.prevY, b.y, alpha);
      var r = C.BALL_RADIUS;

      shadow(x, C.FLOOR_Y, r, C.FLOOR_Y - (y + r));

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(b.angle);
      ctx.fillStyle = "#fffdf4";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "#e0a52b";
      ctx.lineWidth = 2.5;
      for (var i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(r * 0.9, 0, r * 0.95, Math.PI * 0.55, Math.PI * 1.45);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = "#4a4a4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    function text(str, x, y, size, color, align) {
      ctx.font = "bold " + size + "px system-ui, Arial, sans-serif";
      ctx.textAlign = align || "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = Math.max(2, size / 7);
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.strokeText(str, x, y);
      ctx.fillStyle = color || "#fff";
      ctx.fillText(str, x, y);
    }

    function drawHud(g) {
      // Hisob
      var lx = W / 2 - 46;
      var rx = W / 2 + 46;
      text(String(g.score.L), lx, 32, 38, COLORS.L.body, "center");
      text(String(g.score.R), rx, 32, 38, COLORS.R.body, "center");
      text(":", W / 2, 30, 34, "#fff", "center");
      text(g.nameOf("L"), lx, 58, 12, "#fff", "center");
      text(g.nameOf("R"), rx, 58, 12, "#fff", "center");

      // Xizmat belgisi (xizmat qiluvchi taraf)
      if (g.phase === "READY" || (g.phase === "PLAYING" && g.lastTouchSide === null)) {
        var sx = g.serveSide === "L" ? lx : rx;
        text("xizmat", sx, 74, 11, "#ffd23f", "center");
      }

      // Ketma-ket tegishlar: 2 ta nuqta (3-tegish xato)
      ["L", "R"].forEach(function (side) {
        var n = g.lastTouchSide === side ? g.touchCount : 0;
        var cx = side === "L" ? lx : rx;
        for (var i = 0; i < C.TOUCH_LIMIT - 1; i++) {
          ctx.beginPath();
          ctx.arc(cx - 8 + i * 16, 92, 5, 0, Math.PI * 2);
          ctx.fillStyle = i < n ? (n >= C.TOUCH_LIMIT - 1 ? "#ff5a36" : "#ffd23f") : "rgba(255,255,255,0.35)";
          ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,0.5)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
    }

    function overlay(alpha) {
      ctx.fillStyle = "rgba(10,20,40," + alpha + ")";
      ctx.fillRect(0, 0, W, H);
    }

    function drawMessages(g) {
      if (g.phase === "MENU") {
        overlay(0.6);
        text("VOLEYBOL", W / 2, 42, 40, "#ffd23f");
        text("Rejimni tanlang", W / 2, 80, 13, "#ddd");
        var items = C.MENU_ITEMS;
        for (var i = 0; i < items.length; i++) {
          var y = 112 + i * 30;
          var sel = i === g.menuIndex;
          if (sel) {
            ctx.fillStyle = "rgba(255,210,63,0.22)";
            ctx.fillRect(W / 2 - 130, y - 13, 260, 26);
            ctx.strokeStyle = "#ffd23f";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(W / 2 - 130, y - 13, 260, 26);
          }
          text((i + 1) + ".  " + items[i].label, W / 2, y, 15, sel ? "#fff" : "#b8c7d6");
        }
        var vs = items[g.menuIndex].ai;
        text(
          vs ? "Siz (chap): A  D  W" : "Chap: A  D  W      O'ng: \u2190  \u2192  \u2191",
          W / 2, 238, 13, "#ff8a80"
        );
        text("\u2191\u2193 tanlash   Enter: boshlash   1-4: tez boshlash   M: tovush", W / 2, 266, 10, "#ddd");
        text(C.WIN_SCORE + " ochkogacha, kamida " + C.WIN_BY + " ochko farq bilan", W / 2, 285, 11, "#ddd");
        return;
      }
      if (g.paused) {
        overlay(0.45);
        text("PAUZA", W / 2, H / 2 - 6, 40, "#fff");
        text("P: davom etish", W / 2, H / 2 + 28, 14, "#ddd");
        return;
      }
      if (g.phase === "GAME_OVER") {
        overlay(0.55);
        text(g.message, W / 2, 110, 30, g.winner === "L" ? "#ff8a80" : "#8ab8ff");
        text(g.subMessage, W / 2, 158, 34, "#fff");
        if (g.timer <= 0) text("Enter: yangi o'yin   Esc: menyu", W / 2, 214, 14, "#ddd");
        return;
      }
      if (g.message) {
        var big = g.phase === "POINT";
        text(g.message, W / 2, 136, big ? 24 : 28, "#fff");
        if (g.subMessage) text(g.subMessage, W / 2, 166, 15, "#ffd23f");
      }
    }

    // alpha: 0..1, ikki mantiq kadri orasidagi joy (silliq harakat uchun)
    function draw(g, alpha, ui) {
      ctx.clearRect(0, 0, W, H);
      drawBackground();
      drawNet();
      drawPlayer(g.players.L, alpha);
      drawPlayer(g.players.R, alpha);
      drawBall(g.ball, alpha);
      if (g.phase !== "MENU") drawHud(g);
      drawMessages(g);
      if (ui && ui.muted) text("tovush o'chiq (M)", W - 8, H - 10, 10, "#fff", "right");
    }

    resize();
    window.addEventListener("resize", resize);

    return { draw: draw, resize: resize };
  }

  VB.createRenderer = createRenderer;
})(typeof window !== "undefined" ? window : globalThis);
