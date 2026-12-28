/* The moving pictures behind the welcome message.
   A picture is a stack of see-through layers. Near layers pass faster than far ones, and far ones fade into the haze,
   which is what gives the depth. Only whole layers move (slide, turn, fade), because phones do that smoothly.
   Everything is drawn in daylight colours: style.css sets the light for each time of day and --k and --shade tint the rest. */
const PLANNER_SCENES = (() => {
  const W = 1200, H = 300;                                   // every layer is this size, and passing ones repeat after W
  const f1 = n => Math.round(n * 10) / 10;
  const wavy = Math.PI * 2 / W;
  const randoms = seed => () => {                            // the same "random" picture every time
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- colours ---------- */
  const mix = (a, pct, b) => `color-mix(in oklab,${a} ${pct}%,${b})`;
  const tone = c => `color-mix(in oklab,${c} var(--k),var(--shade))`;      // a daylight colour at this time of day
  const air = (c, near) => mix(tone(c), near, 'var(--haze)');              // the same, seen through the air
  const thing = c => mix(c, 45, tone(c));                                  // small things close by keep more of their colour
  const see = (c, pct) => mix(c, pct, 'transparent');
  const paint = (d, c, more = '') => `<path d="${d}" style="fill:${c}" ${more}/>`;
  const stroke = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" style="stroke:${c}" ${more}/>`;

  /* ---------- layers ---------- */
  const layer = (inner, cls = '', css = '') => `<svg class="ly ${cls}" viewBox="0 0 ${W} ${H}" style="${css}" focusable="false">${inner}</svg>`;
  const twice = (id, inner) => `<g id="${id}">${inner}</g><use href="#${id}" x="${W}"/>`;
  const pass = (id, secs, inner, delay = 0) => layer(twice(id, inner), 's-pass', `--s:${secs}s;--d:${delay}s`);
  const box = (cls, inner, css = '') => `<div class="ly ${cls}" style="${css}">${inner}</div>`;
  /* a small picture w by h, put at x,y */
  const sprite = (x, y, w, h, inner, cls = '', css = '', scale = 1) => `<svg class="ly ${cls}" viewBox="0 0 ${w} ${h}" focusable="false"
    style="left:${f1(x / W * 100)}%;top:${f1(y / H * 100)}%;width:${f1(w * scale / W * 1000) / 10}%;height:${f1(h * scale / H * 1000) / 10}%;${css}">${inner}</svg>`;

  const fadeStops = [[0, 1], [.25, .68], [.5, .32], [.75, .09], [1, 0]];
  const softly = (id, c, pct) => `<radialGradient id="${id}">${fadeStops.map(([o, s]) => `<stop offset="${o}" stop-opacity="${f1(pct * s) / 100}" style="stop-color:${c}"/>`).join('')}</radialGradient>`;
  const blob = (id, cx, cy, rx, ry, more = '') => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#${id})" ${more}/>`;
  const glow = (id, c, pct, cx, cy, rx, ry) => softly(id, c, pct) + blob(id, cx, cy, rx, ry);
  const down = (id, y1, y2, stops) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y1}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" style="stop-color:${c}"/>`).join('')}</linearGradient>`;

  /* ---------- land ---------- */
  /* The height of a ridge at x: waves of shrinking size added together, like real ridgelines. The ends meet. */
  function ridge(seed, base, rise, from = 0, to = W) {
    const rnd = randoms(seed), waves = [1, 3, 6, 12, 24].map((n, i) => [n * wavy, rnd() * 6.283, .5 ** i]);
    return x => {
      const wave = waves.reduce((sum, [f, o, s]) => sum + Math.sin(x * f + o) * s, 0);
      const taper = from ? Math.max(0, Math.sin((x - from) / (to - from) * Math.PI)) ** .6 : 1;      // islands slope into the water
      return base - rise * (wave + 1.6) / 3 * taper;
    };
  }
  function land(y, from = 0, to = W, floor = H + 4) {
    const over = from ? 0 : 1;                               // land that repeats overlaps by a hair, so the join never shows
    let d = `M${from - over} ${floor}`;
    if (over) d += `V${f1(y(0))}`;
    for (let x = from; x <= to; x += 6) d += `L${x} ${f1(y(x))}`;
    return `${d}${over ? 'h1' : ''}V${floor}Z`;
  }
  /* A line of treetops along a ridge: round crowns of mixed sizes. */
  function trees(seed, y, size, floor = H + 4) {
    const rnd = randoms(seed), top = x => f1(y(x) - rnd() * size * .75), first = top(0);
    let x = 0, last = first, d = `M-1 ${floor}V${first}h1`;
    while (x < W) {
      const w = Math.min(size * (.35 + rnd() ** 2 * 1.5), W - x), next = x + w >= W - size * .4 ? W : x + w, at = next === W ? first : top(next);
      d += `A${f1((next - x) * .56)} ${f1((next - x) * (.5 + rnd() * .2))} 0 0 1 ${f1(next)} ${at}`;
      x = next; last = at;
    }
    return `${d}h1V${floor}Z`;
  }
  /* A hill lit from above, with its foot fading into the mist. */
  const hill = (id, d, c, near, top) => down(id, top, top + 75, [[0, mix(air(c, near), 80, 'var(--light)')], [.35, air(c, near)], [1, mix(air(c, near), 74, 'var(--shade)')]]) + `<path d="${d}" fill="url(#${id})"/>`;
  const mist = (id, y, pct, off = 0) => softly(id, 'var(--mist)', pct) + [[180, 270, 15], [560, 300, 18], [930, 280, 14]].map(([x, rx, ry], i) => blob(id, (x + off) % 900 + 150, y + i * 3, rx, ry)).join('');
  /* Grass, rice and reeds: thin bent blades standing on a ridge. */
  function blades(seed, y, tall, every) {
    const rnd = randoms(seed);
    let d = '';
    for (let x = rnd() * every; x < W; x += every * (.5 + rnd())) {
      const h = tall * (.5 + rnd() * .6), lean = (rnd() - .5) * tall * .7, w = Math.max(.7, tall * .08), g = f1(y(x) + 2);
      d += `M${f1(x)} ${g}q${f1(lean * .2)} ${f1(-h * .6)} ${f1(lean)} ${f1(-h)}q${f1(-lean * .5 + w)} ${f1(h * .45)} ${f1(w - lean)} ${f1(h)}z`;
    }
    return d;
  }

  /* ---------- sky ---------- */
  function dots(seed, count, y1, y2, small, big) {           // three groups, so they don't all twinkle together
    const rnd = randoms(seed), groups = ['', '', ''];
    for (let i = 0; i < count; i++) {
      const r = (small + rnd() ** 3 * (big - small)).toFixed(2), x = f1(rnd() * W), y = f1(y1 + rnd() * (y2 - y1));
      groups[i % 3] += `M${x} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
    }
    return groups;
  }
  const twinkle = (groups, c) => groups.map((d, i) => layer(paint(d, c), 's-twinkle', `--s:${1.8 + i * .5}s;--d:${i * 1.1}s`)).join('');
  /* A heap of soft puffs: bright on top, shaded underneath. */
  function cloud(id, seed, cx, cy, w) {
    const rnd = randoms(seed), n = 13;
    let low = '', high = '';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) * 2 - 1, fat = 1 - t * t, x = cx + t * w * .46 + (rnd() - .5) * w * .08, r = w * (.07 + fat * .1 + rnd() * .04);
      const y = cy - fat * w * .055 * rnd() * 2;
      low += blob(`${id}l`, x, y + r * .22, r * 1.45, r * .7);
      high += blob(`${id}h`, x - r * .1, y - r * .16, r * 1.1, r * .68);
    }
    return low + high;
  }
  const clouds = (id, secs, list, cls = '') => box(`s-clouds ${cls}`, pass(`${id}g`, secs, softly(`${id}l`, 'var(--cloudlow)', 62) + softly(`${id}h`, 'var(--cloud)', 88) + list.map(([x, y, w], i) => cloud(id, i * 7 + x, x, y, w)).join('')));

  /* Sky, stars, sun or moon, clouds. The sun and moon are drawn in the middle and style.css puts them in place. */
  const sky = id => `${box('s-stars', twinkle(dots(3, 190, -130, 190, .45, 1.5), '#fffdf2') + layer(`<path d="M0 0L-46 -17" fill="none" stroke="#fffdf2" stroke-width="1.3" stroke-linecap="round"/>`, 's-shoot'))}
    ${layer(`${glow(`${id}warm`, 'var(--light)', 74, 600, 152, 380, 86)}`, 's-warm')}
    ${layer(`<g class="s-night">${glow(`${id}moon`, '#cfd0ff', 52, 600, 150, 72, 72)}<radialGradient id="${id}ball" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#fffdf1"/><stop offset=".7" stop-color="#f3ecd2"/><stop offset="1" stop-color="#cfc5b4"/></radialGradient><circle cx="600" cy="150" r="15" fill="url(#${id}ball)"/>
        <path d="M593 142q5-4 8 0q1 5-4 6q-6 0-4-6zM604 150q5-1 5 4q-3 4-6 1q-1-3 1-5zM592 153q4-2 6 2q0 4-4 4q-4-2-2-6zM605 142a1.8 1.8 0 1 0 .1 0z" fill="#b9ae9f" opacity=".42"/></g>`, 's-sun')}
    ${clouds(`${id}c1`, 260, [[240, 118, 210], [760, 96, 250], [1090, 132, 170]])}
    ${clouds(`${id}c2`, 150, [[110, 158, 220], [560, 142, 190], [900, 162, 260]])}
    ${layer(`<g class="s-day">${glow(`${id}sun`, 'var(--light)', 95, 600, 150, 74, 74)}${glow(`${id}core`, '#fffdf0', 100, 600, 150, 25, 25)}<circle cx="600" cy="150" r="13" style="fill:var(--sun)"/></g>`, 's-sun')}`;

  const birds = (at, c) => at.map(([x, y, s], i) => sprite(x, y, 20, 8, paint('M0 4Q5 0 10 5Q15 0 20 4Q14 3.5 10 8Q6 3.5 0 4Z', c), 's-flap', `--s:${.8 + i * .13}s;--d:${i * .3}s`, s)).join('');

  /* ---------- palm ---------- */
  /* Fronds are ribs with leaflets that hang. Drawn once around 0,0 (the foot), 150 high, leaning left. */
  const palmLeaves = (() => {
    let back = '', front = '';
    [[176, 70, 50], [152, 78, 44], [124, 70, 30], [92, 60, 24], [60, 72, 36], [32, 78, 48], [2, 68, 52], [-24, 46, 40], [206, 44, 40]].forEach(([deg, len, drop], i) => {
      const a = deg * Math.PI / 180, at = t => [-34 + Math.cos(a) * len * t, -146 - Math.sin(a) * len * t + drop * t * t];
      let d = '';
      for (let t = .12; t < 1; t += .062) {
        const [x, y] = at(t), [x2, y2] = at(t + .02), dir = Math.atan2(y2 - y, x2 - x), l = len * .33 * Math.sin(Math.PI * (.12 + .82 * t));
        for (const side of [-1, 1]) d += `M${f1(x)} ${f1(y)}l${f1(Math.cos(dir + side * .85) * l)} ${f1(Math.sin(dir + side * .85) * l + l * .35)}`;
      }
      const [mx, my] = at(.5), [ex, ey] = at(1), rib = `M-34 -146Q${f1(2 * mx + 17 - ex / 2)} ${f1(2 * my + 73 - ey / 2)} ${f1(ex)} ${f1(ey)}`;
      if (i % 2) back += d + rib; else front += d + rib;
    });
    return { back, front };
  })();
  const palmTrunk = 'M-4 2Q-3 -50 -15 -92Q-23 -122 -36 -146L-31 -148Q-17 -124 -8 -94Q4 -52 5 2Z';
  const palmRings = Array.from({ length: 17 }, (_, i) => { const t = i / 17, x = -34 * t ** 2.4; return `M${f1(x - 3 + t)} ${f1(-t * 142)}q3 1.4 ${f1(6 - t * 2.6)} -.4`; }).join('');
  const palm = () => `${paint(palmTrunk, thing('#8d7358'))}${stroke(palmRings, tone('#5c4836'), .8)}${stroke(palmLeaves.back, tone('#3a7331'), 1.15)}
    <g style="fill:${tone('#6d5a2c')}"><circle cx="-37" cy="-141" r="3.6"/><circle cx="-30" cy="-141" r="3.8"/><circle cx="-34" cy="-137" r="3.4"/></g>${stroke(palmLeaves.front, tone('#66a545'), 1.15)}`;

  /* ---------- Meadow: hills in the mist, balloons, wild flowers ---------- */
  const balloonShape = (id, a, b) => `<radialGradient id="${id}" cx=".62" cy=".3" r=".78"><stop offset="0" style="stop-color:${mix(thing(a), 62, 'var(--light)')}"/><stop offset=".55" style="stop-color:${thing(a)}"/><stop offset="1" style="stop-color:${mix(thing(a), 58, 'var(--shade)')}"/></radialGradient>
    <path d="M20 0C31 0 39 8 39 18.5C39 28 29 35 25 42H15C11 35 1 28 1 18.5C1 8 9 0 20 0Z" fill="url(#${id})"/>
    <path d="M20 0C12 4 9 11 9 18.5C9 28 15 36 17 42H15C11 35 1 28 1 18.5C1 8 9 0 20 0ZM20 0C17 6 16 12 16 18.5C16 28 18 36 19 42H21C22 36 24 28 24 18.5C24 12 23 6 20 0ZM20 0C28 4 31 11 31 18.5C31 28 25 36 23 42H25C29 35 39 28 39 18.5C39 8 31 0 20 0Z" opacity=".72" style="fill:${thing(b)}"/>
    ${stroke('M15.5 42L17 49M24.5 42L23 49', tone('#4a3a30'), .6)}<ellipse cx="20" cy="43" rx="3" ry="2.4" fill="#ffd98a" class="s-lamp"/>${paint('M16 49H24L23.3 55Q23 56 22 56H18Q17 56 16.7 55Z', thing('#7a5636'))}`;
  function flowers(seed, y, count) {
    const rnd = randoms(seed), kinds = [['#fffaf0', '#f4c542'], ['#f3a6c4', '#fff0b8'], ['#b39cf5', '#ffe07a'], ['#ff8a6b', '#5a2f2a'], ['#ffd84f', '#c98a1c']];
    let out = '';
    for (let i = 0; i < count; i++) {
      const x = (i + rnd() * .9) * W / count, s = .35 + rnd() ** 2 * .5, h = 6 + rnd() * 9, g = y(x) + 2, [petal, eye] = kinds[Math.floor(rnd() * kinds.length)];
      out += stroke(`M${f1(x)} ${f1(g)}q${f1(rnd() * 3 - 1.5)} ${f1(-h * .5)} 0 ${f1(-h)}`, tone('#4f7d33'), .9)
        + `<g transform="translate(${f1(x)} ${f1(g - h)}) scale(${s.toFixed(2)} ${(s * .8).toFixed(2)})">${paint('M0 0C-2.4-1.6-1.8-4.6 0-4.8C1.8-4.6 2.4-1.6 0 0C1.2-2.6 4.2-2.6 4.8-1C4.6 .9 1.9 1.4 0 0C2.8 .4 3.7 3.1 2.6 4.2C.9 4.7-.4 2.4 0 0C-.4 2.8-2.2 4.5-3.5 3.7C-4.3 2-2.4 .2 0 0C-2.8 .8-4.9-.8-4.7-2.3C-3.6-3.7-1.2-2.4 0 0Z', thing(petal))}<circle r="1.3" style="fill:${thing(eye)}"/></g>`;
    }
    return out;
  }
  function meadow(id) {
    const r = [ridge(31, 206, 46), ridge(42, 224, 48), ridge(12, 246, 46), ridge(77, 270, 40), ridge(19, 293, 20)];
    const near = [['#6f9440', 4, 7, 3.1], ['#8db552', 5, 6, 2.6]];
    return `${pass(`${id}h0`, 190, hill(`${id}g0`, land(r[0]), '#6d8fae', 34, 160))}
      ${pass(`${id}m0`, 140, mist(`${id}n0`, 212, 62), 9)}
      ${pass(`${id}h1`, 115, hill(`${id}g1`, land(r[1]), '#5f9385', 54, 178))}
      ${sprite(640, 172, 40, 56, balloonShape(`${id}b1`, '#8fd0c0', '#fffaf0'), 's-float', '--s:9s;--d:4s', .5)}
      ${pass(`${id}m1`, 80, mist(`${id}n1`, 234, 56, 240), 18)}
      ${pass(`${id}h2`, 68, hill(`${id}g2`, trees(12, r[2], 3.4), '#5b9152', 76, 200))}
      ${sprite(528, 160, 40, 56, balloonShape(`${id}b2`, '#ff9d7d', '#a99dff'), 's-float', '--s:7s', 1.25)}
      ${pass(`${id}m2`, 48, mist(`${id}n2`, 258, 42, 520), 25)}
      ${pass(`${id}h3`, 40, hill(`${id}g3`, trees(77, r[3], 7.5), '#477f3d', 93, 226))}
      ${box('s-cross', birds([[560, 172, .9], [584, 162, .75], [586, 180, .7], [608, 156, .6], [612, 186, .55]], tone('#3a3f52')), '--s:30s;--d:14s')}
      ${box('s-pass', layer(twice(`${id}h4`, hill(`${id}g4`, land(r[4]), '#7fab45', 100, 270)))
        + near.map(([c, seed, tall, every], i) => layer(twice(`${id}w${i}`, paint(blades(seed, r[4], tall * 1.7, every), tone(c))), 's-sway', `--s:${2.6 + i * .7}s;--d:${i * .9}s`)).join('')
        + layer(twice(`${id}f`, flowers(8, r[4], 110)), 's-sway', '--s:3.7s;--d:1.7s'), '--s:26s')}`;
  }

  /* ---------- Beach: swell, islands, a fishing boat and palms ---------- */
  const SEA = 206;
  function swell(seed, base, height, count) {
    const rnd = randoms(seed), parts = [count, count * 2 + 1, count * 3 + 2].map((n, i) => [n * wavy, rnd() * 6.283, [1, .45, .25][i]]);
    let d = '';
    for (let x = 0; x <= W; x += 5) d += `${x ? 'L' : 'M'}${x} ${f1(base - height * parts.reduce((s, [f, o, z]) => s + Math.sin(x * f + o) * z, 0))}`;
    return d;
  }
  /* Light on water: flat, pointed streaks that get longer and further apart towards you. */
  function glints(seed, count, spread) {
    const rnd = randoms(seed), groups = ['', '', ''];
    for (let i = 0; i < count; i++) {
      const deep = rnd() ** 1.4, y = SEA + 2 + deep * 76, x = 600 + (rnd() + rnd() - 1) * spread * (.25 + deep), l = 5 + deep * 26 * (.4 + rnd()), t = .5 + deep * 1.3;
      groups[i % 3] += `M${f1(x - l / 2)} ${f1(y)}q${f1(l / 2)} ${f1(-t)} ${f1(l)} 0q${f1(-l / 2)} ${f1(t)} ${f1(-l)} 0Z`;
    }
    return groups;
  }
  const boat = () => `${stroke('M43 9L88 34M43 9L4 36', tone('#4b4038'), .7)}${paint('M42 2H44V34H42Z', tone('#5b4a3c'))}${paint('M44 4L55 7.5L44 11Z', thing('#ffcf4d'))}
    ${paint('M24 20H46L51 36H24Z', thing('#f6f1e6'))}${paint('M21 18H49L50 21H21Z', thing('#d9654c'))}${paint('M27 24H34V29H27ZM37 24H45L46.5 29H37Z', tone('#4a6b80'))}<path d="M27 24H34V29H27ZM37 24H45L46.5 29H37Z" fill="#ffd98a" class="s-lamp"/>
    ${paint('M2 33Q22 38 50 37Q74 36 91 29Q87 44 76 52H14Q5 46 2 33Z', thing('#2f6d8c'))}${paint('M2.5 35Q22 40 50 39Q74 38 90 31.5L89 34.5Q74 41 50 42Q22 43 3.3 38Z', thing('#ffcf4d'))}${paint('M6 44Q40 48 83 44Q80 49 76 52H14Q9 49 6 44Z', tone('#1f4257'))}`;
  function beach(id) {
    const island = (seed, rise, from, to, tall = 0) => {
      const y = ridge(seed, SEA + 4, rise, from, to), rnd = randoms(seed);
      return land(x => Math.min(SEA, y(x) - rnd() * tall * Math.sin((x - from) / (to - from) * Math.PI)), from, to, SEA);
    };
    const swells = [[2, 218, 1, 23, 100], [6, 231, 2, 17, 64], [13, 248, 3.4, 12, 40]].map(([seed, base, h, n, secs], i) => {
      const line = swell(seed, base, h, n);
      return box('s-heave', pass(`${id}s${i}`, secs, paint(`${line}V${H + 10}H0Z`, see(tone('#155f7d'), 18 + i * 9)) + stroke(line, see('var(--foam)', 20 + i * 7), .5 + i * .3)), `--s:${4 + i * .7}s;--d:${i * 1.3}s`);
    });
    /* the edge of the water on the sand: a long curve with small tongues of foam */
    const edge = (seed, y, tongue) => { const w = ridge(seed, 0, tongue); let d = ''; for (let x = -20; x <= W + 20; x += 7) { const t = x / W; d += `${d ? 'L' : 'M'}${x} ${f1(y - 34 * t * t - 4 * t + w(x))}`; } return d; };
    const water = edge(61, 293, 9), froth = edge(62, 295, 8);
    return `${pass(`${id}far`, 400, paint(island(8, 38, 330, 660), air('#5c8a86', 42)) + paint(island(21, 30, 800, 1180), air('#4f8272', 56)) + paint(island(14, 54, 470, 600, 5), air('#3f7a4c', 78)))}
      ${layer(down(`${id}wat`, SEA, H, [[0, mix('var(--sky3)', 62, tone('#4fa9b8'))], [.22, tone('#3d9fb3')], [.62, tone('#2b90a8')], [1, tone('#5fc3bd')]]) + `<rect x="-60" y="${SEA}" width="${W + 120}" height="104" fill="url(#${id}wat)"/>`)}
      ${layer(glow(`${id}shine`, 'var(--light)', 52, 600, SEA + 16, 170, 60), 's-under')}
      ${swells.slice(0, 2).join('')}
      ${twinkle(glints(9, 170, 1050), see('var(--foam)', 42))}
      ${box('s-under', twinkle(glints(4, 170, 100), see('var(--light)', 92)))}
      ${box('s-cross', birds([[600, 150, 1], [632, 140, .8], [652, 158, .65]], thing('#5d6472')), '--s:28s;--d:12s')}
      ${sprite(500, 212, 92, 54, boat(), 's-sail')}
      ${swells[2]}
      ${layer(paint(`${edge(61, 288, 9)}V310H-20Z`, tone('#c9a877')) , 's-wet')}
      ${layer(paint(`${water}V310H-20Z`, see(tone('#a9e0d8'), 62)) + stroke(water, see('var(--foam)', 40), 5) + stroke(water, 'var(--foam)', 1.7) + stroke(froth, see('var(--foam)', 60), 1, 'stroke-dasharray="38 7 64 15 17 9 90 11"'), 's-lap')}
      ${layer(down(`${id}sand`, 262, 304, [[0, tone('#ecd3a0')], [1, tone('#d2ad72')]]) + `<path d="${edge(64, 302, 5)}V310H-20Z" fill="url(#${id}sand)"/>`
        + paint('M700 291q8-3 15 0q-7 2-15 0ZM930 283q5-2 10 0q-5 2-10 0ZM560 297q5-2 9 0q-4 2-9 0Z', tone('#b98f58')))}
      ${box('s-shore', layer(`<ellipse cx="1030" cy="279" rx="62" ry="4.5" opacity=".35" style="fill:var(--shade)"/><g transform="translate(1010 280) scale(1.02)">${palm()}</g>`, 's-palm', '--s:5s') + layer(`<g transform="translate(1086 276) scale(.82 .8)">${palm()}</g>`, 's-palm', '--s:4.3s;--d:2s'))}`;
  }

  /* ---------- City: a drive through Kuala Lumpur ---------- */
  function buildings(id, seed, [h1, h2], [w1, w2], c, near, lit) {
    const rnd = randoms(seed), some = (a, b) => a + rnd() * (b - a), tints = [c, mix(c, 78, '#ffffff'), mix(c, 80, '#3d5a7a')], walls = ['', '', ''];
    let shade = '', floors = '', lamps = '';
    for (let x = 0; x < W;) {
      let w = Math.round(some(w1, w2)); if (W - x - w < w1) w = W - x;
      const top = H - Math.round(some(h1, h2)), i = Math.floor(rnd() * 3);
      walls[i] += `M${x} ${H}V${top}h${w}V${H}Z`;
      if (rnd() < .35) walls[i] += `M${x + 4} ${top}v-6h${w - 8}v6Z`;
      if (rnd() < .2) walls[i] += `M${x + w / 2 - .6} ${top}v-16h1.2v16Z`;
      shade += `M${f1(x + w * .7)} ${H}V${top}H${x + w}V${H}Z`;
      const tall = rnd() < .5;                               // some have bands of glass, some have columns
      if (near > 50) { if (tall) for (let wx = x + 4; wx < x + w - 4; wx += 5) floors += `M${wx} ${top + 5}h2.4V${H}h-2.4Z`; else for (let wy = top + 6; wy < H - 4; wy += 7) floors += `M${x + 3} ${wy}h${w - 6}v3h${6 - w}Z`; }
      if (lit) for (let wx = x + 4; wx < x + w - 4; wx += 5) for (let wy = top + 6; wy < H - 4; wy += 7) if (rnd() < lit) lamps += `M${wx} ${wy}h2.4v3.2h-2.4Z`;
      x += w;
    }
    return walls.map((d, i) => paint(d, air(tints[i], near))).join('') + paint(floors, see(tone('#33566f'), 34)) + paint(shade, see('var(--shade)', 20)) + `<path d="${lamps}" fill="#ffd487" class="s-lamp"/>`;
  }
  function twinTower(id, cx, top) {
    const steel = `url(#${id})`;
    let d = `M${cx - .7} ${top + 8}L${cx} ${top - 22}L${cx + .7} ${top + 8}Z`, rows = '', last = H;
    for (const [half, off] of [[13, 58], [11.5, 42], [9.5, 30], [7, 21], [4.5, 14], [2.4, 7]]) {
      const y = top + off;
      d += `M${cx - half} ${last}V${y}h${half * 2}V${last}Z`;
      for (let row = y + 3; row < last - 1; row += 4.5) rows += `M${cx - half + 1.5} ${row}h${half * 2 - 3}v1.3h${3 - half * 2}Z`;
      last = y;
    }
    return `<path d="${d}" fill="${steel}"/>${paint(rows, see(tone('#2f4d68'), 45))}<path d="${rows}" fill="#ffe3a6" class="s-lamp" opacity=".8"/>`;
  }
  /* A small hatchback, 64 by 24, facing right. */
  const car = (id, c) => `<linearGradient id="${id}p" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:${mix(thing(c), 62, '#ffffff')}"/><stop offset=".5" style="stop-color:${thing(c)}"/><stop offset="1" style="stop-color:${mix(thing(c), 62, 'var(--shade)')}"/></linearGradient>
    <linearGradient id="${id}l"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient>
    <path d="M61 12.5L128 8V25L61 16Z" fill="url(#${id}l)" class="s-lamp"/><ellipse cx="32" cy="22.8" rx="33" ry="2" opacity=".5" fill="#11131f"/>
    <path d="M2 19.5Q.5 13 3 9.5L8 2.8Q9.5 1 12.5 1H33Q36 1 38.5 3L46.5 9.2Q58 10.2 61 12.8Q63 15 62.5 19.5Q62 20.5 60 20.5H4Q2.3 20.5 2 19.5Z" fill="url(#${id}p)"/>
    <path d="M7.5 9L11.5 3.6Q12 3 13 3H22V9.2ZM24 3H32.5Q34.5 3 36.5 4.5L42.5 9.4L24 9.2Z" style="fill:${mix('#1d2838', 78, 'var(--sky2)')}"/><path d="M23 9.5V19M26 11.6H30" fill="none" stroke="#11131f" stroke-width=".6" opacity=".5"/>
    <path d="M56 12.2Q60 12.4 61.5 14.6L57 14.5Z" fill="#fff8e6"/><path d="M2.2 11H5V14.8H1.5Z" fill="#e0452f"/>
    ${[14, 50].map(x => `<g transform="translate(${x} 18.8)"><circle r="5" fill="#15171f"/><g class="s-wheel"><circle r="3.2" fill="#c9ccd6"/><path d="M-3 0H3M-1.5 -2.6L1.5 2.6M1.5 -2.6L-1.5 2.6" stroke="#15171f" stroke-width=".9"/></g></g>`).join('')}`;
  function city(id) {
    const road = 268, posts = [100, 300, 500, 700, 900, 1100];
    const lampPosts = posts.map(x => paint(`M${x} ${road}V216Q${x} 212 ${x + 5} 212H${x + 17}V213.5H${x + 5}Q${x + 1.5} 213.5 ${x + 1.5} 217V${road}Z`, tone('#7b8494'))
      + `<g class="s-lamp">${blob(`${id}lamp`, x + 15, 215, 24, 20)}${blob(`${id}lamp`, x + 15, 273, 58, 5, 'opacity=".45"')}<rect x="${x + 10}" y="213" width="8" height="1.6" fill="#fff0c4"/></g>`).join('');
    const marks = Array.from({ length: 20 }, (_, i) => `M${i * 60} 281.6h26l1.5 1.4h-26Z`).join('');
    const hedge = ridge(23, 267, 9);
    return `${layer(`<g class="s-lamp">${glow(`${id}haze`, '#f0a765', 40, 686, 264, 430, 110)}</g>`)}
      ${pass(`${id}b0`, 240, buildings(`${id}b0`, 11, [58, 104], [16, 34], '#8da5bd', 34, 0))}
      ${layer(`<linearGradient id="${id}st" x1="0" x2="1"><stop offset="0" style="stop-color:${mix(air('#e3ebf2', 74), 74, 'var(--light)')}"/><stop offset="1" style="stop-color:${air('#7f97ae', 74)}"/></linearGradient>
        <path d="M868 300L874 158L880 128L887 118L888 84L889 118L895 132L901 160L908 300Z" fill="url(#${id}st)"/>${paint('M888 118L880 128L884 176L878 236L886 300H908L901 160L895 132Z', see('var(--shade)', 20))}${stroke('M874 158L884 176L901 160M872 208L878 236L904 212', see('var(--light)', 45), .7)}
        <path d="M601 300L603.4 172H606.6L609 300Z" fill="url(#${id}st)"/><path d="M596 166Q605 178 614 166L612 159H598ZM600 159L601.5 152H608.5L610 159ZM604 152L604.7 128H605.3L606 152Z" fill="url(#${id}st)"/><path d="M597 163.5H613V165H597Z" fill="#ffe3a6" class="s-lamp"/>
        ${twinTower(`${id}st`, 664, 146)}${twinTower(`${id}st`, 708, 146)}${paint('M676 204h20v3h-20ZM677 216l9-9 9 9-1.2 1-7.8-7.8-7.8 7.8Z', air('#c4d0da', 74))}
        <circle cx="888" cy="85" r="1.7" fill="#ff6f61" class="s-blink"/><circle cx="605" cy="128" r="1.5" fill="#ff6f61" class="s-blink"/>`)}
      ${pass(`${id}m`, 170, mist(`${id}mi`, 246, 40))}
      ${pass(`${id}b1`, 90, buildings(`${id}b1`, 27, [48, 92], [18, 40], '#8fa3b5', 66, .26))}
      ${pass(`${id}b2`, 46, buildings(`${id}b2`, 5, [36, 62], [26, 58], '#a8a5a0', 90, .22))}
      ${pass(`${id}t`, 24, hill(`${id}tg`, trees(23, hedge, 9), '#4f8a44', 100, 248))}
      ${layer(down(`${id}rd`, road, H, [[0, tone('#7b7f8c')], [1, tone('#565a68')]]) + `<rect x="-60" y="${road}" width="${W + 120}" height="42" fill="url(#${id}rd)"/><rect x="-60" y="${road - 1}" width="${W + 120}" height="2" style="fill:${tone('#c3c5cb')}"/>`)}
      ${pass(`${id}r`, 14, softly(`${id}lamp`, '#ffdf9c', 80) + lampPosts + paint(marks, see('#ffffff', 78)))}
      ${[[690, 13, '#d95a4a'], [830, 3, '#eef0f4'], [400, 23, '#6fb3a8']].map(([x, d, c], i) => box('s-back', sprite(x, 259, 64, 24, car(`${id}k${i}`, c), '', '', .75), `--s:32s;--d:${d}s`)).join('')}
      ${sprite(520, 263, 64, 24, car(`${id}my`, '#a99dff'), 's-rumble', '', 1.25)}`;
  }

  /* ---------- Village: kampung houses, paddy fields and a wau ---------- */
  /* 104 by 64, standing on y = 62 */
  const kampungHouse = (id, wall, roof) => {
    const planks = Array.from({ length: 5 }, (_, i) => `M16 ${27 + i * 3}H74`).join(''), ribs = Array.from({ length: 14 }, (_, i) => `M${20 + i * 4.3} ${5.6}L${11 + i * 5.7} 25`).join('');
    const window = x => paint(`M${x} 27h7v11h-7Z`, tone('#3b2a22')) + `<path d="M${x} 27h7v11h-7Z" fill="#ffcf7a" class="s-lamp"/>` + paint(`M${x - 3} 26.6h2.8v11.8h-2.8ZM${x + 7.2} 26.6h2.8v11.8h-2.8Z`, thing('#5f8f8a')) + stroke(`M${x} 34.5h7M${x + 2.3} 34.5v3.4M${x + 4.6} 34.5v3.4`, tone('#e9dcc3'), .6);
    return `<linearGradient id="${id}r" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:${mix(thing(roof), 76, 'var(--light)')}"/><stop offset="1" style="stop-color:${mix(thing(roof), 80, 'var(--shade)')}"/></linearGradient>
      <ellipse cx="52" cy="62" rx="50" ry="3.4" opacity=".4" style="fill:var(--shade)"/>${paint('M18 43H92V58H18Z', see('var(--shade)', 45))}
      ${paint('M16 42h3v20h-3ZM31 42h2.6v19h-2.6ZM46 42h3v20h-3ZM60 42h2.6v19h-2.6ZM73 42h3v20h-3ZM91 42h2.6v20h-2.6Z', thing('#7a5c43'))}
      ${paint('M15 24H75V42H15Z', thing(wall))}${stroke(planks, tone('#8a6440'), .5, 'opacity=".55"')}${window(22)}${window(38)}${window(55)}
      ${paint('M75 26H93V42H75Z', mix(tone('#5a4030'), 82, 'var(--shade)'))}${paint('M80 28h7v14h-7Z', tone('#8a5a38'))}<path d="M75 26H93V42H75Z" fill="#ffc46b" class="s-lamp" opacity=".28"/>
      ${paint('M13 41.4H95V44H13Z', thing('#8d6b4c'))}${stroke('M77 35.5H79.5M88 35.5H94M77 35.5V42M89.5 35.5V42M91.8 35.5V42M94 35.5V42', thing('#d9c5a2'), .8)}
      ${stroke('M94 43L101 62M97.5 43L104 62M95.6 47h3.4M97 51h3.6M98.5 55h3.6M100 59h3.6', thing('#8d6b4c'), 1)}
      ${paint('M70 27L77 16H92L100 28.5Z', mix(thing(roof), 78, 'var(--shade)'))}<path d="M7 26.5Q15 18 18.6 5Q48 3.4 77.4 5Q81 18 89 26.5Z" fill="url(#${id}r)"/>${stroke(ribs, see('var(--shade)', 34), .5)}
      ${stroke('M18 5Q48 3.2 78 5', mix(thing(roof), 60, 'var(--light)'), 1.4)}${stroke('M18.6 5L16.5 1.500M77.4 5L79.5 1.5', thing('#7a5c43'), 1.2)}`;
  };
  /* The moon kite of the east coast (wau bulan), 60 by 80: a wide wing, a moon below it and tassels */
  const wau = () => `<g transform="rotate(16 30 40)">${stroke('M30 -2V78', thing('#7a5536'), 1.3)}${paint('M-4 27Q10 7 30 6Q50 7 64 27Q48 38 30 38Q12 38 -4 27Z', thing('#c93a3a'))}${paint('M3 26.500Q14 11 30 10Q46 11 57 26.500Q45 34.5 30 34.500Q15 34.5 3 26.500Z', thing('#f7c548'))}
    ${paint('M9 25.500Q18 15 30 13.500Q42 15 51 25.500Q42 31 30 31Q18 31 9 25.500Z', thing('#c93a3a'))}${stroke('M14 25Q20 18 26 24M46 25Q40 18 34 24M30 15V30', thing('#f7c548'), 1.1)}
    ${paint('M8 46A22 22 0 1 0 52 46A23 17 0 0 1 8 46Z', thing('#c93a3a'))}${paint('M12 54A18.5 18.5 0 0 0 48 54A22 14 0 0 1 12 54Z', thing('#f7c548'))}${stroke('M8 46q-5 6-2 13M52 46q5 6 2 13', thing('#a99dff'), 1.4)}${stroke('M21 5Q30 -3 39 5', thing('#7a5536'), 1)}</g>`;
  function village(id) {
    const far = ridge(31, 208, 58), mid = ridge(63, 226, 40), wood = ridge(12, 246, 20), yard = ridge(5, 250, 3);
    const strips = [[254, 5, 2.2, 58, 'far'], [267, 8, 3, 38], [281, 11, 3.8, 26], [298, 16, 4.8, 18]];
    const palmAt = (x, y, s, flip = '') => `<use href="#${id}palm" transform="translate(${x} ${y}) scale(${flip}${s} ${s})"/>`;
    const place = (x, y, s, i, wall, roof) => `<g transform="translate(${x} ${y - 62 * s}) scale(${s})">${kampungHouse(`${id}k${i}`, wall, roof)}</g>`;
    return `${pass(`${id}h0`, 190, hill(`${id}g0`, land(far), '#5f88a0', 38, 158))}
      ${pass(`${id}m0`, 140, mist(`${id}n0`, 214, 58), 12)}
      ${pass(`${id}h1`, 115, hill(`${id}g1`, trees(63, mid, 3.2), '#4f8a72', 62, 186))}
      ${pass(`${id}m1`, 88, mist(`${id}n1`, 232, 48, 300), 30)}
      ${box('s-kitespot', box('s-float s-wau', layer(stroke('M600 172Q560 230 470 290', see(thing('#fff8ea'), 70), .7)) + sprite(577, 120, 60, 80, wau(), '', '', .76), '--s:6s'))}
      ${pass(`${id}h2`, 74, hill(`${id}g2`, trees(12, wood, 7), '#4a8140', 84, 220))}
      ${layer(down(`${id}wat`, 248, H, [[0, mix('var(--sky3)', 80, tone('#7fa0a0'))], [1, mix('var(--sky2)', 72, tone('#5f8080'))]]) + `<rect x="-60" y="248" width="${W + 120}" height="60" fill="url(#${id}wat)"/>`)}
      ${pass(`${id}v`, 58, hill(`${id}yg`, land(yard, 0, W, 257), '#6f9a48', 96, 244)
        + `<defs><g id="${id}palm">${palm()}</g></defs>${palmAt(470, 251, .5)}${palmAt(735, 250, .62, '-')}${palmAt(150, 251, .56)}${palmAt(905, 251, .48)}${palmAt(1105, 250, .6, '-')}`
        + `${place(560, 253, .92, 1, '#c99a63', '#a4553d')}${place(205, 253, .78, 2, '#e0c08c', '#7d6a62')}${place(965, 253, .84, 3, '#b98a5c', '#96503c')}${palmAt(680, 253, .46)}${palmAt(325, 253, .5, '-')}`)}
      ${box('s-cross', birds([[560, 196, .7], [582, 188, .6], [596, 200, .55]], tone('#f4f4f0')), '--s:34s;--d:16s')}
      ${strips.map(([base, tall, every, secs], i) => {
        const y = ridge(40 + i, base, 2 + i * .6), c = ['#8fb84a', '#86b843', '#7bb03c', '#6aa234'][i];
        const bank = down(`${id}p${i}`, base - 4, base + 7, [[0, tone(c)], [1, mix(tone(c), 62, 'var(--shade)')]]) + `<path d="${land(y, 0, W, base + 3 + i * 1.5)}" fill="url(#${id}p${i})"/>`;
        return box('s-pass', layer(twice(`${id}s${i}`, bank + paint(blades(50 + i, y, tall, every), tone(c)))) + layer(twice(`${id}t${i}`, paint(blades(70 + i, y, tall * 1.1, every * 1.2), mix(tone(c), 72, 'var(--light)'))), 's-sway', `--s:${2.8 + i * .5}s;--d:${i * .8}s`), `--s:${secs}s`);
      }).join('')}
      ${box('s-stars s-flies', twinkle(dots(21, 40, 222, 284, .9, 1.7), '#ffe98a'))}`;
  }

  const draw = { meadow, beach, city, village }, made = {};
  return {
    names: { meadow: 'Meadow', beach: 'Beach', city: 'City', village: 'Village' },
    /* id keeps two copies on one page apart. moving: false gives the same picture standing still. */
    html(name, id, moving) {
      const k = name + id;
      made[k] ||= `<div class="s-sky"></div><div class="stage">${sky(id)}${draw[name](id)}</div>`;
      return `<div class="scene sc-${name} ${moving ? 'moving' : ''}" aria-hidden="true">${made[k]}</div>`;
    }
  };
})();
