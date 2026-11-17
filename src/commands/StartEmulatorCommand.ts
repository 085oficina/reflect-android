import type { IDevicePicker } from '../adb/types';
import type { Device, IDeviceDiscovery } from '../devices/types';
import { isReady } from '../devices/types';
import { AVD_ID_PREFIX } from '../emulator/types';
import type { IAvdTool, IRunningAvds } from '../emulator/types';
import { CommandIds } from './commandIds';
import type { ICommand } from './types';

interface ErrorSink {
  present(error: unknown): Promise<void>;
}

export interface EmulatorStartTiming {
  readonly pollMs: number;
  readonly timeoutMs: number;
}

export type ProgressReporter = (title: string, task: () => Promise<void>) => Promise<void>;

const isAvd = (device: Device): boolean => device.id.startsWith(AVD_ID_PREFIX);

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export class StartEmulatorCommand implements ICommand {
  readonly id = CommandIds.startEmulator;

  constructor(
    private readonly tool: Pick<IAvdTool, 'launch' | 'isBooted'>,
    private readonly discovery: Pick<IDeviceDiscovery, 'devices'>,
    private readonly avds: Pick<IRunningAvds, 'nameOf'>,
    private readonly picker: IDevicePicker,
    private readonly open: (deviceId: string) => Promise<void>,
    private readonly progress: ProgressReporter,
    private readonly errors: ErrorSink,
    private readonly timing: EmulatorStartTiming,
  ) {}

  async execute(deviceId?: unknown): Promise<void> {
    try {
      await this.startChosen(deviceId);
    } catch (error) {
      await this.errors.present(error);
    }
  }

  private async startChosen(deviceId: unknown): Promise<void> {
    const avd = typeof deviceId === 'string' ? this.discovery.devices.find((device) => device.id === deviceId && isAvd(device)) : await this.pickAvd();
    return avd === undefined ? undefined : this.progress(`Starting ${avd.name}…`, () => this.startAndOpen(avd.id.slice(AVD_ID_PREFIX.length)));
  }

  private async pickAvd(): Promise<Device | undefined> {
    const candidates = this.discovery.devices.filter(isAvd);
    if (candidates.length === 0) {
      throw new Error('No Android emulator to start. Create one in the Android Studio Device Manager.');
    }
    return this.picker.pick(candidates);
  }

  private async startAndOpen(name: string): Promise<void> {
    await this.tool.launch(name);
    await this.open(await this.waitUntilBooted(name));
  }

  private async waitUntilBooted(name: string): Promise<string> {
    const deadline = Date.now() + this.timing.timeoutMs;
    while (Date.now() < deadline) {
      const serial = await this.serialOf(name);
      if (serial !== undefined && (await this.tool.isBooted(serial))) {
        return serial;
      }
      await sleep(this.timing.pollMs);
    }
    throw new Error(`The emulator ${name} did not finish starting`);
  }

  private async serialOf(name: string): Promise<string | undefined> {
    const emulators = this.discovery.devices.filter((device) => device.platform === 'android' && device.kind === 'emulator' && !isAvd(device) && isReady(device));
    for (const emulator of emulators) {
      if ((await this.avds.nameOf(emulator.id)) === name) {
        return emulator.id;
      }
    }
    return undefined;
  }
}
