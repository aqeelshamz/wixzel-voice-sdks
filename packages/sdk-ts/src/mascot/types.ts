/**
 * A mascot is a solid shape with a face, drawn live in code: no images.
 * The whole thing is a small JSON spec, so it stays sharp at any size, costs
 * nothing to create, and every platform draws it the same way from the same
 * numbers.
 *
 * Units: the body spans roughly −1…1 on both axes around its centre, y down.
 * Eye sizes and positions are in the same units.
 */

export type ShapeKind =
    | 'circle' | 'drop' | 'triangle' | 'cloud' | 'pill'
    | 'flower' | 'squircle' | 'blob' | 'heart' | 'custom';

export interface ShapeSpec {
    kind: ShapeKind;
    /** Degrees, + clockwise. A slight tilt makes a shape feel alive. */
    rotation?: number;
    /** Width relative to height: 1.3 is a wide pill, 0.8 a tall one. */
    aspect?: number;
    /** For 'blob': which random blob. */
    seed?: number;
    /** For 'custom': a closed outline as x,y pairs in −1…1. */
    points?: number[];
}

export type EyeStyle = 'pill' | 'round' | 'block' | 'line';

export interface EyesSpec {
    style: EyeStyle;
    color: string;
    /** One eye's size. */
    width: number;
    height: number;
    /** Centre-to-centre distance between the eyes. */
    gap: number;
    /** Where the pair sits, relative to the body's centre. */
    x: number;
    y: number;
    /** Degrees: both eyes lean this way, like the glossy ball. */
    tilt: number;
    /** −1…1: shrinks one eye so the face seems turned (+ shrinks the right eye). */
    turn?: number;
}

export interface MouthSpec {
    /** Always 'smile': normalizeSpec sets it, and places it under the eyes. */
    style: 'none' | 'dot' | 'smile';
    color?: string;
    width?: number;
    /** Below the eyes, in body units. */
    y?: number;
}

export interface Personality {
    /** How springy and wobbly the body is. 0–1. */
    bounce: number;
    /** How much it moves on its own when idle. 0–1. */
    energy: number;
}

export interface MascotSpec {
    format: 'wixzel.mascot';
    version: 1;
    name: string;
    /** The body's fill. */
    color: string;
    shape: ShapeSpec;
    eyes: EyesSpec;
    mouth?: MouthSpec;
    personality?: Personality;
}

/**
 * Animatable channels. `x`/`y` are body units (+y down), `rot` is degrees
 * (+ clockwise), `sx`/`sy` are factors, `v` is the bone's own scalar:
 *   body   the whole mascot: hops, leans, squashes (about its bottom)
 *   eyes / eyeL / eyeR   sy = how open (0 shut), v = happy arc (0 pill … 1 ^ ^)
 *   gaze   x/y = where it looks, −1…1: eyes slide and the face turns
 *   wobble v = extra jelly, 0–1
 *   mouth  v = how open, sx = width
 */
export const BONES = ['body', 'eyeL', 'eyeR', 'gaze', 'wobble', 'mouth'] as const;
export type Bone = (typeof BONES)[number];

export const BONE_GROUPS = {
    eyes: ['eyeL', 'eyeR'],
} as const satisfies Record<string, readonly Bone[]>;
export type BoneGroup = keyof typeof BONE_GROUPS;

export interface Channel {
    x: number;
    y: number;
    rot: number;
    sx: number;
    sy: number;
    v: number;
}

export type Pose = Record<Bone, Channel>;

/** The mouth as lip-sync hears it: how open, and how wide (+1) or round (−1). */
export interface MouthShape {
    open: number;
    wide: number;
}

export type Ease = 'linear' | 'in' | 'out' | 'inOut' | 'back';
export type Key<V> = readonly [t: number, value: V, ease?: Ease];

export interface Track {
    rot?: readonly Key<number>[];
    v?: readonly Key<number>[];
    pos?: readonly Key<readonly [number, number]>[];
    /** Percent: 100 is rest. */
    scale?: readonly Key<readonly [number, number]>[];
}

export interface Move {
    name: string;
    label: string;
    description: string;
    /** Seconds. */
    duration: number;
    loop: boolean;
    tracks: Partial<Record<Bone | BoneGroup, Track>>;
}

/** What the agent is doing, which picks the background body language. */
export type MascotState = 'idle' | 'listening' | 'thinking' | 'speaking';
