import { constants } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';

const fsMock = vi.hoisted(() => ({
  access: vi.fn(),
  chmod: vi.fn(),
}));

vi.mock('node:fs/promises', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:fs/promises')>()),
  access: fsMock.access,
  chmod: fsMock.chmod,
}));

const { assertExecutable } = await import('../../src/ios/nodeAdapters');

describe('assertExecutable on any platform', () => {
  it('restores the exec bit when the file exists but is not executable', async () => {
    const denied = Object.assign(new Error('denied'), { code: 'EACCES' });
    fsMock.access.mockRejectedValueOnce(denied).mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined);
    fsMock.chmod.mockResolvedValueOnce(undefined);
    await expect(assertExecutable('/helper')).resolves.toBeUndefined();
    expect(fsMock.chmod).toHaveBeenCalledWith('/helper', 0o755);
    expect(fsMock.access).toHaveBeenLastCalledWith('/helper', constants.X_OK);
  });
});
