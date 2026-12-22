import type { IDisposable } from '../core/types';
import { BACKGROUND_LABELS, BACKGROUNDS, type Background } from '../shared/background';
import { CommandIds } from './commandIds';
import type { ICommand } from './types';

export interface BackgroundItem {
  readonly label: string;
  readonly description?: string;
  readonly background: Background;
}

/** The slice of `vscode.QuickPick` the command uses. */
export interface BackgroundQuickPick extends IDisposable {
  title: string | undefined;
  placeholder: string | undefined;
  items: readonly BackgroundItem[];
  activeItems: readonly BackgroundItem[];
  readonly onDidChangeActive: (listener: (items: readonly BackgroundItem[]) => void) => IDisposable;
  readonly onDidAccept: (listener: () => void) => IDisposable;
  readonly onDidHide: (listener: () => void) => IDisposable;
  show(): void;
  hide(): void;
}

interface Backgrounds {
  readonly current: Background;
  preview(background: Background): void;
  restore(): void;
  save(background: Background): Promise<void>;
}

/** Lists the backgrounds with a live preview; Enter saves, Esc puts the saved one back. */
export class PickBackgroundCommand implements ICommand {
  readonly id = CommandIds.pickBackground;

  constructor(
    private readonly backgrounds: Backgrounds,
    private readonly createQuickPick: () => BackgroundQuickPick,
  ) {}

  execute(): Promise<void> {
    const current = this.backgrounds.current;
    const items = BACKGROUNDS.map((background) => ({
      label: BACKGROUND_LABELS[background],
      background,
      ...(background === current ? { description: 'current' } : {}),
    }));
    const pick = this.createQuickPick();
    pick.title = 'Reflect: Background';
    pick.placeholder = 'Pick the surface behind the device';
    pick.items = items;
    pick.activeItems = items.filter((item) => item.background === current);
    let accepted = false;
    return new Promise((resolve) => {
      const subscriptions = [
        pick.onDidChangeActive(([item]) => item && this.backgrounds.preview(item.background)),
        pick.onDidAccept(() => {
          const [item] = pick.activeItems;
          accepted = true;
          pick.hide();
          if (item && item.background !== current) {
            void this.backgrounds.save(item.background);
          }
        }),
        pick.onDidHide(() => {
          if (!accepted) {
            this.backgrounds.restore();
          }
          subscriptions.forEach((subscription) => subscription.dispose());
          pick.dispose();
          resolve();
        }),
      ];
      pick.show();
    });
  }
}
