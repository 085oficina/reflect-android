import { Emitter } from '../core/Emitter';
import type { IDisposable, ILogger } from '../core/types';
import type { Device, IDeviceDiscovery } from '../devices/types';
import { AVD_ID_PREFIX } from './types';
import type { IAvdTool, IRunningAvds } from './types';

export const toAvdDevice = (name: string): Device => ({
  id: `${AVD_ID_PREFIX}${name}`,
  platform: 'android',
  kind: 'emulator',
  name: name.replace(/_/g, ' '),
  model: undefined,
  detail: 'AVD',
  state: 'shutdown',
});

const isAndroidEmulator = (device: Device): boolean => device.platform === 'android' && device.kind === 'emulator' && !device.id.startsWith(AVD_ID_PREFIX);

const signature = (devices: readonly Device[]): string => devices.map((device) => device.id).join('|');

export class AvdDiscovery implements IDeviceDiscovery {
  private readonly changeEmitter = new Emitter<readonly Device[]>();
  private readonly failEmitter = new Emitter<Error>();
  private current: readonly Device[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private subscription: IDisposable | undefined;
  private started = false;
  private disposed = false;
  private failing = false;
  private latestPoll = 0;

  readonly onDidChangeDevices = this.changeEmitter.event;
  readonly onDidFail = this.failEmitter.event;

  constructor(
    private readonly tool: Pick<IAvdTool, 'list'>,
    private readonly running: Pick<IDeviceDiscovery, 'devices' | 'onDidChangeDevices'>,
    private readonly avds: IRunningAvds,
    private readonly logger: ILogger,
    private readonly intervalMs: number,
  ) {}

  get devices(): readonly Device[] {
    return this.current;
  }

  async start(): Promise<void> {
    if (this.started || this.disposed) {
      return;
    }
    this.started = true;
    this.subscription = this.running.onDidChangeDevices(() => void this.poll());
    await this.poll();
    this.scheduleNext();
  }

  dispose(): void {
    this.disposed = true;
    clearTimeout(this.timer);
    this.subscription?.dispose();
    this.changeEmitter.dispose();
    this.failEmitter.dispose();
  }

  private scheduleNext(): void {
    if (this.disposed) {
      return;
    }
    this.timer = setTimeout(() => void this.poll().then(() => this.scheduleNext()), this.intervalMs);
  }

  private async poll(): Promise<void> {
    const poll = ++this.latestPoll;
    try {
      const devices = await this.stoppedAvds();
      this.failing = false;
      if (poll === this.latestPoll) {
        this.update(devices);
      }
    } catch (error) {
      this.reportFailure(error);
    }
  }

  private async stoppedAvds(): Promise<Device[]> {
    const installed = await this.tool.list();
    const serials = this.running.devices.filter(isAndroidEmulator).map((device) => device.id);
    this.avds.retain(serials);
    const runningNames = new Set(await Promise.all(serials.map((serial) => this.avds.nameOf(serial))));
    return installed.filter((name) => !runningNames.has(name)).map(toAvdDevice);
  }

  private update(devices: readonly Device[]): void {
    if (this.disposed || signature(devices) === signature(this.current)) {
      return;
    }
    this.current = devices;
    this.changeEmitter.fire(devices);
  }

  private reportFailure(error: unknown): void {
    if (!this.failing) {
      this.logger.info(`Installed Android emulators unavailable: ${error instanceof Error ? error.message : String(error)}`);
    }
    this.failing = true;
  }
}
