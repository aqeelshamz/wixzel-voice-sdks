import type { ShapeSpec } from './types';

/**
 * Body outlines. Every shape comes out as the same thing: N points evenly
 * spaced around a closed outline, centred, two units tall. Even spacing is
 * what lets the jelly wobble and the squash look the same on every shape,
 * and a plain point list is trivial to draw on any platform.
 */

export const OUTLINE_POINTS = 128;

type Pts = number[];

function radial(r: (a: number) => number, n = 720): Pts {
    const out: Pts = [];
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const d = r(a);
        out.push(Math.cos(a) * d, Math.sin(a) * d);
    }
    return out;
}

/** Furthest point along a ray from the origin over a union of circles. */
function circleUnion(circles: readonly (readonly [number, number, number])[]): Pts {
    return radial((a) => {
        const dx = Math.cos(a), dy = Math.sin(a);
        let best = 0;
        for (const [cx, cy, r] of circles) {
            const b = dx * cx + dy * cy;
            const disc = b * b - (cx * cx + cy * cy) + r * r;
            if (disc > 0) best = Math.max(best, b + Math.sqrt(disc));
        }
        return best;
    });
}

/** A polygon with each corner rounded by its own radius. */
function roundedPolygon(v: readonly (readonly [number, number])[], radii: readonly number[]): Pts {
    const out: Pts = [];
    const n = v.length;
    for (let i = 0; i < n; i++) {
        const p = v[i]!, prev = v[(i + n - 1) % n]!, next = v[(i + 1) % n]!;
        const r = radii[i] ?? radii[0] ?? 0.2;
        const u1 = norm(prev[0] - p[0], prev[1] - p[1]);
        const u2 = norm(next[0] - p[0], next[1] - p[1]);
        const half = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]))) / 2;
        const tlen = r / Math.tan(half);
        const bis = norm(u1[0] + u2[0], u1[1] + u2[1]);
        const cd = r / Math.sin(half);
        const c = [p[0] + bis[0] * cd, p[1] + bis[1] * cd];
        const a0 = [p[0] + u1[0] * tlen, p[1] + u1[1] * tlen];
        const a1 = [p[0] + u2[0] * tlen, p[1] + u2[1] * tlen];
        const s0 = Math.atan2(a0[1]! - c[1]!, a0[0]! - c[0]!);
        const s1 = Math.atan2(a1[1]! - c[1]!, a1[0]! - c[0]!);
        // Walk the short way round the corner.
        let span = s1 - s0;
        while (span > Math.PI) span -= Math.PI * 2;
        while (span < -Math.PI) span += Math.PI * 2;
        for (let k = 0; k <= 24; k++) {
            const a = s0 + (span * k) / 24;
            out.push(c[0]! + Math.cos(a) * r, c[1]! + Math.sin(a) * r);
        }
    }
    return out;
}

/**
 * A ball pulled out to a rounded point: a unit circle, two tangent lines
 * meeting at distance `d` in direction `tip`, and that corner rounded.
 */
function drop(tip: number, d: number, round: number): Pts {
    const half = Math.asin(1 / d); // half-angle of the point
    const alpha = Math.acos(1 / d); // where the tangent lines touch the circle
    const out: Pts = [];
    // The long way round the circle, from one tangent point to the other.
    for (let i = 0; i <= 240; i++) {
        const a = tip + alpha + ((Math.PI * 2 - 2 * alpha) * i) / 240;
        out.push(Math.cos(a), Math.sin(a));
    }
    // The rounded point: an arc tangent to both lines.
    const cd = d - round / Math.sin(half);
    const cx = Math.cos(tip) * cd, cy = Math.sin(tip) * cd;
    const sweep = Math.PI - 2 * half;
    for (let i = 0; i <= 40; i++) {
        const a = tip - sweep / 2 + (sweep * i) / 40;
        out.push(cx + Math.cos(a) * round, cy + Math.sin(a) * round);
    }
    return out;
}

function norm(x: number, y: number): [number, number] {
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
}

function roundRect(w: number, h: number, r: number): Pts {
    const x = w / 2, y = h / 2;
    return roundedPolygon([[-x, -y], [x, -y], [x, y], [-x, y]], [r, r, r, r]);
}

/** Small seeded PRNG so a blob seed always gives the same blob. */
function rng(seed: number) {
    let s = (seed * 2654435761) >>> 0 || 1;
    return () => {
        s ^= s << 13; s >>>= 0;
        s ^= s >>> 17;
        s ^= s << 5; s >>>= 0;
        return s / 4294967296;
    };
}

function raw(spec: ShapeSpec): Pts {
    switch (spec.kind) {
        case 'circle': return radial(() => 1);
        case 'drop': return drop(-Math.PI * 0.28, 1.6, 0.32);
        case 'triangle': return roundedPolygon([[0, -1.05], [1.15, 0.85], [-1.15, 0.85]], [0.5, 0.26, 0.26]);
        case 'cloud': return circleUnion([[-0.62, 0.12, 0.58], [-0.08, -0.38, 0.62], [0.5, -0.12, 0.56], [0.42, 0.46, 0.5], [-0.22, 0.5, 0.5], [0, 0.05, 0.7]]);
        case 'pill': return roundRect(2.1, 1.3, 0.62);
        case 'squircle': return radial((a) => {
            const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
            return 1 / (c ** 4 + s ** 4) ** 0.25;
        });
        case 'flower': return circleUnion([[-0.48, -0.48, 0.58], [0.48, -0.48, 0.58], [0.48, 0.48, 0.58], [-0.48, 0.48, 0.58], [0, 0, 0.78]]);
        case 'heart': {
            const out: Pts = [];
            for (let i = 0; i < 720; i++) {
                const t = (i / 720) * Math.PI * 2;
                out.push(16 * Math.sin(t) ** 3 / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16);
            }
            return out;
        }
        case 'blob': {
            const rand = rng(spec.seed ?? 1);
            const waves = [2, 3, 4].map((k) => ({ k, a: 0.05 + rand() * 0.07, p: rand() * Math.PI * 2 }));
            return radial((a) => 1 + waves.reduce((sum, w) => sum + w.a * Math.cos(w.k * a + w.p), 0));
        }
        case 'custom':
            if (spec.points && spec.points.length >= 6) return [...spec.points];
            return radial(() => 1);
    }
}

/** Spaces `n` points evenly along a closed polyline. */
export function resample(p: Pts, n: number): Float32Array {
    const m = p.length / 2;
    const cum = [0];
    for (let i = 1; i <= m; i++) {
        const a = (i - 1) % m, b = i % m;
        cum.push(cum[i - 1]! + Math.hypot(p[b * 2]! - p[a * 2]!, p[b * 2 + 1]! - p[a * 2 + 1]!));
    }
    const total = cum[m]!;
    const out = new Float32Array(n * 2);
    let seg = 0;
    for (let i = 0; i < n; i++) {
        const d = (i / n) * total;
        while (seg < m - 1 && cum[seg + 1]! < d) seg++;
        const a = seg, b = (seg + 1) % m;
        const k = (d - cum[seg]!) / ((cum[seg + 1]! - cum[seg]!) || 1);
        out[i * 2] = p[a * 2]! + (p[b * 2]! - p[a * 2]!) * k;
        out[i * 2 + 1] = p[a * 2 + 1]! + (p[b * 2 + 1]! - p[a * 2 + 1]!) * k;
    }
    return out;
}

export interface Outline {
    /** Evenly spaced x,y pairs, centred, two units tall. */
    points: Float32Array;
    /** Half-width after aspect, for laying out the face. */
    halfWidth: number;
}

export function buildOutline(spec: ShapeSpec, n = OUTLINE_POINTS): Outline {
    let p = raw(spec);
    // Tilt first, so the box and centring fit the tilted shape.
    const rot = ((spec.rotation ?? 0) * Math.PI) / 180;
    if (rot) {
        const c = Math.cos(rot), s = Math.sin(rot);
        const q: Pts = [];
        for (let i = 0; i < p.length; i += 2) q.push(p[i]! * c - p[i + 1]! * s, p[i]! * s + p[i + 1]! * c);
        p = q;
    }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
        x0 = Math.min(x0, p[i]!); x1 = Math.max(x1, p[i]!);
        y0 = Math.min(y0, p[i + 1]!); y1 = Math.max(y1, p[i + 1]!);
    }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const k = 2 / (y1 - y0);
    const aspect = spec.aspect ?? 1;
    for (let i = 0; i < p.length; i += 2) {
        p[i] = (p[i]! - cx) * k * aspect;
        p[i + 1] = (p[i + 1]! - cy) * k;
    }
    return { points: resample(p, n), halfWidth: ((x1 - x0) / 2) * k * aspect };
}
