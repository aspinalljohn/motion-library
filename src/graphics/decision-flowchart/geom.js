// Private path helpers: polylines with arc-length lookup, partial drawing and
// trimming against node boxes. Pure functions, no randomness.

export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Resample a polyline so points are at most `step` px apart.
export function densify(pts, step = 6) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

// Quadratic bezier sampled into points.
export function quad(a, ctrl, b, n = 48) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u;
    out.push([v * v * a[0] + 2 * v * u * ctrl[0] + u * u * b[0], v * v * a[1] + 2 * v * u * ctrl[1] + u * u * b[1]]);
  }
  return out;
}

export const inRect = (p, r, pad = 0) => p[0] > r.x - pad && p[0] < r.x + r.w + pad && p[1] > r.y - pad && p[1] < r.y + r.h + pad;

// Drop the leading points inside `ra` and trailing points inside `rb`.
export function trim(pts, ra, rb, pad = 10) {
  let s = 0, e = pts.length - 1;
  while (s < e && ra && inRect(pts[s], ra, pad)) s++;
  while (e > s && rb && inRect(pts[e], rb, pad)) e--;
  return pts.slice(s, e + 1);
}

// Arc-length table for a polyline.
export function measure(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  return {pts, cum, len: cum[cum.length - 1] || 0};
}

// Point and heading at fraction u (0..1) along a measured path.
export function pointAt(m, u) {
  const {pts, cum, len} = m;
  if (pts.length < 2) return {x: pts[0]?.[0] || 0, y: pts[0]?.[1] || 0, a: 0};
  const target = Math.max(0, Math.min(1, u)) * len;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < target) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const k = (target - cum[i - 1]) / seg;
  const a = pts[i - 1], b = pts[i];
  return {x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[1] - a[1], b[0] - a[0])};
}

// SVG path string for the first fraction u of a measured path.
export function partialD(m, u) {
  const {pts, cum, len} = m;
  if (u <= 0 || pts.length < 2) return '';
  const target = Math.min(1, u) * len;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] >= target) {
      const p = pointAt(m, u);
      d += ` L${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      break;
    }
    d += ` L${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)}`;
  }
  return d;
}

// Open chevron arrowhead at (x,y) pointing along angle a.
export function arrowHead(x, y, a, size = 16, spread = 0.5) {
  const l = [x - size * Math.cos(a - spread), y - size * Math.sin(a - spread)];
  const r = [x - size * Math.cos(a + spread), y - size * Math.sin(a + spread)];
  return `M${l[0].toFixed(1)},${l[1].toFixed(1)} L${x.toFixed(1)},${y.toFixed(1)} L${r[0].toFixed(1)},${r[1].toFixed(1)}`;
}
