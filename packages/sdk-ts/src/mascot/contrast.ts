/**
 * Whether a mascot needs a stage of its own to be seen.
 *
 * A near-black mascot vanishes on the dark theme's page and a near-white one
 * on the light theme's, so those two always stand on the opposite: a light
 * stage for a dark mascot and a dark stage for a light one, whatever the
 * page's theme. Every other colour stands on the page as it is.
 *
 * The cut-offs are contrast against each theme's page colour (#0D0D0D dark,
 * about #F7F7F4 light): below roughly 1.9 : 1 the body reads as a hole.
 */

/** Relative luminance of a hex colour, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
    let h = hex.replace('#', '');
    if (h.length === 3) h = [...h].map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(h)) return 0.5;
    const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The theme a mascot's stage must have, or undefined when either page works. */
export function stageTheme(color: string): 'light' | 'dark' | undefined {
    const l = luminance(color);
    if (l < 0.05) return 'light';
    if (l > 0.55) return 'dark';
    return undefined;
}

/** WCAG contrast ratio between two hex colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
}

/**
 * The colour to draw the eyes and mouth in. The spec's own colour, unless it
 * is too close to the body's (white eyes on a white body), in which case near
 * black on a light body and white on a dark one. Applied when drawing, so
 * mascots saved that way are fixed without touching their spec.
 */
export function featureColor(feature: string, body: string): string {
    // Drawn every frame, so the answer is kept per pair.
    const key = `${feature}|${body}`;
    let out = picked.get(key);
    if (out === undefined) {
        out = contrastRatio(feature, body) >= 2.2 ? feature : luminance(body) > 0.35 ? '#1a1a1a' : '#ffffff';
        if (picked.size > 64) picked.clear();
        picked.set(key, out);
    }
    return out;
}

const picked = new Map<string, string>();
