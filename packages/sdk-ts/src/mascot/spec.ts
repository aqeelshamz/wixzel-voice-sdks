import type { EyeStyle, EyesSpec, MascotSpec, MouthSpec, Personality, ShapeKind, ShapeSpec } from './types';

export const SHAPE_KINDS: readonly ShapeKind[] = ['circle', 'drop', 'triangle', 'cloud', 'pill', 'flower', 'squircle', 'blob', 'heart', 'custom'];
export const EYE_STYLES: readonly EyeStyle[] = ['pill', 'round', 'block', 'line'];

const spec = (name: string, color: string, shape: ShapeSpec, eyes: Partial<EyesSpec>, personality?: Personality): MascotSpec => ({
    format: 'wixzel.mascot', version: 1, name, color, shape,
    eyes: { style: 'pill', color: '#ffffff', width: 0.2, height: 0.42, gap: 0.42, x: 0, y: -0.12, tilt: 0, ...eyes },
    ...(personality ? { personality } : {}),
});

/** Ready-made mascots to start from. */
export const PRESETS: readonly MascotSpec[] = [
    spec('Pebble', '#7a7a7a', { kind: 'drop', rotation: -8 }, { width: 0.21, height: 0.5, gap: 0.5, x: -0.05, y: -0.08, tilt: 8, turn: -0.15 }, { bounce: 0.6, energy: 0.5 }),
    spec('Peak', '#1388ff', { kind: 'triangle' }, { width: 0.14, height: 0.32, gap: 0.42, x: 0, y: 0.22 }, { bounce: 0.5, energy: 0.6 }),
    spec('Puff', '#ff6a00', { kind: 'cloud', rotation: 4 }, { style: 'line', width: 0.42, height: 0.15, gap: 0.5, x: 0.05, y: -0.3, tilt: 20 }, { bounce: 0.85, energy: 0.4 }),
    spec('Onyx', '#000000', { kind: 'circle' }, { width: 0.13, height: 0.4, gap: 0.42, x: -0.38, y: -0.42, tilt: 25, turn: 0.2 }, { bounce: 0.35, energy: 0.35 }),
    spec('Mint', '#00c972', { kind: 'pill', rotation: 1 }, { style: 'block', width: 0.34, height: 0.58, gap: 0.62, x: 0.06, y: -0.12 }, { bounce: 0.55, energy: 0.55 }),
    spec('Clove', '#93643a', { kind: 'flower', rotation: 18 }, { width: 0.17, height: 0.42, gap: 0.44, x: 0.08, y: -0.04, tilt: -28 }, { bounce: 0.7, energy: 0.5 }),
    spec('Wix', '#5b5bf6', { kind: 'squircle' }, { style: 'round', width: 0.26, height: 0.26, gap: 0.6, x: 0, y: -0.1 }, { bounce: 0.6, energy: 0.6 }),
    spec('Jelly', '#ff4d8d', { kind: 'blob', seed: 7 }, { width: 0.22, height: 0.44, gap: 0.5, x: 0, y: -0.15, tilt: -6 }, { bounce: 0.95, energy: 0.7 }),
];

/**
 * Every agent's face until it is given another: Wixzel lime, a squircle with
 * dark round eyes. The API's mascots/spec.ts and the app's brand.dart hold the
 * same numbers.
 */
export const DEFAULT_MASCOT: MascotSpec = spec('Wix', '#a0d425', { kind: 'squircle' }, { style: 'round', color: '#0d0d0d', width: 0.26, height: 0.26, gap: 0.6, x: 0, y: -0.1 }, { bounce: 0.6, energy: 0.6 });

const clamp = (v: unknown, lo: number, hi: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
const round3 = (n: number) => Math.round(n * 1000) / 1000;
const isColor = (v: unknown): v is string => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

/**
 * Turns anything (a saved spec, user input, an LLM's answer) into a spec the
 * renderer can draw: unknown fields dropped, numbers clamped to ranges that
 * still look like a face, colours checked.
 */
export function normalizeSpec(input: unknown): MascotSpec {
    const o = (input && typeof input === 'object' ? input : {}) as Record<string, any>;
    const s = (o.shape ?? {}) as Record<string, any>;
    const e = (o.eyes ?? {}) as Record<string, any>;
    const kind: ShapeKind = SHAPE_KINDS.includes(s.kind) ? s.kind : 'circle';
    const shape: ShapeSpec = { kind, rotation: clamp(s.rotation, -45, 45, 0), aspect: clamp(s.aspect, 0.6, 1.6, 1) };
    if (kind === 'blob') shape.seed = Math.round(clamp(s.seed, 1, 1e6, 1));
    if (kind === 'custom') {
        const pts = Array.isArray(s.points) ? s.points.filter((n: unknown) => typeof n === 'number' && Number.isFinite(n)).slice(0, 2000) : [];
        if (pts.length >= 6 && pts.length % 2 === 0) shape.points = pts.map((n: number) => Math.max(-1.5, Math.min(1.5, n)));
        else shape.kind = 'circle';
    }
    const style: EyeStyle = EYE_STYLES.includes(e.style) ? e.style : 'pill';
    const eyes: EyesSpec = {
        style,
        color: isColor(e.color) ? e.color : '#ffffff',
        width: clamp(e.width, 0.05, 0.6, 0.2),
        height: clamp(e.height, 0.05, 0.8, 0.42),
        gap: clamp(e.gap, 0.1, 1.2, 0.42),
        x: clamp(e.x, -0.6, 0.6, 0),
        y: clamp(e.y, -0.7, 0.6, -0.12),
        tilt: clamp(e.tilt, -60, 60, 0),
        turn: clamp(e.turn, -0.6, 0.6, 0),
    };
    const out: MascotSpec = {
        format: 'wixzel.mascot', version: 1,
        name: typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 40) : 'Mascot',
        color: isColor(o.color) ? o.color : '#5b5bf6',
        shape, eyes,
    };
    // Every mascot smiles. The mouth follows the eyes, so it is worked out here
    // each time and never taken from the input: a stored position would go stale
    // the moment someone moved the eyes.
    const mouth: MouthSpec = {
        style: 'smile',
        width: round3(clamp(eyes.width * 1.1, 0.14, 0.4, 0.22)),
        y: round3(clamp(eyes.y + Math.max(0.3, eyes.height / 2 + 0.2), 0, 0.8, 0.32)),
    };
    out.mouth = mouth;
    const p = o.personality as Record<string, any> | undefined;
    out.personality = { bounce: clamp(p?.bounce, 0, 1, 0.6), energy: clamp(p?.energy, 0, 1, 0.5) };
    return out;
}
