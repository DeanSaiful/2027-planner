# Old colour palette (before the Solace colours, 25 Dec 2027 planner)

Kept so you can go back to the original soft pastel look at any time.
To restore it, paste these values back into `style.css` and `app.js`, and change the font back to Nunito in `index.html` and `style.css`.

## Font

- Nunito (weights 400, 600, 700, 800, 900), from Google Fonts

## style.css: main colour variables (light, dark)

```css
:root{
  color-scheme:light !important;   /* always soft and light, whatever the app theme */
  --bg:light-dark(#fbf8ff,#1d1b27);
  --card:light-dark(#ffffff,#282535);
  --ink:light-dark(#2d2a3e,#f2eefc);
  --muted:light-dark(#6f6a86,#aca6c2);
  --line:light-dark(#ece6f6,#3a3550);
  --on:#2d2a3e;               /* text on pastel fills, both themes */
  --lav:#dcd0fb; --peach:#ffd5c4; --mint:#c6ecdb; --butter:#fcecb2; --sky:#c6e0f7; --pink:#f8d1e3;
  --acc:#b9a5f3; --acc-soft:light-dark(#efe9fe,#332c4d); --acc-ink:light-dark(#5a43b3,#cbbcff);
  --r:18px;
}
```

## style.css: accent palettes (Settings > Colours)

```css
:root[data-pal=peach]{--acc:#ffb79c;--acc-soft:light-dark(#fff0ea,#3d2c28);--acc-ink:light-dark(#b2502c,#ffc2aa)}
:root[data-pal=mint]{--acc:#93d8b9;--acc-soft:light-dark(#e9f8f1,#233a31);--acc-ink:light-dark(#22795a,#a6e6c9)}
:root[data-pal=sky]{--acc:#9cc9f0;--acc-soft:light-dark(#eaf4fd,#22334a);--acc-ink:light-dark(#22659f,#b2d6f6)}
:root[data-pal=pink]{--acc:#f2a9c9;--acc-soft:light-dark(#fdeef5,#3d2533);--acc-ink:light-dark(#a33a6c,#f7bfd8)}
```

## app.js: colour lists

```js
const PASTELS = ['#dcd0fb', '#ffd5c4', '#c6ecdb', '#fcecb2', '#c6e0f7', '#f8d1e3'];
const AREAS = { Work: '#c6e0f7', Learning: '#dcd0fb', Health: '#c6ecdb', Personal: '#f8d1e3', 'Side projects': '#ffd5c4', Money: '#fcecb2' };
const STATUS = { Idea: '#fcecb2', Planning: '#c6e0f7', Building: '#dcd0fb', Paused: '#ffd5c4', Done: '#c6ecdb' };
const PALETTES = {
  lavender: ['Lavender', ['#dcd0fb', '#b9a5f3', '#ffd5c4', '#c6ecdb']],
  peach: ['Peach', ['#ffd5c4', '#ffb79c', '#fcecb2', '#dcd0fb']],
  mint: ['Mint', ['#c6ecdb', '#93d8b9', '#c6e0f7', '#fcecb2']],
  sky: ['Sky', ['#c6e0f7', '#9cc9f0', '#dcd0fb', '#f8d1e3']],
  pink: ['Rose', ['#f8d1e3', '#f2a9c9', '#ffd5c4', '#dcd0fb']]
};
```

## Quick reference

| Name | Hex |
|---|---|
| Background | #fbf8ff |
| Card | #ffffff |
| Text | #2d2a3e |
| Muted text | #6f6a86 |
| Lines | #ece6f6 |
| Lavender | #dcd0fb |
| Peach | #ffd5c4 |
| Mint | #c6ecdb |
| Butter | #fcecb2 |
| Sky | #c6e0f7 |
| Pink | #f8d1e3 |
| Accent | #b9a5f3 |
| Accent soft | #efe9fe |
| Accent text | #5a43b3 |
