import { describe, expect, it, vi } from 'vitest';
import { BootDeviceCommand } from '../../src/commands/BootDeviceCommand';
import { CommandIds } from '../../src/commands/commandIds';
import { device } from '../fakes/devices';

const DEVICES = [device({ id: 'UDID-1', platform: 'ios' }), device({ id: 'avd:Pixel_4' })];

describe('BootDeviceCommand', () => {
  it('boots each device with the command of its platform', async () => {
    const run = vi.fn(() => Promise.resolve());
    const command = new BootDeviceCommand(() => DEVICES, { ios: CommandIds.bootSimulator, android: CommandIds.startEmulator }, run);
    expect(command.id).toBe(CommandIds.bootDevice);
    await command.execute('UDID-1');
    await command.execute('avd:Pixel_4');
    await command.execute('gone');
    await command.execute(undefined);
    expect(run.mock.calls).toEqual([
      [CommandIds.bootSimulator, 'UDID-1'],
      [CommandIds.startEmulator, 'avd:Pixel_4'],
    ]);
  });
});
