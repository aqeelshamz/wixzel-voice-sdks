import type { MouthShape } from './types';

/**
 * Lip-sync from the agent's audio alone: no transcript, no phoneme timings.
 *
 * Each ~20 ms window gives three band energies. Loudness opens the jaw; the
 * balance between the first and second formant regions tells bright vowels
 * (E, I: wide mouth) from dark ones (O, U: round mouth); a hiss-heavy window
 * (S, F, SH) keeps the mouth nearly closed and wide, showing teeth.
 * The bands stop at 3.8 kHz so 8 kHz telephone audio and 48 kHz browser
 * audio are read the same way.
 */
export class MouthClassifier {
    readonly size: number;
    private readonly re: Float32Array;
    private readonly im: Float32Array;
    private readonly window: Float32Array;
    private readonly bands: { lo: [number, number]; mid: [number, number]; hi: [number, number] };
    /** Recent loudest level, so the mouth adapts to quiet and loud voices alike. */
    private peakDb = -30;

    constructor(readonly sampleRate: number) {
        // About 32 ms of audio, rounded to a power of two for the FFT.
        let size = 64;
        while (size < sampleRate * 0.032) size *= 2;
        this.size = size;
        this.re = new Float32Array(size);
        this.im = new Float32Array(size);
        this.window = new Float32Array(size);
        for (let i = 0; i < size; i++) this.window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
        const bin = (hz: number) => Math.max(1, Math.min(size / 2 - 1, Math.round((hz * size) / sampleRate)));
        this.bands = {
            lo: [bin(200), bin(900)],
            mid: [bin(900), bin(2300)],
            hi: [bin(2300), bin(Math.min(3800, sampleRate * 0.475))],
        };
    }

    /** Reads `length` samples from `samples` at `offset` (fewer than `size` is fine). */
    /** `dt` is how much time has passed since the previous call. */
    classify(samples: ArrayLike<number>, offset = 0, length = samples.length - offset, dt = 0.01): MouthShape {
        const { re, im, window, size } = this;
        const n = Math.min(length, size);
        let sum = 0;
        for (let i = 0; i < size; i++) {
            const s = i < n ? samples[offset + i]! : 0;
            sum += i < n ? s * s : 0;
            re[i] = s * window[i]!;
            im[i] = 0;
        }
        const rms = Math.sqrt(sum / Math.max(1, n));
        const db = 20 * Math.log10(rms + 1e-9);

        // Silence gate, then loudness against the recent peak.
        // The reference fades slowly (3 dB a second), so pauses don't make the next word look shouted.
        this.peakDb = Math.max(db, this.peakDb - 3 * dt, -40);
        if (db < -52 || db < this.peakDb - 34) return { open: 0, wide: 0 };

        fft(re, im);
        const energy = ([a, b]: [number, number]) => {
            let e = 0;
            for (let k = a; k < b; k++) e += re[k]! * re[k]! + im[k]! * im[k]!;
            return e;
        };
        const lo = energy(this.bands.lo), mid = energy(this.bands.mid), hi = energy(this.bands.hi);
        const total = lo + mid + hi + 1e-12;

        let open = Math.min(1, Math.max(0, (db - (this.peakDb - 30)) / 30));
        open = open ** 1.6;
        // F2 region share: high for E/I, low for O/U.
        const bright = mid / (lo + mid + 1e-12);
        let wide = Math.max(-1, Math.min(1, (bright - 0.3) / 0.22));
        // Fricatives: hiss without much voicing.
        if (hi / total > 0.5) {
            open = Math.min(open, 0.18);
            wide = 0.7;
        }
        return { open, wide };
    }

    reset(): void {
        this.peakDb = -30;
    }
}

/** In-place iterative radix-2 FFT. */
function fft(re: Float32Array, im: Float32Array): void {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            const tr = re[i]!; re[i] = re[j]!; re[j] = tr;
            const ti = im[i]!; im[i] = im[j]!; im[j] = ti;
        }
    }
    for (let len = 2; len <= n; len <<= 1) {
        const ang = (-2 * Math.PI) / len;
        const wr = Math.cos(ang), wi = Math.sin(ang);
        for (let i = 0; i < n; i += len) {
            let cr = 1, ci = 0;
            for (let k = 0; k < len / 2; k++) {
                const a = i + k, b = a + len / 2;
                const xr = re[b]! * cr - im[b]! * ci;
                const xi = re[b]! * ci + im[b]! * cr;
                re[b] = re[a]! - xr; im[b] = im[a]! - xi;
                re[a] = re[a]! + xr; im[a] = im[a]! + xi;
                const nr = cr * wr - ci * wi;
                ci = cr * wi + ci * wr;
                cr = nr;
            }
        }
    }
}

interface TimedShape extends MouthShape {
    t: number;
}

/**
 * Mouth shapes stamped with the audio clock time they will be heard at.
 * Audio is analysed as it is scheduled, before it plays, so the mouth is on
 * time with no analyser lag. `sample(now)` reads it back each frame.
 */
export class MouthTimeline {
    private frames: TimedShape[] = [];

    push(t: number, shape: MouthShape): void {
        const last = this.frames[this.frames.length - 1];
        if (last && t < last.t) this.frames = this.frames.filter((f) => f.t < t);
        this.frames.push({ t, ...shape });
    }

    sample(now: number): MouthShape {
        const f = this.frames;
        // Drop what has already been heard, keeping one frame to interpolate from.
        let drop = 0;
        while (drop < f.length - 1 && f[drop + 1]!.t <= now) drop++;
        if (drop) f.splice(0, drop);
        const a = f[0];
        if (!a || now < a.t - 0.05) return { open: 0, wide: 0 };
        const b = f[1];
        if (!b) return now - a.t < 0.04 ? { open: a.open, wide: a.wide } : { open: 0, wide: 0 };
        const k = Math.min(1, Math.max(0, (now - a.t) / (b.t - a.t || 1)));
        return { open: a.open + (b.open - a.open) * k, wide: a.wide + (b.wide - a.wide) * k };
    }

    /** The agent was interrupted: everything queued is gone. */
    clear(): void {
        this.frames = [];
    }

    get pending(): number {
        return this.frames.length;
    }
}

/**
 * Analyses one scheduled chunk of agent audio in 10 ms hops and stamps each
 * shape with the time it plays. `playAt` is on the same clock the renderer
 * reads (the AudioContext's currentTime).
 */
export class ChunkLipSync {
    readonly timeline = new MouthTimeline();
    private classifier: MouthClassifier | null = null;
    /** Samples carried over so windows can straddle chunk boundaries. */
    private tail: Float32Array = new Float32Array(0);
    private tailEnd = -1;

    feed(samples: Float32Array, sampleRate: number, playAt: number): void {
        if (!this.classifier || this.classifier.sampleRate !== sampleRate) {
            this.classifier = new MouthClassifier(sampleRate);
            this.tail = new Float32Array(0);
        }
        const c = this.classifier;
        // Continue the previous chunk only when this one plays straight after it.
        const contiguous = Math.abs(playAt - this.tailEnd) < 2 / sampleRate;
        const lead = contiguous ? this.tail : new Float32Array(0);
        const buf = new Float32Array(lead.length + samples.length);
        buf.set(lead);
        buf.set(samples, lead.length);
        const start = playAt - lead.length / sampleRate;

        const win = Math.round(sampleRate * 0.02);
        const hop = Math.round(sampleRate * 0.01);
        let i = 0;
        for (; i + win <= buf.length; i += hop) {
            this.timeline.push(start + (i + win / 2) / sampleRate, c.classify(buf, i, win));
        }
        this.tail = buf.slice(i);
        this.tailEnd = playAt + samples.length / sampleRate;
    }

    sample(now: number): MouthShape {
        return this.timeline.sample(now);
    }

    clear(): void {
        this.timeline.clear();
        this.tail = new Float32Array(0);
        this.tailEnd = -1;
    }
}

/**
 * Lip-sync from any Web Audio node (an <audio> element, a MediaStream, a TTS
 * player) through an AnalyserNode. Reads the latest window each frame; it
 * trails the audio by about one window, which is fine for anything that is
 * not our own scheduled playback.
 */
export class AnalyserLipSync {
    private readonly analyser: AnalyserNode;
    private readonly classifier: MouthClassifier;
    private readonly buf: Float32Array<ArrayBuffer>;
    private lastT = 0;

    constructor(ctx: BaseAudioContext, source: AudioNode) {
        this.analyser = ctx.createAnalyser();
        this.classifier = new MouthClassifier(ctx.sampleRate);
        let size = 32;
        while (size < this.classifier.size) size *= 2;
        this.analyser.fftSize = size;
        this.buf = new Float32Array(size);
        source.connect(this.analyser);
    }

    sample(): MouthShape {
        this.analyser.getFloatTimeDomainData(this.buf);
        const n = Math.round(this.classifier.sampleRate * 0.02);
        const t = performance.now() / 1000;
        const dt = this.lastT ? Math.min(0.1, t - this.lastT) : 1 / 60;
        this.lastT = t;
        return this.classifier.classify(this.buf, this.buf.length - n, n, dt);
    }

    disconnect(): void {
        this.analyser.disconnect();
    }
}
