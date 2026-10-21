import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    mountMascot, DEFAULT_MASCOT, PRESETS, MOVE_NAMES, normalizeSpec, type MascotController,
} from '../src/mascot/element.js';

/**
 * Just enough DOM for the mascot: an element, a canvas whose 2D context
 * records every call, and a frame clock the test advances by hand.
 */
function fakeDom() {
    const calls: string[] = [];
    const frames = new Map<number, FrameRequestCallback>();
    let nextFrame = 1;
    const listeners = new Map<string, Set<(e: unknown) => void>>();

    const ctx = new Proxy({} as Record<string, unknown>, {
        get(target, key: string) {
            if (key in target) return target[key];
            return (..._args: unknown[]) => { calls.push(key); };
        },
        set(target, key: string, value) { target[key] = value; return true; },
    });

    class FakeElement {
        tagName: string;
        style: Record<string, string> = {};
        children: FakeElement[] = [];
        parent: FakeElement | null = null;
        clientWidth: number;
        clientHeight: number;
        width = 0;
        height = 0;
        constructor(tag: string, size = 0) { this.tagName = tag.toUpperCase(); this.clientWidth = size; this.clientHeight = size; }
        get ownerDocument() { return doc; }
        appendChild(c: FakeElement) {
            c.parent = this;
            this.children.push(c);
            // A canvas sized by CSS takes that size, the way layout would.
            const px = /^(\d+)px$/.exec(c.style.width ?? '');
            c.clientWidth = c.clientHeight = px ? Number(px[1]) : this.clientWidth;
            return c;
        }
        remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
        getContext(kind: string) { return kind === '2d' && this.tagName === 'CANVAS' ? ctx : null; }
        getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; }
    }

    const win = {
        devicePixelRatio: 2,
        addEventListener(type: string, fn: (e: unknown) => void) { (listeners.get(type) ?? listeners.set(type, new Set()).get(type)!).add(fn); },
        removeEventListener(type: string, fn: (e: unknown) => void) { listeners.get(type)?.delete(fn); },
    };
    const doc = { hidden: false, defaultView: win, createElement: (tag: string) => new FakeElement(tag) };

    const g = globalThis as Record<string, unknown>;
    const saved = { window: g.window, document: g.document, requestAnimationFrame: g.requestAnimationFrame, cancelAnimationFrame: g.cancelAnimationFrame };
    g.window = win;
    g.document = doc;
    g.requestAnimationFrame = (cb: FrameRequestCallback) => { const id = nextFrame++; frames.set(id, cb); return id; };
    g.cancelAnimationFrame = (id: number) => { frames.delete(id); };

    return {
        calls,
        listeners,
        element: (size = 0) => new FakeElement('div', size) as unknown as HTMLElement & FakeElement,
        canvas: (size = 0) => new FakeElement('canvas', size) as unknown as HTMLCanvasElement,
        /** Runs the pending animation frames once. */
        tick() {
            const due = [...frames.entries()];
            frames.clear();
            for (const [, cb] of due) cb(performance.now());
        },
        pending: () => frames.size,
        restore() { Object.assign(g, saved); },
    };
}

describe('wixzel-voice/mascot', () => {
    let dom: ReturnType<typeof fakeDom>;
    let face: MascotController | null = null;
    beforeEach(() => { dom = fakeDom(); });
    afterEach(() => { face?.destroy(); face = null; dom.restore(); });

    test('mounts a canvas in the target and draws the default mascot', () => {
        const host = dom.element(300);
        face = mountMascot(host, { reducedMotion: true });
        assert.equal(host.children.length, 1);
        assert.equal(face.canvas.tagName, 'CANVAS');
        assert.equal(face.canvas.style.width, '100%');
        // Backing store at the device pixel ratio, so it is sharp.
        assert.equal(face.canvas.width, 600);
        assert.deepEqual(face.spec, normalizeSpec(DEFAULT_MASCOT));
        assert.equal(face.spec.color, '#a0d425');

        dom.tick();
        assert.ok(dom.calls.includes('clearRect'), 'cleared the frame');
        assert.ok(dom.calls.includes('fill'), 'filled the body');
        assert.ok(dom.calls.filter((c) => c === 'ellipse' || c === 'arcTo' || c === 'bezierCurveTo').length > 0, 'drew the outline and eyes');
    });

    test('size sets the canvas in CSS pixels; a target with no size gets 240 px', () => {
        face = mountMascot(dom.element(), { size: 120 });
        assert.equal(face.canvas.style.width, '120px');
        assert.equal(face.canvas.width, 240);
        face.destroy();
        face = mountMascot(dom.element());
        assert.equal(face.canvas.style.height, '240px');
    });

    test("draws an agent's mascot.spec, and an explicit spec wins", () => {
        const peak = PRESETS.find((p) => p.name === 'Peak')!;
        face = mountMascot(dom.element(200), { agent: { mascot: { spec: peak } } });
        assert.equal(face.spec.color, peak.color);
        assert.equal(face.spec.shape.kind, 'triangle');
        face.destroy();
        face = mountMascot(dom.element(200), { agent: { mascot: { spec: peak } }, spec: PRESETS[2]! });
        assert.equal(face.spec.name, PRESETS[2]!.name);
    });

    test('anything is normalised, so a bad spec still draws', () => {
        face = mountMascot(dom.element(200), { spec: { color: 'not a colour', shape: { kind: 'nope' } } as never });
        assert.equal(face.spec.shape.kind, 'circle');
        assert.match(face.spec.color, /^#[0-9a-f]{6}$/i);
    });

    test('play, lookAt, setState, setMouth and setSpec', () => {
        face = mountMascot(dom.element(200), { reducedMotion: true });
        assert.ok(MOVE_NAMES.includes('hello'));
        assert.equal(face.play('hello'), true);
        assert.equal(face.play('no-such-move'), false);
        face.lookAt(10, 10);
        face.lookAround();
        face.setState('thinking');
        assert.equal(face.mascot.animator.currentState, 'thinking');
        face.setMouth({ open: 0.8, wide: 0 });
        face.setMouth(null);
        face.setSpec(PRESETS[0]!);
        assert.equal(face.spec.name, PRESETS[0]!.name);
        dom.tick();
        assert.ok(dom.calls.includes('fill'));
    });

    test('handlers() animates the mascot and still runs your own', () => {
        face = mountMascot(dom.element(200), { reducedMotion: true });
        const seen: string[] = [];
        const h = face.handlers({
            onStatus: (s) => seen.push(`status:${s}`),
            onTranscript: (t) => seen.push(`${t.role}:${t.text}`),
            onEnd: (r) => seen.push(`end:${r}`),
        });
        h.onStatus?.('connecting');
        assert.equal(face.mascot.animator.currentState, 'thinking');
        h.onStatus?.('live');
        assert.equal(face.mascot.animator.currentState, 'listening');
        h.onAgentSpeaking?.(true);
        assert.equal(face.mascot.animator.currentState, 'speaking');

        // Agent audio drives the mouth: a loud chunk scheduled now opens it.
        const samples = new Float32Array(8000).map((_, i) => Math.sin(i / 3) * 0.8);
        h.onAgentAudio?.({ samples, sampleRate: 8000, playAt: 0, currentTime: 0 });
        h.onAgentAudioClear?.();
        h.onTranscript?.({ role: 'assistant', text: 'Hello there!' });
        h.onEnd?.('client');
        assert.equal(face.mascot.animator.currentState, 'idle');
        assert.deepEqual(seen, ['status:connecting', 'status:live', 'assistant:Hello there!', 'end:client']);
    });

    test('followPointer looks at the pointer, and destroy cleans up', () => {
        const host = dom.element(200);
        face = mountMascot(host, { followPointer: true });
        assert.equal(dom.listeners.get('pointermove')?.size, 1);
        for (const fn of dom.listeners.get('pointermove')!) fn({ clientX: 5, clientY: 5 });
        assert.ok(dom.pending() > 0, 'a frame is queued');
        face.destroy();
        face = null;
        assert.equal(dom.listeners.get('pointermove')?.size, 0);
        assert.equal(host.children.length, 0, 'the canvas it made is removed');
        assert.equal(dom.pending(), 0, 'no frame left queued');
    });

    test('a canvas target is drawn on directly and kept on destroy', () => {
        const canvas = dom.canvas(150);
        face = mountMascot(canvas as unknown as HTMLElement);
        assert.equal(face.canvas, canvas);
        face.destroy();
        face = null;
    });
});

// The published entry points, when the package has been built.
const here = dirname(fileURLToPath(import.meta.url));
const built = existsSync(resolve(here, '../dist/esm/mascot/element.js')) && existsSync(resolve(here, '../dist/cjs/mascot/element.js'));

test('the build exports wixzel-voice/mascot for import and require', { skip: !built && 'run npm run build first' }, async () => {
    const esm = await import('wixzel-voice/mascot');
    const cjs = createRequire(import.meta.url)('wixzel-voice/mascot');
    for (const m of [esm, cjs]) {
        assert.equal(typeof m.mountMascot, 'function');
        assert.equal(typeof m.Mascot, 'function');
        assert.equal(typeof m.withMascot, 'function');
        assert.equal(m.DEFAULT_MASCOT.color, '#a0d425');
        assert.equal(m.PRESETS.length, PRESETS.length);
        assert.equal(m.normalizeSpec({}).format, 'wixzel.mascot');
    }
});
