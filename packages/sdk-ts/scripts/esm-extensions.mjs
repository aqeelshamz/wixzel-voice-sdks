/**
 * Adds `.js` to the extensionless relative imports in the ESM build of
 * src/mascot.
 *
 * src/mascot is a byte-for-byte copy of the mascot runtime, which is written
 * for bundlers (`from './spec'`). Node's ESM loader and browsers loading
 * modules directly need the full file name, so the ESM build compiles that
 * folder with bundler resolution (tsconfig.mascot.json) and this rewrites
 * the emitted .js and .d.ts files. The CommonJS build needs nothing: require()
 * finds `./spec.js` on its own.
 *
 *   node scripts/esm-extensions.mjs dist/esm/mascot
 */

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const SPECIFIER = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]*)\2/g;

function fix(file) {
    const dir = dirname(file);
    const dts = file.endsWith('.d.ts');
    const code = readFileSync(file, 'utf8');
    const out = code.replace(SPECIFIER, (whole, lead, quote, spec) => {
        if (/\.(m|c)?js$|\.json$/.test(spec)) return whole;
        const target = resolve(dir, spec);
        const ext = dts ? '.d.ts' : '.js';
        if (existsSync(target + ext)) return `${lead}${quote}${spec}.js${quote}`;
        if (existsSync(join(target, `index${ext}`))) return `${lead}${quote}${spec}/index.js${quote}`;
        throw new Error(`${file}: cannot resolve ${spec}`);
    });
    if (out !== code) writeFileSync(file, out);
    return out !== code;
}

function walk(dir) {
    let changed = 0;
    for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) changed += walk(p);
        else if (/\.(js|d\.ts)$/.test(name) && fix(p)) changed++;
    }
    return changed;
}

const root = process.argv[2];
if (!root || !existsSync(root)) throw new Error(`usage: node scripts/esm-extensions.mjs <dir>; ${root} does not exist`);
console.log(`esm-extensions: ${walk(root)} files in ${root}`);
