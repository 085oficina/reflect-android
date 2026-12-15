import type { Device } from '../devices/types';
import { CommandIds } from './commandIds';
import type { ICommand } from './types';

interface ClosableMirrors {
  close(): Device | undefined;
}

interface Simctl {
  run(args: readonly string[]): Promise<string>;
}

interface EmulatorConsole {
  run(serial: string, args: readonly string[]): Promise<string>;
}

interface ErrorSink {
  present(error: unknown): Promise<void>;
}

export class CloseDeviceCommand implements ICommand {
  readonly id = CommandIds.closeDevice;

  constructor(private readonly mirrors: ClosableMirrors) {}

  execute(): Promise<void> {
    this.mirrors.close();
    return Promise.resolve();
  }
}

export class ShutDownDeviceCommand implements ICommand {
  readonly id = CommandIds.shutDownDevice;

  constructor(
    private readonly mirrors: ClosableMirrors,
    private readonly simctl: Simctl,
    private readonly emulatorConsole: EmulatorConsole,
    private readonly errors: ErrorSink,
  ) {}

  async execute(): Promise<void> {
    const device = this.mirrors.close();
    try {
      await this.shutDown(device);
    } catch (error) {
      await this.errors.present(error);
    }
  }

  private async shutDown(device: Device | undefined): Promise<void> {
    if (device?.kind === 'simulator') {
      await this.simctl.run(['shutdown', device.id]);
    } else if (device?.kind === 'emulator') {
      await this.emulatorConsole.run(device.id, ['kill']);
    }
  }
}
