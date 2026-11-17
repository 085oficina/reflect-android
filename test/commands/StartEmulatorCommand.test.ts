import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommandIds } from '../../src/commands/commandIds';
import { StartEmulatorCommand } from '../../src/commands/StartEmulatorCommand';
import type { Device } from '../../src/devices/types';
import { toAvdDevice } from '../../src/emulator/AvdDiscovery';
import { device } from '../fakes/devices';

const TIMING = { pollMs: 1_000, timeoutMs: 10_000 };
const emulator = (overrides: Partial<Device> = {}) => device({ id: 'emulator-5554', kind: 'emulator', ...overrides });

const setup = (devices: Device[] = [toAvdDevice('Pixel_4')]) => {
  const state = { devices: devices as readonly Device[] };
  const tool = { launch: vi.fn(() => Promise.resolve()), isBooted: vi.fn(() => Promise.resolve(true)) };
  const names: Record<string, string> = { 'emulator-5554': 'Pixel_4', 'emulator-5556': 'Tablet' };
  const avds = { nameOf: vi.fn((serial: string) => Promise.resolve(names[serial])) };
  const pick = vi.fn((candidates: readonly Device[]) => Promise.resolve(candidates[0]));
  const open = vi.fn(() => Promise.resolve());
  const titles: string[] = [];
  const progress = vi.fn((title: string, task: () => Promise<void>) => {
    titles.push(title);
    return task();
  });
  const errors = { present: vi.fn(() => Promise.resolve()) };
  const discovery = {
    get devices() {
      return state.devices;
    },
  };
  const command = new StartEmulatorCommand(tool, discovery, avds, { pick }, open, progress, errors, TIMING);
  return { command, state, tool, avds, pick, open, titles, errors };
};

describe('StartEmulatorCommand', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('starts the AVD, waits for Android to finish booting and opens its serial', async () => {
    const { command, state, tool, open, titles } = setup();
    expect(command.id).toBe(CommandIds.startEmulator);
    tool.isBooted.mockResolvedValueOnce(false);
    const done = command.execute('avd:Pixel_4');
    await vi.advanceTimersByTimeAsync(0);
    expect(tool.launch).toHaveBeenCalledWith('Pixel_4');
    expect(titles).toEqual(['Starting Pixel 4…']);
    state.devices = [emulator({ id: 'emulator-5556' }), emulator({ state: 'offline' })];
    await vi.advanceTimersByTimeAsync(TIMING.pollMs);
    expect(open).not.toHaveBeenCalled();
    state.devices = [emulator({ id: 'emulator-5556' }), emulator(), device()];
    await vi.advanceTimersByTimeAsync(TIMING.pollMs * 2);
    await done;
    expect(tool.isBooted).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenCalledWith('emulator-5554');
  });

  it('asks which AVD to start when run from the command palette', async () => {
    const { command, state, pick, tool } = setup([toAvdDevice('Pixel_4'), device()]);
    state.devices = [...state.devices, emulator()];
    await command.execute();
    expect(pick).toHaveBeenCalledWith([toAvdDevice('Pixel_4')]);
    expect(tool.launch).toHaveBeenCalledWith('Pixel_4');
  });

  it('does nothing when the pick is cancelled or the id is not an AVD', async () => {
    const { command, pick, tool } = setup([toAvdDevice('Pixel_4'), device()]);
    pick.mockResolvedValueOnce(undefined);
    await command.execute();
    await command.execute('R5CX123');
    expect(tool.launch).not.toHaveBeenCalled();
  });

  it('explains how to create an emulator when none is installed', async () => {
    const { command, errors } = setup([]);
    await command.execute();
    expect(errors.present).toHaveBeenCalledWith(new Error('No Android emulator to start. Create one in the Android Studio Device Manager.'));
  });

  it('reports launch failures and boots that never finish', async () => {
    const failing = setup();
    failing.tool.launch.mockRejectedValueOnce(new Error('spawn ENOENT'));
    await failing.command.execute('avd:Pixel_4');
    expect(failing.errors.present).toHaveBeenCalledWith(new Error('spawn ENOENT'));
    const slow = setup();
    const done = slow.command.execute('avd:Pixel_4');
    await vi.advanceTimersByTimeAsync(TIMING.timeoutMs);
    await done;
    expect(slow.errors.present).toHaveBeenCalledWith(new Error('The emulator Pixel_4 did not finish starting'));
    expect(slow.open).not.toHaveBeenCalled();
  });
});
