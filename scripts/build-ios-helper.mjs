#!/usr/bin/env node
// Builds the universal reflect-sim-helper binary into assets/ios-helper/ (macOS only).
import { execFileSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'darwin') {
  console.log('build-ios-helper: skipped (macOS only)');
  process.exit(0);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = join(root, 'native', 'ios-helper');
const outDir = join(root, 'assets', 'ios-helper');
const out = join(outDir, 'reflect-sim-helper');

const buildArgs = ['build', '-c', 'release', '--arch', 'arm64', '--arch', 'x86_64', '--package-path', pkg];
execFileSync('swift', buildArgs, { stdio: 'inherit' });
// The output folder changed between toolchains (.build/apple in Swift 6.2, .build/out in 6.4): ask SwiftPM.
const binPath = execFileSync('swift', [...buildArgs, '--show-bin-path'], { encoding: 'utf8' }).trim();

mkdirSync(outDir, { recursive: true });
copyFileSync(join(binPath, 'reflect-sim-helper'), out);
chmodSync(out, 0o755);
execFileSync('codesign', ['--force', '--sign', '-', out], { stdio: 'inherit' });
console.log(`build-ios-helper: wrote ${out}`);
