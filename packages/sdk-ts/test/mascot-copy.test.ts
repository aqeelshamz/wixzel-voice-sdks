import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const copy = resolve(here, '../src/mascot');

// `wixzel-voice/mascot` ships a copy of the mascot runtime, so the package
// stays dependency-free and the mirror can build it alone. A fix made to one
// and not the other would draw the same spec two ways. The only file of its
// own in that folder is the browser entry, element.ts.
const runtime = resolve(here, '../../mascot/src');
const OWN = ['element.ts'];

// Skipped in the public SDK mirror, which has no packages/mascot.
test('src/mascot is exactly the mascot runtime, plus element.ts', { skip: !existsSync(runtime) }, () => {
    const files = readdirSync(runtime).filter((f) => f.endsWith('.ts')).sort();
    const copied = readdirSync(copy).filter((f) => !OWN.includes(f)).sort();
    assert.deepEqual(copied, files, 'packages/sdk-ts/src/mascot must hold exactly the files in packages/mascot/src, plus element.ts');
    for (const f of files) {
        assert.equal(readFileSync(resolve(copy, f), 'utf8'), readFileSync(resolve(runtime, f), 'utf8'),
            `copy packages/mascot/src/${f} over packages/sdk-ts/src/mascot/${f}`);
    }
});

test('the main entry never reaches the mascot', () => {
    // Server code imports `wixzel-voice`; it must not load a canvas renderer.
    const src = resolve(here, '../src');
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
        d.isDirectory() ? (d.name === 'mascot' ? [] : walk(resolve(dir, d.name))) : d.name.endsWith('.ts') ? [resolve(dir, d.name)] : []);
    for (const file of walk(src)) {
        const code = readFileSync(file, 'utf8');
        assert.ok(!/from\s+['"][./]+(?:[^'"]*\/)?mascot\//.test(code), `${file} imports from src/mascot`);
    }
});
