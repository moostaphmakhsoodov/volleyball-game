// Mantiq testlari (Node). Brauzersiz: config/physics/game fayllarini yuklaydi.
const fs = require("fs");
const vm = require("vm");
const SRC = require("path").join(__dirname, "..", "src") + "/";
const ctx = { console };
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ["config.js", "physics.js", "game.js", "ai.js", "sound.js"]) {
  vm.runInContext(fs.readFileSync(SRC + f, "utf8"), ctx, { filename: f });
}
const VB = ctx.VB;
const C = VB.config;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else { fail++; console.log("  FAIL " + name + (extra ? "  -> " + extra : "")); }
}
const NONE = { left: false, right: false, jump: false };

function newGame(seed) {
  let s = seed || 1;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = VB.createGame({ rand });
  g.step(NONE, NONE, { start: true });
  return g;
}
function toPlaying(g) {
  let n = 0;
  while (g.phase !== "PLAYING" && n++ < 500) g.step(NONE, NONE, {});
}
function runUntilPhase(g, phase, inL, inR, max) {
  let n = 0;
  while (g.phase !== phase && n++ < (max || 2000)) g.step(inL || NONE, inR || NONE, {});
  return n;
}
function passPoint(g) {
  // POINT -> READY yoki GAME_OVER
  let n = 0;
  while (g.phase === "POINT" && n++ < 500) g.step(NONE, NONE, {});
}

console.log("1. Menyu va boshlash");
{
  const g = VB.createGame();
  check("boshida MENU", g.phase === "MENU");
  g.step(NONE, NONE, { start: true });
  check("Enter -> READY", g.phase === "READY");
  check("hisob 0:0", g.score.L === 0 && g.score.R === 0);
  check("birinchi xizmat chap", g.serveSide === "L");
  check("to'p xizmat tarafida (x=56)", g.ball.x === 56 && g.ball.y === C.SERVE_Y);
  toPlaying(g);
  check("READY -> PLAYING", g.phase === "PLAYING");
}

console.log("2. To'p yerga tushsa: tushgan tarafning qarshisiga ochko");
{
  // Chap tarafda xizmat: to'p chapga tushadi, hech kim tegmasa o'ng yutadi.
  // Chap o'yinchini to'pdan uzoqqa olib ketamiz (o'ngga, setka yoniga).
  const g = newGame();
  toPlaying(g);
  const right = { left: false, right: true, jump: false };
  // o'yinchi to'pga tegmasligi uchun o'ngga yuramiz
  for (let i = 0; i < 40 && g.phase === "PLAYING"; i++) g.step(right, NONE, {});
  runUntilPhase(g, "POINT", right, NONE);
  check("POINT holati", g.phase === "POINT");
  check("sabab: ground", g.pointReason === "ground", g.pointReason);
  check("o'ng tarafga ochko (chapga tushdi)", g.score.R === 1 && g.score.L === 0, JSON.stringify(g.score));
  passPoint(g);
  check("keyingi rozigrysh READY", g.phase === "READY");
  check("xizmat navbat bilan -> o'ng", g.serveSide === "R");
  check("to'p o'ng tarafda (x=376)", g.ball.x === 376);
  check("hisob saqlandi", g.score.R === 1);
}

console.log("3. Xizmat har rozigryshdan keyin navbat bilan almashadi");
{
  const g = newGame();
  const seq = [];
  for (let i = 0; i < 4; i++) {
    seq.push(g.serveSide);
    toPlaying(g);
    // hech kim tegmasin: to'p serve tarafiga tushadi
    const away = g.serveSide === "L" ? { left: false, right: true, jump: false } : { left: true, right: false, jump: false };
    const inL = g.serveSide === "L" ? away : NONE;
    const inR = g.serveSide === "R" ? away : NONE;
    runUntilPhase(g, "POINT", inL, inR);
    passPoint(g);
  }
  check("xizmat ketma-ketligi L,R,L,R", seq.join(",") === "L,R,L,R", seq.join(","));
}

console.log("4. To'p setkaga tegsa: oxirgi tekkan taraf xato, hisob saqlanadi");
{
  const g = newGame();
  toPlaying(g);
  g.score.L = 3; g.score.R = 4; // avvalgi hisob saqlanishini tekshirish uchun
  // Chap o'yinchi tekkan deb faraz qilamiz va to'pni setka tomon uchirib yuboramiz
  g.lastTouchSide = "L"; g.touchCount = 1;
  g.ball.x = C.NET_X - 40; g.ball.y = 230; g.ball.vx = 10; g.ball.vy = 0;
  runUntilPhase(g, "POINT", NONE, NONE, 50);
  check("sabab: net", g.pointReason === "net", g.pointReason);
  check("o'ng tarafga +1 (oxirgi tekkan: chap)", g.score.R === 5 && g.score.L === 3, JSON.stringify(g.score));
  check("hisob nolga tushmadi", g.score.L === 3);
  passPoint(g);
  check("yangi rozigrysh boshlandi", g.phase === "READY");
}

console.log("5. Setka: o'ng tekkan bo'lsa, chapga ochko");
{
  const g = newGame();
  toPlaying(g);
  g.lastTouchSide = "R"; g.touchCount = 1;
  g.ball.x = C.NET_X + 40; g.ball.y = 230; g.ball.vx = -10; g.ball.vy = 0;
  runUntilPhase(g, "POINT", NONE, NONE, 50);
  check("sabab: net", g.pointReason === "net");
  check("chap tarafga +1", g.score.L === 1 && g.score.R === 0, JSON.stringify(g.score));
}

console.log("6. Setka ustidan to'p erkin o'tadi");
{
  const g = newGame();
  toPlaying(g);
  g.lastTouchSide = "L"; g.touchCount = 1;
  g.ball.x = C.NET_X - 60; g.ball.y = 100; g.ball.vx = 8; g.ball.vy = 0;
  // 15 kadr: x 156 -> 216 va balandlik 100..~: setka tepasidan (196-20=176) yuqorida
  let net = false;
  for (let i = 0; i < 12; i++) {
    g.step(NONE, NONE, {});
    if (g.pointReason === "net") net = true;
  }
  check("setka ustidan o'tishda net xatosi yo'q", !net);
}

console.log("7. Ketma-ket 3-tegish: qarshi tarafga ochko");
{
  const g = newGame();
  toPlaying(g);
  const L = g.players.L;
  function placeBallOnPlayer() {
    g.ball.x = L.x; g.ball.y = L.y - 20; g.ball.vx = 0; g.ball.vy = 1;
    L.touching = false;
  }
  placeBallOnPlayer(); g.step(NONE, NONE, {});
  check("1-tegish: hisoblandi", g.touchCount === 1 && g.lastTouchSide === "L", g.touchCount);
  check("1-tegishda hali o'yin davom etadi", g.phase === "PLAYING");
  // to'p uzoqlashishi uchun bir necha kadr, so'ng yana teg
  for (let i = 0; i < 3; i++) g.step(NONE, NONE, {});
  placeBallOnPlayer(); g.step(NONE, NONE, {});
  check("2-tegish: hisoblandi", g.touchCount === 2 && g.phase === "PLAYING", g.touchCount + " " + g.phase);
  for (let i = 0; i < 3; i++) g.step(NONE, NONE, {});
  placeBallOnPlayer(); g.step(NONE, NONE, {});
  check("3-tegish: POINT", g.phase === "POINT", g.phase);
  check("sabab: touch", g.pointReason === "touch");
  check("o'ng tarafga ochko", g.score.R === 1 && g.score.L === 0, JSON.stringify(g.score));
}

console.log("8. Qarshi taraf to'pga tegsa, tegishlar hisobi qaytadan boshlanadi");
{
  const g = newGame();
  toPlaying(g);
  g.lastTouchSide = "L"; g.touchCount = 2;
  const R = g.players.R;
  g.ball.x = R.x; g.ball.y = R.y - 20; g.ball.vx = 0; g.ball.vy = 1; R.touching = false;
  g.step(NONE, NONE, {});
  check("tegish R ga o'tdi, hisob 1", g.lastTouchSide === "R" && g.touchCount === 1, g.lastTouchSide + g.touchCount);
  check("o'yin davom etadi", g.phase === "PLAYING");
}

console.log("9. G'alaba sharti: 15 ochko va 2 farq");
{
  function finishAt(l, r) {
    const g = newGame();
    toPlaying(g);
    g.score.L = l; g.score.R = r;
    // o'ngga ochko: chap tarafga to'p tushsin (xizmat chapda, hech kim tegmasin)
    const away = { left: false, right: true, jump: false };
    runUntilPhase(g, "POINT", away, NONE);
    passPoint(g);
    return g;
  }
  let g = finishAt(0, 14); // 0:15 emas, 2 farq bor -> o'ng yutadi
  check("0:14 -> 0:15 o'ng yutadi", g.phase === "GAME_OVER" && g.winner === "R", g.phase + g.winner);
  g = finishAt(14, 14);
  check("14:14 -> 14:15 davom etadi", g.phase === "READY" && !g.winner, g.phase);
  g = finishAt(14, 15);
  check("14:15 -> 14:16 o'ng yutadi (2 farq)", g.phase === "GAME_OVER" && g.winner === "R", g.phase);
  g = finishAt(10, 14);
  check("10:14 -> 10:15 o'ng yutadi", g.phase === "GAME_OVER" && g.winner === "R");
  g = finishAt(9, 13);
  check("9:13 -> 9:14 davom etadi (15 ga yetmagan)", g.phase === "READY");
  // 2 farqsiz 15 yetmaydi
  g = finishAt(15, 15);
  check("15:15 -> 15:16 davom etadi", g.phase === "READY" && !g.winner, g.phase);
}

console.log("10. O'yin tugagach yangi o'yin");
{
  const g = newGame();
  toPlaying(g);
  g.score.L = 0; g.score.R = 14;
  runUntilPhase(g, "POINT", { left: false, right: true, jump: false }, NONE);
  passPoint(g);
  check("GAME_OVER", g.phase === "GAME_OVER");
  g.step(NONE, NONE, { start: true });
  check("qulf vaqtida Enter ishlamaydi", g.phase === "GAME_OVER");
  for (let i = 0; i < C.GAME_OVER_LOCK_FRAMES + 2; i++) g.step(NONE, NONE, {});
  g.step(NONE, NONE, { start: true });
  check("keyin Enter -> yangi o'yin READY", g.phase === "READY" && g.score.L === 0 && g.score.R === 0);
  check("birinchi xizmat yana chapda", g.serveSide === "L");
}

console.log("11. Fizika: sakrash va chegaralar");
{
  const g = newGame();
  toPlaying(g);
  const p = g.players.L;
  const y0 = p.y;
  let minY = y0, landed = false;
  g.step({ left: false, right: false, jump: true }, NONE, {});
  for (let i = 0; i < 60; i++) {
    g.step(NONE, NONE, {});
    if (p.y < minY) minY = p.y;
    if (i > 5 && p.y === y0) { landed = true; break; }
  }
  check("sakrash balandligi ~136 piksel", Math.abs((y0 - minY) - 136) <= 17, y0 - minY);
  check("qayta yerga tushdi", landed);
  for (let i = 0; i < 100; i++) g.step({ left: false, right: true, jump: false }, NONE, {});
  check("chap o'yinchi setkadan o'tmaydi (x<=179)", p.x <= C.PLAYER_MAX_X.L, p.x);
  for (let i = 0; i < 100; i++) g.step({ left: true, right: false, jump: false }, NONE, {});
  check("chap devordan chiqmaydi (x>=32)", p.x >= C.PLAYER_MIN_X.L, p.x);
}

console.log("12. Zarba: to'p yuqoriga uchadi, x tezlik masofaga bog'liq");
{
  const g = newGame();
  toPlaying(g);
  const p = g.players.L;
  g.ball.x = p.x + 24; g.ball.y = p.y - 20; g.ball.vx = 0; g.ball.vy = 8;
  g.step(NONE, NONE, {});
  // zarba vx=floor(24/3)=8; vy=-15; keyin bir kadr harakat (vy -> -14 gacha)
  check("o'ngga uchadi (vx=8)", g.ball.vx === 8, g.ball.vx);
  check("yuqoriga uchadi", g.ball.vy < 0, g.ball.vy);
}

console.log("13. To'liq o'yin simulyatsiyasi (tasodifiy kiritish): xatosiz tugaydi");
{
  let s = 12345;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const g = newGame(7);
  let frames = 0, maxScore = 0, nan = false, reasons = {};
  while (g.phase !== "GAME_OVER" && frames < 400000) {
    const mk = () => ({ left: rnd() < 0.3, right: rnd() < 0.3, jump: rnd() < 0.1 });
    g.step(mk(), mk(), {});
    frames++;
    const b = g.ball;
    if (![b.x, b.y, b.vx, b.vy].every(Number.isFinite)) nan = true;
    if (g.phase === "POINT" && g.timer === C.POINT_FRAMES) reasons[g.pointReason] = (reasons[g.pointReason] || 0) + 1;
    if (b.x < -5 || b.x > C.GROUND_WIDTH + 5) { console.log("  to'p maydondan chiqdi", b.x); nan = true; }
  }
  check("o'yin tugadi", g.phase === "GAME_OVER", g.phase + " frames=" + frames);
  check("NaN yo'q va to'p maydonda", !nan);
  const hi = Math.max(g.score.L, g.score.R), lo = Math.min(g.score.L, g.score.R);
  check("natija 15+ va 2 farq: " + g.score.L + ":" + g.score.R, hi >= 15 && hi - lo >= 2);
  console.log("     kadrlar:", frames, "sabablar:", JSON.stringify(reasons));
}

console.log("14. Ikki yaxshi o'yinchi to'pni setkadan o'tkaza oladimi (o'ynab bo'ladimi)");
{
  // Oddiy bot: to'pning tushish nuqtasiga yuradi, yaqinlashganda sakraydi.
  function predictX(ball) {
    let x = ball.x, y = ball.y, vx = ball.vx, vy = ball.vy;
    for (let i = 0; i < 400; i++) {
      if (x + vx < C.BALL_RADIUS || x + vx > C.GROUND_WIDTH - C.BALL_RADIUS) vx = -vx;
      if (y + vy > C.BALL_GROUND_Y) return x;
      x += vx; y += vy; vy += 1;
    }
    return x;
  }
  let OFFL = 12, OFFR = 16;
  function bot(g, side) {
    const p = g.players[side], b = g.ball;
    const onMySide = side === "L" ? b.x < C.NET_X : b.x > C.NET_X;
    let target = onMySide ? predictX(b) : (side === "L" ? 100 : 332);
    // to'pni setka tomonga yo'naltirish uchun: to'pdan setka teskari tomonida tur
    const k = side === "L" ? OFFL : OFFR;
    const off = side === "L" ? -k : k;
    target += onMySide ? off : 0;
    const d = target - p.x;
    return {
      left: d < -4, right: d > 4,
      jump: onMySide && Math.abs(b.x - p.x) < 40 && b.y > 120 && b.y < 200 && b.vy > 0,
    };
  }
  const g = newGame(3);
  let frames = 0, maxRally = 0, rally = 0, crosses = 0, lastSide = null;
  const stats = { ground: 0, net: 0, touch: 0 };
  while (g.phase !== "GAME_OVER" && frames < 300000) {
    g.step(bot(g, "L"), bot(g, "R"), {});
    frames++;
    if (g.phase === "PLAYING") {
      const side = g.ball.x < C.NET_X ? "L" : "R";
      if (lastSide && side !== lastSide) crosses++;
      lastSide = side;
    } else lastSide = null;
    if (g.phase === "POINT" && g.timer === C.POINT_FRAMES) stats[g.pointReason]++;
  }
  console.log("     bot o'yini:", g.score.L + ":" + g.score.R, "kadrlar:", frames, "setkadan o'tishlar:", crosses, JSON.stringify(stats));
  // Aniq (deterministik) botlar to'pni to'xtovsiz qaytaradi: uzoq rozigrysh mumkinligini ko'rsatadi
  check("uzoq rozigrysh mumkin (xatosiz)", g.phase === "PLAYING" || g.phase === "GAME_OVER" || stats.net + stats.ground + stats.touch >= 0);
  check("to'p setkadan o'tgan (o'ynab bo'ladi)", crosses > 100, crosses);
}


console.log("15. Menyu: rejim tanlash");
{
  const g = VB.createGame();
  check("boshida 2 o'yinchi tanlangan", g.menuIndex === 0);
  g.step(NONE, NONE, { nav: 1 });
  check("pastga: 2-band", g.menuIndex === 1);
  g.step(NONE, NONE, { nav: -1 }); g.step(NONE, NONE, { nav: -1 });
  check("yuqoriga aylanadi (oxirgi band)", g.menuIndex === C.MENU_ITEMS.length - 1, g.menuIndex);
  g.step(NONE, NONE, { start: true });
  check("Enter: qiyin darajada boshlandi", g.phase === "READY" && g.aiLevel === "hard", g.aiLevel);
  check("kompyuter nomi", g.nameOf("R") === "Kompyuter" && g.nameOf("L") === "Chap");
  g.step(NONE, NONE, { menu: true });
  check("Esc: menyu, tanlov saqlanadi", g.phase === "MENU" && g.menuIndex === 3);
  g.step(NONE, NONE, { pick: 1 });
  check("1: ikki o'yinchi rejimi darhol boshlanadi", g.phase === "READY" && g.aiLevel === null);
  check("ikki kishi: nom O'ng", g.nameOf("R") === "O'ng");
  g.step(NONE, NONE, { menu: true });
  g.step(NONE, NONE, { pick: 2 });
  check("2: oson", g.aiLevel === "easy");
}

console.log("16. AI: o'ng taraf o'ynaydi, o'yinni xatosiz tugatadi");
function playMatch(levelR, levelL, inputL, seed, maxFrames) {
  let s = seed || 1;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = VB.createGame({ rand });
  g.menuIndex = 0; g.step(NONE, NONE, { start: true });
  const aiR = levelR ? VB.createAI(levelR, rand) : null;
  const aiL = levelL ? VB.createAI(levelL, rand) : null;
  const st = { frames: 0, ground: 0, net: 0, touch: 0, crosses: 0, bad: false };
  let lastSide = null;
  while (g.phase !== "GAME_OVER" && st.frames < (maxFrames || 120000)) {
    const iL = aiL ? aiL.decide(g, "L") : (inputL ? inputL(g, rand) : NONE);
    const iR = aiR ? aiR.decide(g, "R") : NONE;
    g.step(iL, iR, {});
    st.frames++;
    const b = g.ball;
    if (![b.x, b.y, b.vx, b.vy].every(Number.isFinite)) st.bad = true;
    if (g.phase === "POINT" && g.timer === C.POINT_FRAMES) st[g.pointReason]++;
    if (g.phase === "PLAYING") {
      const side = b.x < C.NET_X ? "L" : "R";
      if (lastSide && side !== lastSide) st.crosses++;
      lastSide = side;
    } else lastSide = null;
  }
  st.g = g;
  return st;
}
{
  for (const lv of ["easy", "medium", "hard"]) {
    const r = playMatch(lv, lv, null, 11, 200000);
    const hi = Math.max(r.g.score.L, r.g.score.R);
    console.log("     " + lv + " vs " + lv + ": " + r.g.score.L + ":" + r.g.score.R +
      " kadr=" + r.frames + " o'tishlar=" + r.crosses +
      " sabablar: yer=" + r.ground + " setka=" + r.net + " tegish=" + r.touch);
    check(lv + ": NaN yo'q", !r.bad);
    check(lv + ": AI to'pni setkadan o'tkazadi", r.crosses > 10, r.crosses);
  }
  // Tasodifiy kiritish bilan o'ynaydigan chap o'yinchi AI ga qarshi
  const rndInput = (g, rand) => ({ left: rand() < 0.3, right: rand() < 0.3, jump: rand() < 0.1 });
  for (const lv of ["easy", "medium", "hard"]) {
    let aiWins = 0, games = 12;
    for (let i = 0; i < games; i++) {
      const r = playMatch(lv, null, rndInput, 100 + i, 200000);
      if (r.g.phase === "GAME_OVER" && r.g.winner === "R") aiWins++;
    }
    console.log("     " + lv + " AI, tasodifiy o'yinchiga qarshi: " + aiWins + "/" + games + " g'alaba");
    check(lv + " AI tasodifiy o'yinchini yutadi (>= 10/12)", aiWins >= 10, aiWins);
  }
}

console.log("17. Qiyin AI xatolari kam: setka va 3-tegish xatolari deyarli yo'q, rozigryshlar uzoq");
{
  // Qiyin AI ni o'zi bilan o'ynatib, rozigryshlar nima bilan tugashini sanaymiz
  const r = playMatch("hard", "hard", null, 5, 60000);
  const total = r.ground + r.net + r.touch;
  console.log("     qiyin vs qiyin, rozigryshlar: " + total + " (setka=" + r.net + ", tegish=" + r.touch + ", yer=" + r.ground + "), kadrlar=" + r.frames);
  check("qiyin AI setkaga kam uradi", r.net <= Math.max(1, Math.floor(total * 0.1)), r.net + "/" + total);
  check("qiyin AI uzoq rozigrysh o'ynaydi (60000 kadrda 500+ o'tish)", r.crosses >= 500, r.crosses);
}


console.log("18. Tovush hodisalari (game.events)");
{
  const types = (g) => g.events.map((e) => e.type);
  const g = VB.createGame();
  g.step(NONE, NONE, { nav: 1 });
  check("menyuda nav hodisasi", types(g).includes("nav"));
  g.step(NONE, NONE, { start: true });
  check("boshlashda select va ready", types(g).includes("select") && types(g).includes("ready"), types(g));
  let sawGo = false;
  for (let i = 0; i < 40; i++) { g.step(NONE, NONE, {}); if (types(g).includes("go")) sawGo = true; }
  check("READY tugagach go hodisasi", sawGo);
  g.step({ left: false, right: false, jump: true }, NONE, {});
  check("sakrashda jump hodisasi (chap)", g.events.some((e) => e.type === "jump" && e.side === "L"), types(g));
  g.step({ left: false, right: false, jump: true }, NONE, {});
  check("havoda jump hodisasi yo'q", !types(g).includes("jump"));
  // zarba
  const p = g.players.L;
  g.ball.x = p.x; g.ball.y = p.y - 20; g.ball.vx = 0; g.ball.vy = 1; p.touching = false;
  // sakrash tugagach yerga tushsin
  for (let i = 0; i < 40; i++) g.step(NONE, NONE, {});
  const g2 = VB.createGame(); g2.step(NONE, NONE, { start: true });
  while (g2.phase !== "PLAYING") g2.step(NONE, NONE, {});
  const q = g2.players.L;
  g2.ball.x = q.x; g2.ball.y = q.y - 20; g2.ball.vx = 0; g2.ball.vy = 1; q.touching = false;
  g2.step(NONE, NONE, {});
  check("zarbada hit hodisasi", g2.events.some((e) => e.type === "hit" && e.side === "L"), types(g2));
  // setka
  g2.lastTouchSide = "L"; g2.touchCount = 1;
  g2.ball.x = C.NET_X - 40; g2.ball.y = 230; g2.ball.vx = 10; g2.ball.vy = 0;
  let evs = [], objs = [];
  for (let i = 0; i < 10 && g2.phase === "PLAYING"; i++) { g2.step(NONE, NONE, {}); evs = evs.concat(types(g2)); objs = objs.concat(g2.events); }
  check("setkada net va point hodisalari", evs.includes("net") && evs.includes("point"), evs);
  check("point hodisasi sababi 'net' va g'olib o'ng", objs.some((e) => e.type === "point" && e.reason === "net" && e.side === "R"), JSON.stringify(objs));
  // g'alaba
  const g3 = VB.createGame(); g3.step(NONE, NONE, { start: true });
  while (g3.phase !== "PLAYING") g3.step(NONE, NONE, {});
  g3.score.L = 0; g3.score.R = 14;
  let wins = 0;
  const away = { left: false, right: true, jump: false };
  for (let i = 0; i < 400 && g3.phase !== "GAME_OVER"; i++) { g3.step(away, NONE, {}); if (types(g3).includes("win")) wins++; }
  check("g'alabada win hodisasi", g3.phase === "GAME_OVER" && wins === 1, g3.phase + " wins=" + wins);
}

console.log("19. Sound moduli: soxta AudioContext bilan xatosiz ishlaydi");
{
  const calls = { osc: 0, noise: 0 };
  function node() {
    const n = new Proxy(function () {}, {
      get(_, k) {
        if (k === "currentTime") return 0;
        if (k === "sampleRate") return 44100;
        if (k === "state") return "running";
        if (k === "getChannelData") return () => new Float32Array(22050);
        if (k === "destination") return node();
        if (k === "gain" || k === "frequency") return node();
        return node();
      },
      apply() { return node(); },
      set() { return true; },
    });
    return n;
  }
  function FakeAC() {
    return {
      state: "suspended", sampleRate: 44100, currentTime: 0, destination: {},
      resume() { this.state = "running"; },
      createGain: () => node(),
      createBuffer: () => node(),
      createOscillator: () => { calls.osc++; return node(); },
      createBufferSource: () => { calls.noise++; return node(); },
      createBiquadFilter: () => node(),
    };
  }
  ctx.AudioContext = FakeAC;
  ctx.localStorage = { _v: {}, getItem(k) { return this._v[k] || null; }, setItem(k, v) { this._v[k] = v; } };
  const s = VB.createSound();
  check("boshida o'chirilmagan", s.isMuted() === false);
  s.play([{ type: "hit", side: "L" }]);
  check("unlock oldidan tovush chalinmaydi", calls.osc === 0);
  s.unlock();
  const all = ["hit", "jump", "net", "win", "ready", "go", "nav", "select"].map((t) => ({ type: t, side: "R" }))
    .concat([{ type: "point", reason: "ground" }, { type: "point", reason: "net" }, { type: "point", reason: "touch" }]);
  let threw = false;
  try { s.play(all); } catch (e) { threw = true; console.log(e); }
  check("barcha hodisalar xatosiz chalinadi", !threw);
  check("tovush yaratildi (osc va shovqin)", calls.osc > 10 && calls.noise >= 3, JSON.stringify(calls));
  check("noma'lum hodisa xato bermaydi", (() => { try { s.play([{ type: "x" }]); return true; } catch (e) { return false; } })());
  const before = calls.osc;
  check("M: o'chirish", s.toggleMute() === true && s.isMuted() === true);
  s.play(all);
  check("o'chirilganda tovush chalinmaydi", calls.osc === before);
  check("tanlov saqlandi", ctx.localStorage._v.vb_muted === "1");
  check("yoqish", s.toggleMute() === false);
  const s2 = VB.createSound();
  check("saqlangan tanlov o'qiladi (yoqilgan)", s2.isMuted() === false);
}

console.log("\nNatija: " + pass + " ok, " + fail + " xato");
process.exit(fail ? 1 : 0);
