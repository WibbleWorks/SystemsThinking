import { build } from 'esbuild';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const committedOutfile = resolve(root, 'course-bundle.js');
const outfile = process.env.COURSE_BUNDLE_OUTFILE ? resolve(process.env.COURSE_BUNDLE_OUTFILE) : committedOutfile;
const args = process.argv.slice(2);

try {
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    throw new Error('Usage: node scripts/build-browser-bundle.mjs [--check]');
  }
  const check = args[0] === '--check';
  const result = await build({
    entryPoints: [resolve(root, 'browser-entry.js')],
    outfile: check ? committedOutfile : outfile,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    minify: true,
    write: false,
    logLevel: 'silent',
  });
  const output = result.outputFiles[0].text;
  if (check) {
    if (!existsSync(committedOutfile)) throw new Error('Generated file drift: course-bundle.js is missing; run npm run bundle.');
    if (readFileSync(committedOutfile, 'utf8') !== output) throw new Error('Generated file drift: course-bundle.js is out of date; run npm run bundle.');
    console.log('course-bundle.js is up to date.');
  } else {
    writeFileSync(outfile, output, 'utf8');
    console.log(`Built course-bundle.js (${Buffer.byteLength(output)} bytes).`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
