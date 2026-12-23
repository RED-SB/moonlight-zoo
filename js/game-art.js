// Pictures for the game. Real pictures come from assets/; when one is missing, Art.pic() swaps in a simple drawn stand-in.
// Also holds the small drawn icons (tools, ingredients), the constellations and the foreground clouds.
window.Art = (() => {
  const E = (x, y, rx, ry, f, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${more}/>`;
  const R = (x, y, w, h, r, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
  const P = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
  const L = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const uri = s => 'data:image/svg+xml,' + encodeURIComponent(s);
  const INK = '#38305c';

  // ---- stand-in animals: 700 x 700, feet at y 665
  function face(mood, x, y, gap, s = 1, ink = INK) {
    const eye = dx => mood === 'happy' ? L(`M${x + dx - 17 * s} ${y + 6}q${17 * s} ${-24 * s} ${34 * s} 0`, ink, 9 * s)
      : E(x + dx, y, 13 * s, 17 * s, ink) + E(x + dx + 4 * s, y - 6 * s, 5 * s, 6 * s, '#fff');
    const brow = mood === 'sick' ? L(`M${x - gap - 20 * s} ${y - 26 * s}l${32 * s} ${-13 * s}M${x + gap + 20 * s} ${y - 26 * s}l${-32 * s} ${-13 * s}`, ink, 7 * s) : '';
    const my = y + 48 * s, m = mood === 'sick' ? L(`M${x - 16 * s} ${my + 8}q${16 * s} ${-16 * s} ${32 * s} 0`, ink, 7 * s)
      : mood === 'happy' ? P(`M${x - 24 * s} ${my - 8}h${48 * s}q${-6 * s} ${32 * s} ${-24 * s} ${32 * s}t${-24 * s} ${-32 * s}z`, '#b5506a') : L(`M${x - 17 * s} ${my}q${17 * s} ${14 * s} ${34 * s} 0`, ink, 7 * s);
    return eye(-gap) + eye(gap) + brow + m + E(x - gap - 26 * s, y + 30 * s, 18 * s, 11 * s, '#f0897f', 'opacity=".45"') + E(x + gap + 26 * s, y + 30 * s, 18 * s, 11 * s, '#f0897f', 'opacity=".45"');
  }
  const legs = (xs, w, y, c, foot = c) => xs.map(x => R(x - w / 2, y, w, 665 - y, w / 2.4, c) + E(x, 650, w / 1.7, 16, foot)).join('');
  const ears = (x, y, dx, r, c, inner) => [-1, 1].map(s => E(x + s * dx, y, r, r, c) + E(x + s * dx, y + 3, r * .55, r * .55, inner)).join('');
  const DRAW = {
    owl: m => E(350, 440, 190, 225, '#8d79c9') + E(350, 490, 125, 155, '#efe5fb') + P('M190 250l20-90 90 60zM510 250l-20-90-90 60z', '#8d79c9') + E(275, 340, 78, 78, '#fff') + E(425, 340, 78, 78, '#fff') + face(m, 350, 340, 72, 1.5).replace(/#f0897f/g, 'none') + P('M328 380h44l-22 40z', '#f6b34c') + E(180, 470, 45, 110, '#7763b5') + E(520, 470, 45, 110, '#7763b5') + L('M300 655h50M360 655h50', '#f6b34c', 20),
    giraffe: m => legs([250, 310, 410, 460], 38, 470, '#f3c66d', '#8a5a3c') + E(350, 450, 150, 88, '#f3c66d') + P('M400 440L420 170h75l10 270z', '#f3c66d') + [[270, 430, 28], [330, 480, 24], [350, 410, 26], [445, 380, 22], [465, 300, 20], [440, 240, 16]].map(a => E(a[0], a[1], a[2], a[2] * .8, '#b97a45')).join('') + L('M425 80v-45M485 80v-45', '#b97a45', 16) + E(425, 35, 14, 14, '#8a5a3c') + E(485, 35, 14, 14, '#8a5a3c') + E(375, 110, 36, 18, '#f3c66d') + E(535, 110, 36, 18, '#f3c66d') + E(455, 130, 80, 78, '#f8d68a') + E(455, 178, 62, 42, '#fdebc0') + face(m, 455, 118, 36, .9),
    lion: m => legs([250, 440], 70, 510, '#f0b85e', '#fbdc9a') + E(350, 520, 150, 125, '#f0b85e') + [...Array(12)].map((_, i) => E(350 + 150 * Math.cos(i * .5236), 265 + 150 * Math.sin(i * .5236), 66, 66, '#b96b3c')).join('') + E(350, 265, 160, 160, '#b96b3c') + ears(350, 150, 105, 36, '#f0b85e', '#fbdc9a') + E(350, 275, 135, 125, '#f8cf80') + E(350, 330, 56, 40, '#fff0cf') + P('M330 300h40l-20 22z', '#7a4630') + face(m, 350, 265, 62, 1.1),
    elephant: m => legs([210, 300, 420, 500], 82, 500, '#94a0c8', '#d9def2') + E(355, 440, 230, 165, '#a7b3d8') + E(170, 270, 95, 120, '#94a0c8') + E(470, 270, 95, 120, '#94a0c8') + E(175, 275, 62, 85, '#e4c3dc') + E(465, 275, 62, 85, '#e4c3dc') + E(320, 260, 135, 130, '#b8c3e4') + face(m, 320, 235, 64, 1.1) + L('M320 290q-10 90 0 140t60 60', '#a7b3d8', 62),
    penguin: m => E(350, 400, 190, 255, '#4d5a92') + E(350, 440, 140, 205, '#fff') + E(350, 270, 135, 105, '#fff') + E(170, 430, 38, 130, '#424d80', 'transform="rotate(14 170 430)"') + E(530, 430, 38, 130, '#424d80', 'transform="rotate(-14 530 430)"') + face(m, 350, 260, 62, 1.2) + P('M318 292h64l-32 34z', '#f6b34c') + E(285, 648, 56, 20, '#f6b34c') + E(415, 648, 56, 20, '#f6b34c'),
    polarbear: m => legs([255, 445], 92, 500, '#eef0fa', '#fff') + E(350, 480, 180, 165, '#f5f6fd') + ears(350, 135, 110, 42, '#eef0fa', '#c9cde6') + E(350, 240, 165, 145, '#fff') + E(350, 300, 68, 48, '#edeffa') + E(350, 278, 24, 16, INK) + face(m, 350, 230, 74, 1.1),
    seal: m => E(360, 560, 270, 105, '#a9bdd6') + P('M560 560q110-90 120-20t-110 90z', '#8fa5c2') + E(270, 390, 160, 210, '#b9cbe0') + E(270, 480, 110, 130, '#dfeaf4') + E(160, 610, 90, 32, '#8fa5c2', 'transform="rotate(-20 160 610)"') + E(400, 620, 90, 32, '#8fa5c2') + face(m, 270, 320, 66, 1.3) + L('M190 372l-60-10M190 388l-58 8M350 372l60-10M350 388l58 8', '#71829c', 5),
    redpanda: m => L('M480 580q170-10 130-210', '#c4643a', 90) + L('M560 562l38-60M590 470l40-20', '#f0b98c', 24) + legs([275, 425], 66, 520, '#4b332f') + E(350, 490, 145, 140, '#c4643a') + ears(350, 165, 125, 50, '#c4643a', '#fff3e4') + E(350, 270, 165, 135, '#cf6f42') + E(275, 320, 60, 48, '#fff3e4') + E(425, 320, 60, 48, '#fff3e4') + E(350, 330, 55, 42, '#fff3e4') + E(350, 303, 18, 12, INK) + face(m, 350, 265, 70, 1.1),
    sloth: m => E(350, 480, 190, 185, '#a48c72') + L('M200 420q-90 80-40 190M500 420q90 80 40 190', '#927a62', 66) + E(350, 250, 165, 145, '#b29a80') + E(350, 265, 128, 108, '#f3e4cd') + E(280, 262, 46, 28, '#7d654f', 'transform="rotate(20 280 262)"') + E(420, 262, 46, 28, '#7d654f', 'transform="rotate(-20 420 262)"') + E(350, 290, 22, 15, INK) + face(m, 350, 258, 66, 1.05) + E(280, 650, 55, 18, '#927a62') + E(420, 650, 55, 18, '#927a62'),
    frog: m => E(180, 590, 95, 70, '#6fb56c') + E(520, 590, 95, 70, '#6fb56c') + E(350, 480, 215, 180, '#86c97e') + E(350, 550, 145, 105, '#dcf2c4') + E(225, 290, 72, 72, '#86c97e') + E(475, 290, 72, 72, '#86c97e') + E(225, 290, 48, 48, '#fff') + E(475, 290, 48, 48, '#fff') + face(m, 350, 290, 125, 1.4).replace(/y="\d+"/g, '') + E(230, 652, 70, 16, '#6fb56c') + E(470, 652, 70, 16, '#6fb56c'),
    flamingo: m => L('M330 440v215M390 440l40 90-40 60', '#e08a7d', 18) + E(330, 652, 45, 12, '#e08a7d') + E(330, 390, 160, 100, '#f5a99b') + E(270, 380, 100, 62, '#ee9686') + L('M450 380q110-90 10-170t-10-110', '#f5a99b', 50) + E(440, 110, 72, 66, '#f8bcb0') + P('M375 100l-80 40q10 34 50 28l42-22z', '#fbe6df') + P('M295 140q-8 40 30 30z', INK) + face(m, 445, 100, 30, .8),
    otter: m => L('M470 600q130 20 150-70', '#7d5a45', 56) + E(350, 480, 150, 180, '#8f6a52') + E(350, 510, 100, 135, '#ecd6bd') + ears(350, 165, 120, 30, '#7d5a45', '#d9b698') + E(350, 260, 155, 130, '#9a745b') + E(350, 310, 95, 66, '#f3e3cf') + E(350, 288, 26, 17, INK) + face(m, 350, 250, 72, 1.1) + E(255, 470, 34, 74, '#7d5a45', 'transform="rotate(-24 255 470)"') + E(445, 470, 34, 74, '#7d5a45', 'transform="rotate(24 445 470)"') + E(290, 650, 58, 18, '#7d5a45') + E(410, 650, 58, 18, '#7d5a45'),
  };
  const whale = m => svg(1200, 700, P('M980 420q90-40 80-190-90 10-110 70-60-60-130-40 10 120 120 170z', '#7f8fd0') + E(520, 430, 470, 235, '#8fa0de') + P('M75 500q180 165 450 165t420-120q-420 60-870-45z', '#e9ecfb') + E(520, 620, 130, 42, '#7f8fd0', 'transform="rotate(14 520 620)"') + E(720, 330, 36, 36, '#ffe9b0') + P('M720 296a36 36 0 1 0 34 48 30 30 0 1 1-34-48z', '#8fa0de') + face(m, 280, 430, 110, 1.7));

  function hailey(pose) {
    const shut = pose === 'asleep', arm = pose === 'wave' || pose === 'happy';
    const step = pose === 'walk-a' ? 1 : pose === 'walk-b' ? -1 : 0;
    return svg(900, 1170, P('M250 420q-40 400 40 480h320q80-80 40-480z', '#2a2129') + R(370 - step * 14, 900, 70, 170 - Math.max(0, step) * 30, 30, '#b99be0') + R(460 + step * 14, 900, 70, 170 + Math.min(0, step) * 30, 30, '#b99be0') + E(400 - step * 14, 1090 - Math.max(0, step) * 30, 52, 26, '#f8cd62') + E(500 + step * 14, 1090 + Math.min(0, step) * 30, 52, 26, '#f8cd62')
      + P('M370 610h160l70 310q-150 40-300 0z', '#fffaf6') + P('M405 610h90l-45 120z', '#c7a5e8') + L('M395 615q5 130 55 140t55-140', '#6b56a8', 14) + E(450, 765, 22, 22, '#83d6c8')
      + L(arm ? 'M375 660q-90-10-130-110' : 'M375 660l-80 120', '#fffaf6', 60) + E(arm ? 240 : 290, arm ? 535 : 790, 32, 32, '#f8d2b8') + L(pose === 'watch' ? 'M525 660q70 30 30 80' : pose === 'happy' ? 'M525 660q90-10 130-110' : 'M525 660l80 120', '#fffaf6', 60)
      + (pose === 'happy' ? E(660, 535, 32, 32, '#f8d2b8') + R(612, 560, 62, 44, 12, '#ff7fb0') : pose === 'watch' ? E(545, 760, 32, 32, '#f8d2b8') + R(530, 710, 62, 44, 12, '#ff7fb0') : E(610, 790, 32, 32, '#f8d2b8') + R(575, 725, 62, 44, 12, '#ff7fb0'))
      + E(450, 400, 235, 225, '#2a2129') + E(450, 440, 195, 165, '#fbd9c0') + P('M250 400q20-190 200-190t200 190q-90-20-190-130-90 110-210 130z', '#2a2129')
      + (shut || pose === 'happy' ? L('M330 450q32 26 64 0M506 450q32 26 64 0', INK, 10) : E(362, 445, 30, 40, '#3b2620') + E(538, 445, 30, 40, '#3b2620') + E(372, 430, 11, 14, '#fff') + E(548, 430, 11, 14, '#fff'))
      + L('M420 520q30 22 60 0', '#a8483f', 8) + E(310, 505, 32, 20, '#f39a90', 'opacity=".6"') + E(590, 505, 32, 20, '#f39a90', 'opacity=".6"'));
  }

  // ---- stand-in places
  const LAND = { savanna: ['#5d63ad', '#c8a8d8', '#c9b06e', '#a8935a'], ice: ['#4f6db4', '#bfe3ee', '#e6f3fb', '#b9d6ea'], rainforest: ['#38508c', '#7fb7a8', '#5d9a72', '#467e61'], lake: ['#3f4796', '#a99fd8', '#86b7cf', '#9a92cc'], zoo: ['#454389', '#c0a6e0', '#dcd3f3', '#b9a9e2'] };
  function scene(name) {
    const [a, b, c, d] = LAND[name] || LAND.zoo;
    const stars = [...Array(46)].map((_, i) => E((i * 397) % 1920, (i * 173) % 520, 2 + i % 3, 2 + i % 3, '#fff', 'opacity=".7"')).join('');
    return svg(1920, 1080, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".68" stop-color="${b}"/></linearGradient></defs><rect width="1920" height="1080" fill="url(#g)"/>${stars}${E(1420, 210, 95, 95, '#ffe9b0')}${E(300, 760, 520, 150, d)}${E(1000, 780, 600, 130, d)}${E(1700, 750, 520, 170, d)}<rect y="730" width="1920" height="350" fill="${c}"/>${E(500, 740, 700, 60, c)}${E(1500, 740, 700, 50, c)}${E(620, 930, 260, 26, d, 'opacity=".5"')}${E(1380, 1000, 320, 26, d, 'opacity=".5"')}`);
  }

  function standin(src) {
    const n = src.split('/').pop().replace(/\.\w+$/, '');
    if (src.includes('/scenes/')) return uri(scene(n));
    if (src.includes('/hailey/')) return uri(hailey(n));
    const [who, mood] = n.split('-');
    return uri(who === 'whale' ? whale(mood) : svg(700, 700, DRAW[who](mood)));
  }
  const known = {};                                            // sources that already failed, so the swap happens once
  function setPic(img, src) {
    img.alt = ''; img.draggable = false;
    img.onerror = () => { img.onerror = null; img.src = known[src] = standin(src); };
    img.src = known[src] || (window.PREVIEW_FILES && window.PREVIEW_FILES[src]) || src;
    return img;
  }
  const pic = src => setPic(new Image(), src);
  const animal = (name, mood) => pic(`assets/animals/${name}-${mood}.webp`);
  const haileyPic = pose => pic(`assets/hailey/${pose}.webp`);

  // ---- small icons, 100 x 100
  const ICON = {
    stethoscope: L('M26 12v22a20 20 0 0 0 40 0V12', '#5a4f9e', 7) + L('M46 54v10a19 19 0 0 0 38 0v-8', '#5a4f9e', 7) + E(26, 12, 6, 6, '#2b2a63') + E(66, 12, 6, 6, '#2b2a63') + E(84, 46, 14, 14, '#9fd8dc') + E(84, 46, 7, 7, '#fff'),
    thermometer: `<g transform="rotate(35 50 50)">${R(39, 4, 22, 72, 11, '#fff', 'stroke="#5a4f9e" stroke-width="5"')}${E(50, 80, 17, 17, '#f0785f', 'stroke="#5a4f9e" stroke-width="5"')}${R(46, 34, 8, 44, 4, '#f0785f')}${L('M64 22h7M64 34h7M64 46h7', '#5a4f9e', 4)}</g>`,
    magnifier: L('M62 62l26 26', '#e0a64a', 14) + E(42, 42, 30, 30, '#d9f3f4', 'stroke="#5a4f9e" stroke-width="8"') + L('M26 38a18 18 0 0 1 14-14', '#fff', 6),
    honey: P('M24 34h52q12 28 0 56H24q-12-28 0-56z', '#f6b23c') + P('M24 34h52l4 18q-10 14-18 2t-16 4-14-2-12 2z', '#ffd77d') + R(20, 20, 60, 16, 8, '#8a5a3c') + E(50, 70, 15, 11, '#fff3d1'),
    mint: P('M48 92Q6 74 14 24q40 8 38 60z', '#63b78b') + P('M52 86Q48 40 86 16q14 46-28 70z', '#86d0a4') + L('M48 88Q38 60 24 38M56 82q4-26 22-48', '#3f8e67', 3.5),
    berry: L('M50 32q2-16 16-20', '#4c9470', 5) + [[34, 50], [64, 46], [50, 72]].map(([x, y]) => E(x, y, 20, 20, '#7d5fd0') + `<path d="M${x} ${y - 9}l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z" fill="#ffe9b0"/>`).join(''),
    water: P('M20 34h52v34q0 22-26 22T20 68z', '#fff', 'stroke="#7fb9d0" stroke-width="4"') + P('M24 46q12-6 22 0t22 0v22q0 18-22 18T24 68z', '#9fd8ec') + L('M72 42q18-2 16 14t-18 12', '#7fb9d0', 6) + L('M36 24q-6-8 0-16M54 24q-6-8 0-16', '#d5cbee', 5),
    map: P('M10 24l26-10 28 10 26-10v62L64 86 36 76 10 86z', '#ffe9b0') + L('M22 64q14-22 28-8t28-26', '#5a4f9e', 6, 'stroke-dasharray="2 11"'),
    help: L('M34 36q0-18 17-18t17 16-17 18v10', 'currentColor', 11) + E(51, 82, 7, 7, 'currentColor'),
    back: L('M60 20L30 50l30 30', 'currentColor', 12),
    star: P('M50 8l12 27 30 3-22 20 6 30-26-15-26 15 6-30L8 38l30-3z', 'currentColor', 'stroke="currentColor" stroke-width="8" stroke-linejoin="round"'),
    watch: R(34, 2, 32, 96, 10, '#ff9cc2') + R(14, 24, 72, 52, 17, '#ff7fb0') + R(22, 32, 56, 36, 10, '#fff') + `<g class="beep">${E(38, 50, 5, 5, '#2b2a63')}${E(50, 50, 5, 5, '#2b2a63')}${E(62, 50, 5, 5, '#2b2a63')}</g>`,
    heart: P('M50 88Q8 58 8 34 8 12 28 12q14 0 22 14Q58 12 72 12q20 0 20 22 0 24-42 54z', '#ee8a86'),
    zzz: L('M18 60h26L18 90h26M54 22h30L54 56h30', 'currentColor', 9),
  };
  const icon = n => svg(100, 100, ICON[n]).replace('<svg ', '<svg aria-hidden="true" focusable="false" ');

  // ---- one constellation per animal: strokes of x,y points in a 100 x 100 box
  const STARS = {
    giraffe: ['12,92 20,62 52,58 66,20 84,14 90,26 74,30', '52,58 56,92'],
    lion: ['34,40 28,18 50,8 72,18 68,40 50,50 34,40', '50,50 46,70 20,90', '46,70 78,90'],
    elephant: ['8,80 18,46 26,22 54,16 80,34 84,88', '26,22 40,48 54,16', '18,46 42,56 44,88'],
    penguin: ['50,8 28,34 26,74 42,92 60,92 74,74 72,34 50,8', '28,34 10,60', '72,34 90,60'],
    polarbear: ['10,44 24,26 40,32 78,28 92,52 84,86', '40,32 44,58 34,86', '44,58 78,60 84,86'],
    seal: ['14,34 28,16 42,34 46,60 78,72 94,54', '42,34 26,62 14,80', '26,62 46,60', '78,72 94,88'],
    redpanda: ['16,12 30,28 54,28 68,12 64,48 42,58 20,48 16,12', '42,58 48,88 80,86 92,56'],
    sloth: ['6,14 94,14', '20,14 26,46 50,60 74,46 80,14', '38,82 50,60 62,82 38,82'],
    frog: ['18,30 32,22 42,36 60,36 70,22 84,30 80,60 50,72 22,60 18,30', '22,60 8,88 32,86', '80,60 94,88 70,86'],
    flamingo: ['20,26 34,12 48,22 38,42 52,56 84,52 70,70 52,56', '60,64 58,94 72,94'],
    otter: ['26,20 42,10 56,24 50,44 62,68 92,86', '50,44 30,52', '26,20 32,36 50,44', '62,68 40,88'],
    whale: ['4,56 20,34 54,30 78,46 92,28', '78,46 98,44', '4,56 28,74 58,68 78,46', '40,72 46,90'],
  };
  function constellation(name, lit) {
    const seen = {}, dots = [];
    STARS[name].join(' ').split(' ').forEach(p => { if (!seen[p]) { seen[p] = 1; const [x, y] = p.split(','); dots.push(`<circle cx="${x}" cy="${y}" r="${dots.length % 3 ? 2.6 : 3.8}" style="--i:${dots.length}"/>`); } });
    return `<svg class="con${lit ? ' lit' : ''}" data-con="${name}" viewBox="-5 -5 110 110" aria-hidden="true">${STARS[name].map(s => `<polyline points="${s}" pathLength="1"/>`).join('')}${dots.join('')}</svg>`;
  }

  // ---- the edge of the cloud each place stands on; it drifts past in front (tile 1000 x 120)
  const PUFF = { savanna: ['#f3e3f4', '#b99bd0'], ice: ['#f7fbff', '#a9c0e4'], rainforest: ['#dfeaf0', '#7f9dbd'], lake: ['#e6e2fb', '#9385cc'] };
  const fore = area => {
    const [a, b] = PUFF[area], puffs = [[0, 150, 118], [150, 164, 104], [330, 138, 112], [500, 170, 120], [690, 146, 116], [860, 168, 106], [1000, 150, 118]];
    return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="120" viewBox="0 0 1000 120"><defs><radialGradient id="p" cx=".45" cy="0" r=".6"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>${puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#p)"/>`).join('')}</svg>`);
  };

  const gate = open => svg(200, 300, `<defs><linearGradient id="post" x2="1"><stop stop-color="#efe6ff"/><stop offset=".5" stop-color="#cdbdf0"/><stop offset="1" stop-color="#a08cd8"/></linearGradient><linearGradient id="door" x2="1"><stop stop-color="#a08cd8"/><stop offset="1" stop-color="#7663b5"/></linearGradient><radialGradient id="glow" cy=".6"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#ffd98a"/></radialGradient></defs>`
    + E(100, 287, 98, 13, '#2b2a63', 'opacity=".25"') + P('M12 288V108a88 88 0 0 1 176 0v180z', 'url(#post)') + E(28, 288, 24, 10, 'url(#post)') + E(172, 288, 24, 10, 'url(#post)')
    + P('M44 288V112a56 56 0 0 1 112 0v176z', open ? 'url(#glow)' : 'url(#door)') + (open ? '' : L('M100 58v230', '#5a4f9e', 4) + L('M62 160q12 12 24 0M114 160q12 12 24 0', '#2b2a63', 6) + E(100, 194, 9, 9, '#ffe9b0'))
    + `<g transform="translate(72 -4) scale(.56)" style="color:${open ? '#ffd977' : '#a99cdb'}">${ICON.star}</g>`);

  return { E, R, P, L, svg, pic, setPic, animal, hailey: haileyPic, icon, constellation, fore, gate, sceneSrc: n => `assets/scenes/${n}.jpg` };
})();
