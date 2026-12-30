// node tools/factory-sim.mjs [days]
// Bundles tools/factorySim.ts (TypeScript) and runs it: the pace of L'Usine Filante, project by project.

import { build } from 'esbuild';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const outfile = join(tmpdir(), `factory-sim-${Date.now()}.mjs`);
await build({ entryPoints: [join(import.meta.dirname, 'factorySim.ts')], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error' });
await import(pathToFileURL(outfile).href);
