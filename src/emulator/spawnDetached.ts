import type { DetachedSpawn } from './types';

interface DetachedChild {
  once(event: 'spawn', listener: () => void): unknown;
  once(event: 'error', listener: (error: Error) => void): unknown;
  unref(): void;
}

export type SpawnFunction = (file: string, args: string[], options: { detached: true; stdio: 'ignore' }) => DetachedChild;

export const spawnDetached =
  (spawn: SpawnFunction): DetachedSpawn =>
  (file, args) =>
    new Promise<void>((resolve, reject) => {
      const child = spawn(file, [...args], { detached: true, stdio: 'ignore' });
      child.once('error', reject);
      child.once('spawn', () => {
        child.unref();
        resolve();
      });
    });
