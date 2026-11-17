import type { Device, Platform } from '../devices/types';
import { CommandIds } from './commandIds';
import type { ICommand } from './types';

export class BootDeviceCommand implements ICommand {
  readonly id = CommandIds.bootDevice;

  constructor(
    private readonly devices: () => readonly Device[],
    private readonly bootCommands: Readonly<Record<Platform, string>>,
    private readonly run: (commandId: string, deviceId: string) => Promise<void>,
  ) {}

  async execute(deviceId?: unknown): Promise<void> {
    const device = this.devices().find((candidate) => candidate.id === deviceId);
    if (device === undefined) {
      return;
    }
    await this.run(this.bootCommands[device.platform], device.id);
  }
}
