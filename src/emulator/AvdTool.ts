import { dirname, join } from 'node:path';
import type { IAdbLocator } from '../adb/types';
import type { DetachedSpawn, EmulatorExecFile, IAvdTool } from './types';

export const EMULATOR_EXECUTABLE = process.platform === 'win32' ? 'emulator.exe' : 'emulator';

export const EMULATOR_LAUNCH_ARGS: readonly string[] = ['-no-window', '-no-boot-anim', '-no-audio'];

const AVD_NAME = /^[\w.-]+$/;

export class AvdTool implements IAvdTool {
  constructor(
    private readonly locator: IAdbLocator,
    private readonly execFile: EmulatorExecFile,
    private readonly spawn: DetachedSpawn,
    private readonly executable: string,
    private readonly timeoutMs: number,
  ) {}

  async list(): Promise<string[]> {
    const stdout = await this.output(await this.emulator(), ['-list-avds']);
    return stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => AVD_NAME.test(line));
  }

  async launch(name: string): Promise<void> {
    await this.spawn(await this.emulator(), ['-avd', name, ...EMULATOR_LAUNCH_ARGS]);
  }

  async isBooted(serial: string): Promise<boolean> {
    try {
      const adb = await this.locator.locate();
      const stdout = await this.output(adb, ['-s', serial, 'shell', 'getprop', 'sys.boot_completed']);
      return stdout.trim() === '1';
    } catch {
      return false;
    }
  }

  private output(file: string, args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      this.execFile(file, args, { timeout: this.timeoutMs }, (error, stdout) => (error ? reject(error) : resolve(stdout)));
    });
  }

  private async emulator(): Promise<string> {
    const sdkRoot = dirname(dirname(await this.locator.locate()));
    return join(sdkRoot, 'emulator', this.executable);
  }
}
