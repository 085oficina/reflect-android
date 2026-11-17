import type { IEmulatorConsole, IRunningAvds } from './types';

export class RunningAvds implements IRunningAvds {
  private readonly names = new Map<string, string>();

  constructor(private readonly console: IEmulatorConsole) {}

  async nameOf(serial: string): Promise<string | undefined> {
    const known = this.names.get(serial);
    if (known !== undefined) {
      return known;
    }
    try {
      const name = (await this.console.run(serial, ['avd', 'name'])).trim();
      this.names.set(serial, name);
      return name;
    } catch {
      return undefined;
    }
  }

  retain(serials: readonly string[]): void {
    for (const serial of [...this.names.keys()].filter((known) => !serials.includes(known))) {
      this.names.delete(serial);
    }
  }
}
