import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageJsonPath = path.join(rootDir, 'package.json');
const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

const externalDependencies = Object.keys(pkg.dependencies ?? {});

const API_ENTRIES = [
  { inFile: 'api-src/save-report.ts', outFile: 'api/save-report.js' },
  { inFile: 'api-src/lead.ts', outFile: 'api/lead.js' },
  { inFile: 'api-src/intake.ts', outFile: 'api/intake.js' },
  { inFile: 'api-src/reports/[id].ts', outFile: 'api/reports/[id].js' },
];

await Promise.all(
  API_ENTRIES.map(async ({ inFile, outFile }) => {
    const outPath = path.join(rootDir, outFile);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });

    await esbuild.build({
      entryPoints: [path.join(rootDir, inFile)],
      outfile: outPath,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      external: externalDependencies,
    });
  }),
);
