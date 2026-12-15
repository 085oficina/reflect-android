import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AvdTool, EMULATOR_LAUNCH_ARGS } from '../../src/emulator/AvdTool';

const ADB = '/sdk/platform-tools/adb';

const setup = (stdout = 'Pixel_4\nTablet_API_35\n') => {
  const replies: (Error | string)[] = [];
  const execFile = vi.fn((_file: string, _args: string[], _options: { readonly timeout: number }, callback: (error: Error | null, stdout: string) => void) => {
    const reply = replies.shift() ?? stdout;
    callback(reply instanceof Error ? reply : null, reply instanceof Error ? '' : reply);
  });
  const spawn = vi.fn(() => Promise.resolve());
  const tool = new AvdTool({ locate: () => Promise.resolve(ADB) }, execFile, spawn, 'emulator', 5_000);
  return { tool, execFile, spawn, replies };
};

describe('AvdTool', () => {
  it('lists the installed AVDs with the emulator next to adb in the SDK', async () => {
    const { tool, execFile } = setup('INFO    | Storing crashdata\r\nPixel_4\r\n\r\nTablet_API_35\n');
    expect(await tool.list()).toEqual(['Pixel_4', 'Tablet_API_35']);
    expect(execFile).toHaveBeenCalledWith(join('/sdk', 'emulator', 'emulator'), ['-list-avds'], { timeout: 5_000 }, expect.any(Function));
  });

  it('starts an AVD without a window', async () => {
    const { tool, spawn } = setup();
    await tool.launch('Pixel_4');
    expect(spawn).toHaveBeenCalledWith(join('/sdk', 'emulator', 'emulator'), ['-avd', 'Pixel_4', ...EMULATOR_LAUNCH_ARGS]);
    expect(EMULATOR_LAUNCH_ARGS).toContain('-no-window');
  });

  it('reports boot completion from the device property', async () => {
    const { tool, execFile, replies } = setup('1\n');
    expect(await tool.isBooted('emulator-5554')).toBe(true);
    expect(execFile).toHaveBeenCalledWith(ADB, ['-s', 'emulator-5554', 'shell', 'getprop', 'sys.boot_completed'], { timeout: 5_000 }, expect.any(Function));
    replies.push('\n');
    expect(await tool.isBooted('emulator-5554')).toBe(false);
    replies.push(new Error('device offline'));
    expect(await tool.isBooted('emulator-5554')).toBe(false);
  });
});

describe('EMULATOR_EXECUTABLE', () => {
  const originalPlatform = process.platform;

  const loadWithPlatform = async (platform: NodeJS.Platform) => {
    Object.defineProperty(process, 'platform', { value: platform });
    vi.resetModules();
    return import('../../src/emulator/AvdTool');
  };

  afterEach(() => {
    Object.defineProperty(process, 'platform', { value: originalPlatform });
    vi.resetModules();
  });

  it('uses emulator.exe on Windows and emulator elsewhere', async () => {
    expect((await loadWithPlatform('win32')).EMULATOR_EXECUTABLE).toBe('emulator.exe');
    expect((await loadWithPlatform('darwin')).EMULATOR_EXECUTABLE).toBe('emulator');
  });
});
