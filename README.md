# Voleybol o'yini

Brauzerda ishlaydigan 2D voleybol o'yini (HTML + JavaScript). Ikki kishi bitta kompyuterda yoki kompyuterga qarshi o'ynaydi.

**O'ynash:** https://moostaphmakhsoodov.github.io/volleyball-game/

## Boshqaruv

| | Chap o'yinchi | O'ng o'yinchi |
|---|---|---|
| Yurish | `A` / `D` | `←` / `→` |
| Sakrash | `W` | `↑` |

- Menyuda: `↑` `↓` tanlash, `Enter` yoki `Space` boshlash, `1`-`4` tez boshlash
- `P` pauza, `Esc` menyu, `M` tovushni o'chirish/yoqish

## Qoidalar

- Har tarafda bitta o'yinchi.
- To'p yerga tushsa, qarshi tarafga ochko.
- To'p setkaga tegsa, to'pga oxirgi tekkan taraf xato qiladi: qarshi tarafga 1 ochko, yangi rozigrysh boshlanadi (hisob saqlanadi).
- Bir taraf to'pga ketma-ket 3 marta tegsa, qarshi tarafga ochko.
- Xizmat navbat bilan beriladi.
- 15 ochkoga yetgan va raqibdan kamida 2 ochko ko'p bo'lgan taraf yutadi.

## Rejimlar

1. 2 o'yinchi
2. Kompyuterga qarshi: oson
3. Kompyuterga qarshi: o'rta
4. Kompyuterga qarshi: qiyin

## Tuzilishi

```
index.html        sahifa
src/config.js     barcha sozlanadigan sonlar
src/physics.js    to'p va o'yinchi fizikasi
src/game.js       qoidalar va holatlar mashinasi
src/ai.js         kompyuter o'yinchi
src/input.js      klaviatura
src/sound.js      tovushlar (WebAudio, tashqi fayllarsiz)
src/render.js     chizish
src/main.js       o'yin sikli
tests/            mantiq testlari (node tests/logic.test.js)
```

Loyiha hujjatlari: `O'yin xaqida` (qoidalar), `Архитектор` (tuzilish), `Логика` (logika).
