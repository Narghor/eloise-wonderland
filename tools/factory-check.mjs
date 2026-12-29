// node tools/factory-check.mjs
// Bundles tools/factoryCheck.ts (TypeScript) and runs it: the factory's rules, without any display.

import { build } from 'esbuild';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outfile = join(tmpdir(), `factory-check-${Date.now()}.mjs`);
await build({ entryPoints: [join(import.meta.dirname, 'factoryCheck.ts')], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error' });
await import(pathToFileURL(outfile).href);
