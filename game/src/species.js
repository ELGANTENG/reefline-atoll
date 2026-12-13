// The reef species table: fourteen fish of the atoll, each with rarity,
// weight range, market value and fight strength, and each drawn from code
// with its own body shape, colours and markings — no image assets anywhere.

export const SPECIES = [
  { id: 'clownfish',  name: 'Clownfish',    stars: 1, kg: [0.1, 0.4],  value: 6,   fight: 0.25, shape: 'round', body: '#ff7f2a', belly: '#ffd9ae', mark: '#ffffff', pattern: 'bands',   tail: '#ff7f2a' },
  { id: 'damselfish', name: 'Damselfish',   stars: 1, kg: [0.1, 0.5],  value: 7,   fight: 0.3,  shape: 'round', body: '#2a7fff', belly: '#bfe0ff', mark: '#ffe45e', pattern: 'tailspot', tail: '#ffe45e' },
  { id: 'bluetang',   name: 'Blue Tang',    stars: 2, kg: [0.3, 0.9],  value: 16,  fight: 0.45, shape: 'oval',  body: '#2456e8', belly: '#7fb2ff', mark: '#101c4a', pattern: 'swirl',   tail: '#ffd23e' },
  { id: 'parrotfish', name: 'Parrotfish',   stars: 2, kg: [0.8, 2.4],  value: 24,  fight: 0.55, shape: 'oval',  body: '#1fc98b', belly: '#b8ffd9', mark: '#ff5e9c', pattern: 'scales',  tail: '#12a8c9' },
  { id: 'angelfish',  name: 'Angelfish',    stars: 2, kg: [0.4, 1.1],  value: 22,  fight: 0.5,  shape: 'flat',  body: '#ffd23e', belly: '#fff3b0', mark: '#22223a', pattern: 'bands',   tail: '#ffd23e' },
  { id: 'trevally',   name: 'Trevally',     stars: 3, kg: [1.5, 5.0],  value: 45,  fight: 0.8,  shape: 'oval',  body: '#9fb8c8', belly: '#eef7fb', mark: '#5d7d90', pattern: 'plain',   tail: '#7d99ab' },
  { id: 'grouper',    name: 'Coral Grouper',stars: 3, kg: [2.0, 7.0],  value: 58,  fight: 0.9,  shape: 'round', body: '#c94f38', belly: '#f2b49b', mark: '#5e2417', pattern: 'spots',   tail: '#a83e2a' },
  { id: 'mahi',       name: 'Mahi-Mahi',    stars: 3, kg: [3.0, 9.0],  value: 74,  fight: 1.0,  shape: 'long',  body: '#37c978', belly: '#ffe97a', mark: '#1c7a9e', pattern: 'spots',   tail: '#ffd23e' },
  { id: 'barracuda',  name: 'Barracuda',    stars: 4, kg: [2.5, 8.0],  value: 88,  fight: 1.1,  shape: 'long',  body: '#8fa8b5', belly: '#e8f2f5', mark: '#41565f', pattern: 'stripes', tail: '#6d8896' },
  { id: 'tuna',       name: 'Yellowfin Tuna',stars: 4, kg: [5.0, 16.0], value: 130, fight: 1.3,  shape: 'oval',  body: '#1d4e89', belly: '#dfeef5', mark: '#ffd23e', pattern: 'finlets', tail: '#123a68' },
  { id: 'sailfish',   name: 'Sailfish',     stars: 5, kg: [8.0, 24.0], value: 210, fight: 1.55, shape: 'sail',  body: '#2a6fd6', belly: '#cfe8ff', mark: '#7a4fd0', pattern: 'sailfin', tail: '#1d4e89' },
  { id: 'shark',      name: 'Reef Shark',   stars: 5, kg: [10.0, 30.0],value: 260, fight: 1.7,  shape: 'shark', body: '#7d93a5', belly: '#eef4f6', mark: '#4a5f6e', pattern: 'plain',   tail: '#63798a' },
  { id: 'sunscale',   name: 'Sunscale',     stars: 5, kg: [1.0, 3.0],  value: 400, fight: 1.2,  shape: 'oval',  body: '#ffb300', belly: '#fff0b3', mark: '#ff6d00', pattern: 'scales',  tail: '#ff8f00' },
  { id: 'moorish',    name: 'Moorish Idol', stars: 3, kg: [0.3, 0.8],  value: 52,  fight: 0.6,  shape: 'flat',  body: '#f5f7fa', belly: '#ffffff', mark: '#1c1c28', pattern: 'bands',   tail: '#ffd23e' },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function rarityLabel(stars) {
  return ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'][stars] || 'Common';
}

/** Spawn weight: common fish dominate; golden bait lifts the rare end. */
export function spawnWeight(species, baitLevel) {
  const base = [0, 100, 55, 26, 10, 3.5][species.stars];
  return base * (1 + baitLevel * 0.55 * (species.stars - 1));
}

function bodyPath(ctx, shape, len) {
  const h = shape === 'flat' ? len * 0.78 : shape === 'round' ? len * 0.62
    : shape === 'long' || shape === 'sail' || shape === 'shark' ? len * 0.34 : len * 0.46;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -h * 0.62, -len * 0.28, -h * 0.34);
  ctx.quadraticCurveTo(-len * 0.42, 0, -len * 0.28, h * 0.34);
  ctx.quadraticCurveTo(len * 0.18, h * 0.62, len * 0.5, 0);
  ctx.closePath();
  return h;
}

/**
 * Draw one fish centred at (x, y), head toward dir (+1 right, -1 left),
 * tail beating with time t. opts.silhouette paints a translucent shadow
 * fish as seen through lagoon water; opts.alpha fades the whole fish.
 */
export function drawFish(ctx, sp, x, y, len, dir, t, opts = {}) {
  const beat = Math.sin(t * 6 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  const ink = (colour) => (opts.silhouette ? 'rgba(8,52,74,0.34)' : colour);

  // Tail fin, wagging behind the body.
  ctx.save();
  ctx.translate(-len * 0.36, 0);
  ctx.rotate(beat);
  ctx.fillStyle = ink(sp.tail);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-len * 0.28, -len * 0.2);
  ctx.quadraticCurveTo(-len * 0.18, 0, -len * 0.28, len * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Sailfish sail / shark dorsal fin, above the back.
  if (sp.shape === 'sail' || sp.shape === 'shark') {
    ctx.fillStyle = ink(sp.mark);
    ctx.beginPath();
    if (sp.shape === 'sail') {
      ctx.moveTo(len * 0.34, -len * 0.1);
      ctx.quadraticCurveTo(len * 0.05, -len * 0.62, -len * 0.3, -len * 0.18);
      ctx.quadraticCurveTo(0, -len * 0.2, len * 0.34, -len * 0.1);
    } else {
      ctx.moveTo(len * 0.08, -len * 0.14);
      ctx.quadraticCurveTo(-len * 0.02, -len * 0.42, -len * 0.22, -len * 0.16);
      ctx.closePath();
    }
    ctx.fill();
  }

  // Body with a pale belly gradient.
  const h = bodyPath(ctx, sp.shape, len);
  if (opts.silhouette) {
    ctx.fillStyle = ink(sp.body);
  } else {
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, sp.body);
    grad.addColorStop(0.72, sp.body);
    grad.addColorStop(1, sp.belly);
    ctx.fillStyle = grad;
  }
  ctx.fill();

  if (!opts.silhouette) {
    ctx.save();
    bodyPath(ctx, sp.shape, len);
    ctx.clip();
    ctx.fillStyle = sp.mark;
    if (sp.pattern === 'bands') {
      for (const bx of [0.3, 0.02, -0.26]) {
        ctx.beginPath();
        ctx.ellipse(len * bx, 0, len * 0.075, h * 0.62, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.pattern === 'stripes') {
      ctx.globalAlpha *= 0.55;
      for (let i = 0; i < 6; i++) ctx.fillRect(len * (0.32 - i * 0.13), -h / 2, len * 0.045, h);
    } else if (sp.pattern === 'spots' || sp.pattern === 'scales') {
      ctx.globalAlpha *= sp.pattern === 'scales' ? 0.4 : 0.65;
      for (let i = 0; i < 14; i++) {
        const sx = len * (0.36 - (i % 5) * 0.16), sy = -h * 0.3 + Math.floor(i / 5) * h * 0.3;
        ctx.beginPath(); ctx.arc(sx, sy, len * 0.045, 0, Math.PI * 2); ctx.fill();
      }
    } else if (sp.pattern === 'swirl') {
      ctx.globalAlpha *= 0.85;
      ctx.beginPath(); ctx.ellipse(len * 0.02, -h * 0.08, len * 0.3, h * 0.3, -0.25, 0, Math.PI * 2); ctx.fill();
    } else if (sp.pattern === 'tailspot') {
      ctx.beginPath(); ctx.arc(-len * 0.3, 0, len * 0.09, 0, Math.PI * 2); ctx.fill();
    } else if (sp.pattern === 'finlets') {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-len * (0.16 + i * 0.09), -h * 0.3);
        ctx.lineTo(-len * (0.2 + i * 0.09), -h * 0.52);
        ctx.lineTo(-len * (0.24 + i * 0.09), -h * 0.28);
        ctx.fill();
      }
    }
    ctx.restore();

    // Pectoral fin and a bright eye.
    ctx.fillStyle = sp.mark;
    ctx.globalAlpha = (opts.alpha ?? 1) * 0.8;
    ctx.beginPath();
    ctx.ellipse(len * 0.12, h * 0.18, len * 0.13, len * 0.055, 0.7 + beat, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = opts.alpha ?? 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(2.2, len * 0.036), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202b';
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.14, Math.max(1.4, len * 0.026), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
