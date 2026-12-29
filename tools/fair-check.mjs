// node tools/fair-check.mjs
// Bundles tools/fairCheck.ts (TypeScript) and runs it: the fair's rules checked on many random tickets.

import { build } from 'esbuild';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outfile = join(tmpdir(), `fair-check-${Date.now()}.mjs`);
await build({ entryPoints: [join(import.meta.dirname, 'fairCheck.ts')], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error' });
await import(pathToFileURL(outfile).href);
