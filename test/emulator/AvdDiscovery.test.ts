import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AvdDiscovery, toAvdDevice } from '../../src/emulator/AvdDiscovery';
import type { IRunningAvds } from '../../src/emulator/types';
import { device } from '../fakes/devices';
import { FakeDeviceTracker } from '../fakes/FakeDeviceTracker';
import { FakeLogger } from '../fakes/FakeLogger';

const INTERVAL = 5_000;
const emulator = (serial: string) => device({ id: serial, kind: 'emulator', name: 'sdk gphone64 arm64' });

const setup = (installed = ['Pixel_4', 'Tablet']) => {
  const list = vi.fn(() => Promise.resolve(installed));
  const tracker = new FakeDeviceTracker([]);
  const names: Record<string, string> = { 'emulator-5554': 'Pixel_4' };
  const avds: IRunningAvds = { nameOf: vi.fn((serial: string) => Promise.resolve(names[serial])), retain: vi.fn() };
  const logger = new FakeLogger();
  const discovery = new AvdDiscovery({ list }, tracker, avds, logger, INTERVAL);
  const changes = vi.fn();
  discovery.onDidChangeDevices(changes);
  return { discovery, list, tracker, avds, logger, changes };
};

describe('AvdDiscovery', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('describes an AVD as a shut-down Android emulator', () => {
    expect(toAvdDevice('Pixel_4')).toEqual({
      id: 'avd:Pixel_4',
      platform: 'android',
      kind: 'emulator',
      name: 'Pixel 4',
      model: undefined,
      detail: 'AVD',
      state: 'shutdown',
    });
  });

  it('lists installed AVDs that are not running', async () => {
    const { discovery, changes } = setup();
    await discovery.start();
    expect(discovery.devices.map((avd) => avd.id)).toEqual(['avd:Pixel_4', 'avd:Tablet']);
    expect(changes).toHaveBeenCalledTimes(1);
  });

  it('hides an AVD as soon as its emulator shows up in adb, ignoring physical devices', async () => {
    const { discovery, tracker, avds } = setup();
    await discovery.start();
    tracker.setDevices([emulator('emulator-5554'), device()]);
    await vi.advanceTimersByTimeAsync(0);
    expect(discovery.devices.map((avd) => avd.id)).toEqual(['avd:Tablet']);
    expect(avds.retain).toHaveBeenLastCalledWith(['emulator-5554']);
    expect(avds.nameOf).toHaveBeenCalledTimes(1);
  });

  it('polls again on its interval and only reports real changes', async () => {
    const { discovery, list, changes } = setup();
    await discovery.start();
    await vi.advanceTimersByTimeAsync(INTERVAL);
    expect(list).toHaveBeenCalledTimes(2);
    expect(changes).toHaveBeenCalledTimes(1);
    list.mockResolvedValueOnce(['Pixel_4']);
    await vi.advanceTimersByTimeAsync(INTERVAL);
    expect(discovery.devices.map((avd) => avd.id)).toEqual(['avd:Pixel_4']);
    expect(changes).toHaveBeenCalledTimes(2);
  });

  it('keeps only the newest answer when polls overlap', async () => {
    const { discovery, list, tracker } = setup();
    await discovery.start();
    let finishSlow = (_names: string[]): void => undefined;
    list.mockImplementationOnce(() => new Promise((resolve) => (finishSlow = resolve)));
    tracker.setDevices([]);
    tracker.setDevices([emulator('emulator-5554')]);
    await vi.advanceTimersByTimeAsync(0);
    finishSlow(['Pixel_4', 'Tablet', 'Stale']);
    await vi.advanceTimersByTimeAsync(0);
    expect(discovery.devices.map((avd) => avd.id)).toEqual(['avd:Tablet']);
  });

  it('logs once when the emulator tool is missing and recovers later', async () => {
    const { discovery, list, logger } = setup();
    list.mockRejectedValue(new Error('spawn ENOENT'));
    await discovery.start();
    await vi.advanceTimersByTimeAsync(INTERVAL);
    expect(logger.infos).toEqual(['Installed Android emulators unavailable: spawn ENOENT']);
    list.mockRejectedValueOnce('odd failure');
    list.mockResolvedValueOnce(['Pixel_4']);
    list.mockRejectedValueOnce('odd failure');
    await vi.advanceTimersByTimeAsync(INTERVAL * 3);
    expect(logger.infos).toEqual(['Installed Android emulators unavailable: spawn ENOENT', 'Installed Android emulators unavailable: odd failure']);
  });

  it('starts only once and stops polling when disposed', async () => {
    const { discovery, list, tracker, changes } = setup();
    await discovery.start();
    await discovery.start();
    discovery.dispose();
    await discovery.start();
    tracker.setDevices([emulator('emulator-5554')]);
    await vi.advanceTimersByTimeAsync(INTERVAL * 2);
    expect(list).toHaveBeenCalledTimes(1);
    expect(changes).toHaveBeenCalledTimes(1);
  });

  it('drops a poll that finishes after dispose and never starts once disposed', async () => {
    const late = setup();
    let finish = (_names: string[]): void => undefined;
    late.list.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const started = late.discovery.start();
    late.discovery.dispose();
    finish(['Pixel_4']);
    await started;
    expect(late.changes).not.toHaveBeenCalled();
    const never = setup();
    never.discovery.dispose();
    await never.discovery.start();
    expect(never.list).not.toHaveBeenCalled();
  });
});
