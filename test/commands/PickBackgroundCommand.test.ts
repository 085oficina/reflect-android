import { describe, expect, it, vi } from 'vitest';
import { CommandIds } from '../../src/commands/commandIds';
import { type BackgroundItem, type BackgroundQuickPick, PickBackgroundCommand } from '../../src/commands/PickBackgroundCommand';
import { Emitter } from '../../src/core/Emitter';
import type { Background } from '../../src/shared/background';

class FakeQuickPick implements BackgroundQuickPick {
  title: string | undefined;
  placeholder: string | undefined;
  items: readonly BackgroundItem[] = [];
  activeItems: readonly BackgroundItem[] = [];
  readonly active = new Emitter<readonly BackgroundItem[]>();
  readonly accept = new Emitter<void>();
  readonly hidden = new Emitter<void>();
  readonly onDidChangeActive = this.active.event;
  readonly onDidAccept = this.accept.event;
  readonly onDidHide = this.hidden.event;
  shown = false;
  disposed = false;

  show(): void {
    this.shown = true;
  }

  hide(): void {
    this.hidden.fire();
  }

  dispose(): void {
    this.disposed = true;
  }

  move(background: Background): void {
    this.activeItems = this.items.filter((item) => item.background === background);
    this.active.fire(this.activeItems);
  }
}

const setup = (current: Background = 'carbon') => {
  const pick = new FakeQuickPick();
  const backgrounds = {
    current,
    preview: vi.fn(),
    restore: vi.fn(),
    save: vi.fn(() => Promise.resolve()),
  };
  const command = new PickBackgroundCommand(backgrounds, () => pick);
  return { pick, backgrounds, command };
};

describe('PickBackgroundCommand', () => {
  it('lists every gradient with the current one marked and active', () => {
    const { pick, command } = setup('slate');
    void command.execute();
    expect(command.id).toBe(CommandIds.pickBackground);
    expect(pick.shown).toBe(true);
    expect(pick.title).toBe('Reflect: Background');
    expect(pick.placeholder).toBe('Pick the surface behind the device');
    expect(pick.items.map((item) => [item.label, item.description])).toEqual([
      ['None', undefined],
      ['Carbon', undefined],
      ['Graphite', undefined],
      ['Slate', 'current'],
      ['Moss', undefined],
      ['Clay', undefined],
      ['Paper', undefined],
    ]);
    expect(pick.activeItems.map((item) => item.background)).toEqual(['slate']);
  });

  it('previews while moving and saves the gradient picked with Enter', async () => {
    const { pick, backgrounds, command } = setup();
    const done = command.execute();
    pick.move('clay');
    pick.active.fire([]);
    pick.move('paper');
    pick.accept.fire();
    await done;
    expect(backgrounds.preview.mock.calls).toEqual([['clay'], ['paper']]);
    expect(backgrounds.save).toHaveBeenCalledWith('paper');
    expect(backgrounds.restore).not.toHaveBeenCalled();
    expect(pick.disposed).toBe(true);
  });

  it('does not save when Enter keeps the current gradient', async () => {
    const { pick, backgrounds, command } = setup('graphite');
    const done = command.execute();
    pick.accept.fire();
    await done;
    expect(backgrounds.save).not.toHaveBeenCalled();
  });

  it('does not save when Enter has no active item', async () => {
    const { pick, backgrounds, command } = setup();
    const done = command.execute();
    pick.activeItems = [];
    pick.accept.fire();
    await done;
    expect(backgrounds.save).not.toHaveBeenCalled();
  });

  it('puts the saved gradient back when closed with Esc', async () => {
    const { pick, backgrounds, command } = setup();
    const done = command.execute();
    pick.move('clay');
    pick.hide();
    await done;
    expect(backgrounds.restore).toHaveBeenCalledOnce();
    expect(backgrounds.save).not.toHaveBeenCalled();
  });
});
