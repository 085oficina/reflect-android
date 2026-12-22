import { describe, expect, it, vi } from 'vitest';
import { CommandIds } from '../../src/commands/commandIds';
import { CloseDeviceCommand, ShutDownDeviceCommand } from '../../src/commands/CloseDeviceCommands';
import type { Device } from '../../src/devices/types';
import { device } from '../fakes/devices';

const setup = (open: Device | undefined) => {
  const mirrors = { close: vi.fn(() => open) };
  const simctl = { run: vi.fn((_args: readonly string[]) => Promise.resolve('')) };
  const emulatorConsole = { run: vi.fn((_serial: string, _args: readonly string[]) => Promise.resolve('')) };
  const errors = { present: vi.fn((_error: unknown) => Promise.resolve()) };
  return { mirrors, simctl, emulatorConsole, errors };
};

describe('CloseDeviceCommand', () => {
  it('closes the open mirror and leaves the device running', async () => {
    const { mirrors } = setup(device());
    const command = new CloseDeviceCommand(mirrors);
    expect(command.id).toBe(CommandIds.closeDevice);
    await command.execute();
    expect(mirrors.close).toHaveBeenCalledOnce();
  });
});

describe('ShutDownDeviceCommand', () => {
  const run = async (open: Device | undefined) => {
    const deps = setup(open);
    const command = new ShutDownDeviceCommand(deps.mirrors, deps.simctl, deps.emulatorConsole, deps.errors);
    await command.execute();
    return { ...deps, command };
  };

  it('closes the mirror and shuts the iOS Simulator down', async () => {
    const { simctl, emulatorConsole, command } = await run(device({ id: 'UDID-1', platform: 'ios', kind: 'simulator' }));
    expect(command.id).toBe(CommandIds.shutDownDevice);
    expect(simctl.run).toHaveBeenCalledWith(['shutdown', 'UDID-1']);
    expect(emulatorConsole.run).not.toHaveBeenCalled();
  });

  it('closes the mirror and kills the Android emulator', async () => {
    const { simctl, emulatorConsole } = await run(device({ id: 'emulator-5554', kind: 'emulator' }));
    expect(emulatorConsole.run).toHaveBeenCalledWith('emulator-5554', ['kill']);
    expect(simctl.run).not.toHaveBeenCalled();
  });

  it('only closes the mirror of a physical phone', async () => {
    const { mirrors, simctl, emulatorConsole } = await run(device());
    expect(mirrors.close).toHaveBeenCalledOnce();
    expect(simctl.run).not.toHaveBeenCalled();
    expect(emulatorConsole.run).not.toHaveBeenCalled();
  });

  it('does nothing when no mirror is open', async () => {
    const { simctl, emulatorConsole, errors } = await run(undefined);
    expect(simctl.run).not.toHaveBeenCalled();
    expect(emulatorConsole.run).not.toHaveBeenCalled();
    expect(errors.present).not.toHaveBeenCalled();
  });

  it('presents a failed shutdown', async () => {
    const failure = new Error('Unable to shutdown device');
    const deps = setup(device({ id: 'UDID-1', platform: 'ios', kind: 'simulator' }));
    deps.simctl.run.mockRejectedValueOnce(failure);
    await new ShutDownDeviceCommand(deps.mirrors, deps.simctl, deps.emulatorConsole, deps.errors).execute();
    expect(deps.errors.present).toHaveBeenCalledWith(failure);
  });
});
