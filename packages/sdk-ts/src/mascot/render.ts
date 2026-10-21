import type { Outline } from './shapes';
import type { MascotSpec, MouthShape } from './types';
import { featureColor } from './contrast';

/**
 * Drawing only: takes a fully worked-out frame and paints it. All the motion
 * logic lives in `Mascot`; this file is the part each platform ports (it maps
 * one-to-one onto Skia and Flutter's Canvas).
 */

export interface EyeFrame {
    /** Centre in body units, in the body's own (squashed) frame. */
    x: number;
    y: number;
    w: number;
    h: number;
    /** Degrees. */
    rot: number;
    /** 0 = the eye's own shape, 1 = a happy ^ arc. */
    happy: number;
}

export interface Frame {
    /** Body placement: offset in body units from rest, degrees, and squash about the bottom. */
    x: number;
    y: number;
    rot: number;
    sx: number;
    sy: number;
    /** Jelly amplitude in body units, and its clock. */
    wobble: number;
    time: number;
    eyes: [EyeFrame, EyeFrame];
    mouth: (MouthShape & { x: number; y: number }) | null;
}

export interface Viewport {
    /** CSS pixels. */
    width: number;
    height: number;
    dpr: number;
    /** Draw the soft ground shadow. */
    shadow?: boolean;
    /** Fraction of the height the body takes at rest. Default 0.5. */
    size?: number;
}

/** Where the body sits in the viewport: pixels per body unit, and the ground point. */
export function layout(outline: Outline, vp: Viewport): { unit: number; cx: number; ground: number } {
    const size = vp.size ?? 0.5;
    const unit = Math.min((vp.height * size) / 2, (vp.width * 0.4) / Math.max(1, outline.halfWidth));
    return { unit, cx: vp.width / 2, ground: vp.height * (0.5 + size / 2) + (vp.height * (1 - size)) * 0.2 };
}

export function drawMascot(ctx: CanvasRenderingContext2D, spec: MascotSpec, outline: Outline, f: Frame, vp: Viewport): void {
    const { unit, cx, ground } = layout(outline, vp);
    ctx.setTransform(vp.dpr, 0, 0, vp.dpr, 0, 0);
    ctx.clearRect(0, 0, vp.width, vp.height);

    if (vp.shadow !== false) {
        const lift = Math.min(1, Math.max(0, -f.y / 0.9));
        ctx.save();
        ctx.globalAlpha = 0.13 * (1 - lift * 0.65);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(cx + f.x * unit, ground + unit * 0.06, outline.halfWidth * unit * 0.85 * f.sx * (1 - lift * 0.4), unit * 0.09 * (1 - lift * 0.4), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // Body frame: origin at the body's bottom centre, units in body units.
    ctx.save();
    ctx.translate(cx + f.x * unit, ground + f.y * unit);
    ctx.rotate((f.rot * Math.PI) / 180);
    ctx.scale(f.sx * unit, f.sy * unit);
    ctx.translate(0, -1);

    ctx.fillStyle = spec.color;
    ctx.beginPath();
    tracePath(ctx, outline.points, f.wobble, f.time);
    ctx.fill();

    const eyes = featureColor(spec.eyes.color, spec.color);
    ctx.fillStyle = eyes;
    ctx.strokeStyle = eyes;
    for (const eye of f.eyes) drawEye(ctx, spec, eye);

    if (f.mouth && spec.mouth && spec.mouth.style !== 'none') drawMouth(ctx, spec, f.mouth);
    ctx.restore();
}

/** A smooth closed curve through the outline, with the jelly applied radially. */
function tracePath(ctx: CanvasRenderingContext2D, pts: Float32Array, wobble: number, t: number): void {
    const n = pts.length / 2;
    const at = (i: number): [number, number] => {
        const k = ((i % n) + n) % n;
        const x = pts[k * 2]!, y = pts[k * 2 + 1]!;
        if (!wobble) return [x, y];
        const a = Math.atan2(y, x);
        const d = wobble * (0.55 * Math.sin(3 * a + 2.3 * t) + 0.3 * Math.sin(5 * a - 3.1 * t) + 0.25 * Math.sin(2 * a + 1.4 * t));
        const r = Math.hypot(x, y) || 1;
        return [x + (x / r) * d, y + (y / r) * d];
    };
    let prev = at(n - 1), cur = at(0);
    ctx.moveTo((prev[0] + cur[0]) / 2, (prev[1] + cur[1]) / 2);
    for (let i = 0; i < n; i++) {
        const next = at(i + 1);
        ctx.quadraticCurveTo(cur[0], cur[1], (cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2);
        prev = cur;
        cur = next;
    }
    ctx.closePath();
}

function drawEye(ctx: CanvasRenderingContext2D, spec: MascotSpec, e: EyeFrame): void {
    const style = spec.eyes.style;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate((e.rot * Math.PI) / 180);
    const h = Math.max(0.025, e.h);
    const w = Math.max(0.025, e.w);

    if (e.happy < 0.5) {
        ctx.globalAlpha = 1 - e.happy * 2;
        const sy = 1 - e.happy * 1.4;
        const radius = style === 'block' ? Math.min(w, h * sy) * 0.34 : Math.min(w, h * sy) / 2;
        ctx.beginPath();
        roundRect(ctx, -w / 2, (-h * sy) / 2, w, h * sy, radius);
        ctx.fill();
    }
    if (e.happy > 0.02) {
        // ^ shape: a thick arc with round ends, as wide as the eye is long.
        ctx.globalAlpha = Math.min(1, e.happy * 2);
        const E = spec.eyes;
        const thick = Math.max(0.03, Math.min(E.width * 0.5, E.height * 0.5, E.gap * 0.2));
        // As wide as the eye is long, but never so wide the two arcs (caps included) touch.
        const span = Math.min(Math.max(E.width, E.height * 0.7, thick * 2.2), E.gap * 0.8 - thick) * (0.8 + 0.2 * e.happy);
        ctx.lineWidth = thick;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-span / 2, span * 0.18);
        ctx.quadraticCurveTo(0, -span * 0.62, span / 2, span * 0.18);
        ctx.stroke();
    }
    ctx.restore();
}

function drawMouth(ctx: CanvasRenderingContext2D, spec: MascotSpec, m: MouthShape & { x: number; y: number }): void {
    const ms = spec.mouth!;
    const base = ms.width ?? 0.22;
    const open = Math.max(0, Math.min(1, m.open));
    const w = base * (0.85 + 0.15 * m.wide);
    const h = open * base * 0.9 * (1 + 0.35 * Math.max(0, -m.wide));
    ctx.save();
    ctx.translate(m.x, m.y);
    const ink = featureColor(ms.color ?? spec.eyes.color, spec.color);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    if (ms.style === 'dot' || h > base * 0.12) {
        ctx.beginPath();
        if (ms.style === 'smile') {
            // An open "D": flat-ish top, round bottom.
            ctx.moveTo(-w / 2, 0);
            ctx.quadraticCurveTo(0, -h * 0.15, w / 2, 0);
            ctx.bezierCurveTo(w / 2, h * 0.75, -w / 2, h * 0.75, -w / 2, 0);
        } else {
            ctx.ellipse(0, 0, (w / 2) * (0.5 + 0.5 * Math.min(1, open * 3)), Math.max(base * 0.12, h / 2), 0, 0, Math.PI * 2);
        }
        ctx.fill();
    } else {
        ctx.lineWidth = base * 0.22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-w / 2, 0);
        ctx.quadraticCurveTo(0, base * 0.35, w / 2, 0);
        ctx.stroke();
    }
    ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}
