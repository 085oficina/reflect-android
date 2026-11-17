import { describe, expect, it, vi } from 'vitest';
import { RunningAvds } from '../../src/emulator/RunningAvds';

const setup = () => {
  const run = vi.fn((serial: string) => Promise.resolve(serial === 'emulator-5554' ? 'Pixel_4' : 'Tablet'));
  return { avds: new RunningAvds({ run }), run };
};

describe('RunningAvds', () => {
  it('asks the emulator console once for the AVD name of a serial', async () => {
    const { avds, run } = setup();
    expect(await avds.nameOf('emulator-5554')).toBe('Pixel_4');
    expect(await avds.nameOf('emulator-5554')).toBe('Pixel_4');
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith('emulator-5554', ['avd', 'name']);
  });

  it('answers undefined while the console is not reachable and asks again later', async () => {
    const { avds, run } = setup();
    run.mockRejectedValueOnce(new Error('timeout'));
    expect(await avds.nameOf('emulator-5554')).toBeUndefined();
    expect(await avds.nameOf('emulator-5554')).toBe('Pixel_4');
  });

  it('forgets serials that went away, since a new emulator may reuse the port', async () => {
    const { avds, run } = setup();
    await avds.nameOf('emulator-5554');
    await avds.nameOf('emulator-5556');
    avds.retain(['emulator-5556']);
    await avds.nameOf('emulator-5554');
    await avds.nameOf('emulator-5556');
    expect(run).toHaveBeenCalledTimes(3);
  });
});
