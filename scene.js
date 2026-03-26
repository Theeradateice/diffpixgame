/* js/scene.js — DIFFPIX Procedural Scene Generator
   Generates infinite unique scenes using SVG shapes drawn onto Canvas.
   Differences are created by randomly REMOVING or ALTERING objects on side B.
*/

const SceneGen = (() => {

  // ── Palette pool ────────────────────────────────────────────────────────────
  const PALETTES = [
    { bg:'#1a1035', sky:'#2d1b69', ground:'#0d2137', accent:'#7B2FBE', accent2:'#F72585', name:'Neon Night' },
    { bg:'#0a2e1a', sky:'#0f4c2a', ground:'#061a10', accent:'#2ECC71', accent2:'#F39C12', name:'Deep Forest' },
    { bg:'#1c1c2e', sky:'#16213e', ground:'#0f3460', accent:'#E94560', accent2:'#533483', name:'Cyber City' },
    { bg:'#2d1515', sky:'#4a1c1c', ground:'#1a0a0a', accent:'#FF6B35', accent2:'#FF9F1C', name:'Lava World' },
    { bg:'#0d1b2a', sky:'#1b2838', ground:'#00171f', accent:'#00B4D8', accent2:'#90E0EF', name:'Ocean Deep' },
    { bg:'#1a1a2e', sky:'#16213e', ground:'#0a3d2e', accent:'#4ECDC4', accent2:'#FFE66D', name:'Twilight Garden' },
    { bg:'#241734', sky:'#3d1f5c', ground:'#150d20', accent:'#C77DFF', accent2:'#E040FB', name:'Purple Realm' },
    { bg:'#1a2f1a', sky:'#2d4a2d', ground:'#0d1f0d', accent:'#76C442', accent2:'#FFD700', name:'Jungle Dusk' },
  ];

  // ── Object shape drawers ─────────────────────────────────────────────────────
  // Each returns a descriptor: { draw(ctx, x, y, scale, color), w, h }

  function makeStar(x, y, r, color, ctx) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI / 5) - Math.PI / 2;
      const b = ((i * 4 + 2) * Math.PI / 5) - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r);
      else ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
      ctx.lineTo(Math.cos(b)*(r*0.4), Math.sin(b)*(r*0.4));
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function makeCircle(x, y, r, color, ctx) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function makeRect(x, y, w, h, r, color, ctx) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r||0);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function makeTriangle(x, y, size, color, ctx) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.866, y + size * 0.5);
    ctx.lineTo(x - size * 0.866, y + size * 0.5);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function makeDiamond(x, y, size, color, ctx) {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size*0.6, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size*0.6, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function makeHexagon(x, y, r, color, ctx) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      if (i === 0) ctx.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
      else ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function makeMoon(x, y, r, color, ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x + r*0.45, y - r*0.1, r*0.75, 0, Math.PI*2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function makeCloud(x, y, size, color, ctx) {
    const r = size * 0.3;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r*1.2, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+r*1.3, y+r*0.4, r, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x-r*1.2, y+r*0.4, r, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+r*0.5, y+r*0.8, r*1.1, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x-r*0.4, y+r*0.8, r*1.1, 0, Math.PI*2); ctx.fill();
  }

  function makeTree(x, y, size, color, color2, ctx) {
    // trunk
    ctx.fillStyle = color2;
    ctx.fillRect(x - size*0.08, y, size*0.16, size*0.35);
    // foliage layers
    ctx.fillStyle = color;
    makeTriangle(x, y - size*0.05, size*0.45, color, ctx);
    makeTriangle(x, y - size*0.3, size*0.38, color, ctx);
    makeTriangle(x, y - size*0.55, size*0.28, color, ctx);
  }

  function makeHouse(x, y, size, wallColor, roofColor, ctx) {
    // walls
    ctx.fillStyle = wallColor;
    ctx.fillRect(x - size*0.4, y - size*0.35, size*0.8, size*0.55);
    // roof
    ctx.beginPath();
    ctx.moveTo(x - size*0.48, y - size*0.35);
    ctx.lineTo(x, y - size*0.78);
    ctx.lineTo(x + size*0.48, y - size*0.35);
    ctx.closePath();
    ctx.fillStyle = roofColor;
    ctx.fill();
    // door
    ctx.fillStyle = roofColor;
    ctx.fillRect(x - size*0.1, y - size*0.01, size*0.2, size*0.2);
  }

  function makeUFO(x, y, size, color, ctx) {
    // dome
    ctx.beginPath();
    ctx.ellipse(x, y - size*0.1, size*0.3, size*0.28, 0, Math.PI, 0);
    ctx.fillStyle = color;
    ctx.fill();
    // body
    ctx.beginPath();
    ctx.ellipse(x, y, size*0.55, size*0.18, 0, 0, Math.PI*2);
    ctx.fillStyle = color;
    ctx.fill();
    // lights
    const lightColors = ['#FF6B35','#4ECDC4','#FFD166'];
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i*size*0.2, y + size*0.06, size*0.04, 0, Math.PI*2);
      ctx.fillStyle = lightColors[i+1];
      ctx.fill();
    }
  }

  // ── RNG helper ───────────────────────────────────────────────────────────────
  function seededRng(seed) {
    let s = seed;
    return function() {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };
  }

  function rndBetween(rng, a, b) { return a + rng() * (b - a); }
  function rndInt(rng, a, b) { return Math.floor(a + rng() * (b - a)); }
  function rndChoice(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function hexAlpha(hex, a) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return `rgba(${r},${g},${b},${a})`;
  }

  // ── Object generator ─────────────────────────────────────────────────────────
  // Returns an array of object descriptors that can be replayed deterministically

  function generateObjects(W, H, palette, rng, count) {
    const objects = [];
    const types = ['star','circle','rect','triangle','diamond','hexagon','moon','cloud','tree','house','ufo'];

    // Background gradient layers are drawn separately; these are foreground objects
    for (let i = 0; i < count; i++) {
      const type = rndChoice(rng, types);
      const x = rndBetween(rng, W*0.05, W*0.95);
      const y = rndBetween(rng, H*0.08, H*0.92);
      const size = rndBetween(rng, W*0.025, W*0.08);
      const colorOpts = [palette.accent, palette.accent2, '#ffffff', '#ffffaa', hexAlpha(palette.accent, 0.7)];
      const color = rndChoice(rng, colorOpts);
      const color2 = rndChoice(rng, colorOpts);
      const opacity = rndBetween(rng, 0.55, 1.0);
      objects.push({ type, x, y, size, color, color2, opacity });
    }
    return objects;
  }

  // ── Draw background ──────────────────────────────────────────────────────────
  function drawBackground(ctx, W, H, palette, rng) {
    // Sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H*0.65);
    grad.addColorStop(0, palette.sky);
    grad.addColorStop(1, palette.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Ground
    const groundGrad = ctx.createLinearGradient(0, H*0.6, 0, H);
    groundGrad.addColorStop(0, palette.ground);
    groundGrad.addColorStop(1, '#000000');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, H*0.62, W, H*0.38);

    // Horizon glow
    const hgGrad = ctx.createRadialGradient(W*0.5, H*0.62, 0, W*0.5, H*0.62, W*0.6);
    hgGrad.addColorStop(0, hexAlpha(palette.accent, 0.15));
    hgGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = hgGrad;
    ctx.fillRect(0, 0, W, H);

    // Far hills
    const hillColor = hexAlpha(palette.sky, 0.8);
    for (let i = 0; i < 5; i++) {
      const hx = W * (i * 0.22 + rng() * 0.1);
      const hy = H * (0.55 + rng() * 0.06);
      const hr = W * (0.15 + rng() * 0.1);
      ctx.beginPath();
      ctx.ellipse(hx, hy + hr*0.5, hr, hr*0.55, 0, 0, Math.PI*2);
      ctx.fillStyle = hillColor;
      ctx.fill();
    }
  }

  // ── Draw one object ──────────────────────────────────────────────────────────
  function drawObject(ctx, obj) {
    ctx.save();
    ctx.globalAlpha = obj.opacity;
    switch(obj.type) {
      case 'star':     makeStar(obj.x, obj.y, obj.size, obj.color, ctx); break;
      case 'circle':   makeCircle(obj.x, obj.y, obj.size*0.5, obj.color, ctx); break;
      case 'rect':     makeRect(obj.x - obj.size*0.4, obj.y - obj.size*0.4, obj.size*0.8, obj.size*0.8, obj.size*0.1, obj.color, ctx); break;
      case 'triangle': makeTriangle(obj.x, obj.y, obj.size*0.55, obj.color, ctx); break;
      case 'diamond':  makeDiamond(obj.x, obj.y, obj.size*0.55, obj.color, ctx); break;
      case 'hexagon':  makeHexagon(obj.x, obj.y, obj.size*0.5, obj.color, ctx); break;
      case 'moon':     makeMoon(obj.x, obj.y, obj.size*0.5, obj.color, ctx); break;
      case 'cloud':    makeCloud(obj.x, obj.y, obj.size, obj.color, ctx); break;
      case 'tree':     makeTree(obj.x, obj.y + obj.size*0.5, obj.size, obj.color, obj.color2, ctx); break;
      case 'house':    makeHouse(obj.x, obj.y + obj.size*0.3, obj.size, obj.color, obj.color2, ctx); break;
      case 'ufo':      makeUFO(obj.x, obj.y, obj.size, obj.color, ctx); break;
    }
    ctx.restore();
  }

  // ── Main generate function ───────────────────────────────────────────────────
  /**
   * Generate scene data for one round.
   * Returns { objects, removed, palette, seed }
   * `removed` = array of indices that are HIDDEN on side B (the differences)
   */
  function generate(W, H, difficulty) {
    const seed = Date.now() ^ (Math.random() * 0xFFFFFF | 0);
    const rng = seededRng(seed);

    const palette = rndChoice(rng, PALETTES);

    // Difficulty scaling
    const baseCount = 18 + difficulty * 3; // more objects = harder to find missing
    const diffCount = 3 + Math.min(difficulty, 4); // 3–7 differences
    const objectCount = Math.max(baseCount, 20);

    const objects = generateObjects(W, H, palette, rng, objectCount);

    // Pick random indices to REMOVE on side B
    const pool = [...Array(objectCount).keys()];
    const removed = [];
    while (removed.length < diffCount) {
      const idx = rndInt(rng, 0, pool.length);
      removed.push(pool.splice(idx, 1)[0]);
    }

    return { objects, removed, palette, seed, diffCount };
  }

  /**
   * Render side A (full scene) onto a canvas context
   */
  function renderA(ctx, W, H, sceneData) {
    const rng = seededRng(sceneData.seed + 1); // use same seed for bg
    drawBackground(ctx, W, H, sceneData.palette, rng);
    sceneData.objects.forEach(obj => drawObject(ctx, obj));
  }

  /**
   * Render side B (scene with `removed` objects missing) onto a canvas context
   */
  function renderB(ctx, W, H, sceneData) {
    const rng = seededRng(sceneData.seed + 1);
    drawBackground(ctx, W, H, sceneData.palette, rng);
    sceneData.objects.forEach((obj, i) => {
      if (!sceneData.removed.includes(i)) drawObject(ctx, obj);
    });
  }

  /**
   * Get hotspot coordinates for each difference.
   * Returns array of { x, y, r } in canvas-local coordinates for side A.
   */
  function getHotspots(sceneData, W, H) {
    return sceneData.removed.map(idx => {
      const obj = sceneData.objects[idx];
      return { x: obj.x, y: obj.y, r: Math.max(obj.size * 0.7, W * 0.04), found: false };
    });
  }

  return { generate, renderA, renderB, getHotspots };
})();
