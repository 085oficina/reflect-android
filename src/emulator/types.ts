export type EmulatorExecFile = (
  file: string,
  args: string[],
  options: { readonly timeout: number },
  callback: (error: Error | null, stdout: string) => void,
) => unknown;

export interface IEmulatorConsole {
  run(serial: string, args: readonly string[]): Promise<string>;
}

export interface IAppVisibility {
  hide(pid: number): Promise<void>;
  unhide(pid: number): Promise<void>;
}

export const AVD_ID_PREFIX = 'avd:';

export interface IAvdTool {
  list(): Promise<string[]>;
  launch(name: string): Promise<void>;
  isBooted(serial: string): Promise<boolean>;
}

export interface IRunningAvds {
  nameOf(serial: string): Promise<string | undefined>;
  retain(serials: readonly string[]): void;
}

export type DetachedSpawn = (file: string, args: readonly string[]) => Promise<void>;
