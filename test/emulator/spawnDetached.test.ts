import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { spawnDetached } from '../../src/emulator/spawnDetached';

const fakeChild = () => Object.assign(new EventEmitter(), { unref: vi.fn() });

describe('spawnDetached', () => {
  it('starts the process detached and lets it outlive the extension', async () => {
    const child = fakeChild();
    const spawn = vi.fn(() => child);
    const started = spawnDetached(spawn)('/sdk/emulator/emulator', ['-avd', 'Pixel_4']);
    child.emit('spawn');
    await started;
    expect(spawn).toHaveBeenCalledWith('/sdk/emulator/emulator', ['-avd', 'Pixel_4'], { detached: true, stdio: 'ignore' });
    expect(child.unref).toHaveBeenCalled();
  });

  it('rejects when the executable cannot start', async () => {
    const child = fakeChild();
    const started = spawnDetached(() => child)('/missing', []);
    child.emit('error', new Error('spawn ENOENT'));
    await expect(started).rejects.toThrow('spawn ENOENT');
  });
});
