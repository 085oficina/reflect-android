import type { Event, IDisposable } from '../core/types';
import { type Background, toBackground } from '../shared/background';
import type { IWebviewChannel } from './types';

/** The `reflect.background` setting. */
export interface BackgroundSetting {
  read(): unknown;
  write(background: Background): Promise<void>;
  readonly onDidChange: Event<void>;
}

/**
 * Keeps every mirror webview (sidebar and editor tabs) painted with the chosen background.
 * A webview gets the current value when it reports `ready` and again whenever the setting
 * changes; `preview` paints without saving, for the picker's live preview.
 */
export class MirrorBackground implements IDisposable {
  private readonly channels = new Set<IWebviewChannel>();
  private readonly subscription: IDisposable;

  constructor(
    private readonly setting: BackgroundSetting,
    private readonly onPick: () => void,
  ) {
    this.subscription = setting.onDidChange(() => this.paint(this.current));
  }

  get current(): Background {
    return toBackground(this.setting.read());
  }

  attach(channel: IWebviewChannel): IDisposable {
    this.channels.add(channel);
    const subscription = channel.onMessage((message) => {
      if (message.type === 'ready') {
        channel.post({ type: 'background', background: this.current });
      } else if (message.type === 'pick-background') {
        this.onPick();
      }
    });
    return {
      dispose: () => {
        subscription.dispose();
        this.channels.delete(channel);
      },
    };
  }

  preview(background: Background): void {
    this.paint(background);
  }

  restore(): void {
    this.paint(this.current);
  }

  save(background: Background): Promise<void> {
    return this.setting.write(background);
  }

  dispose(): void {
    this.subscription.dispose();
    this.channels.clear();
  }

  private paint(background: Background): void {
    for (const channel of this.channels) {
      channel.post({ type: 'background', background });
    }
  }
}
