import { describe, expect, it, vi } from 'vitest';
import { Emitter } from '../../src/core/Emitter';
import { MirrorBackground } from '../../src/mirror/MirrorBackground';
import type { Background } from '../../src/shared/background';
import { FakeChannel } from '../fakes/FakeSurface';

const setup = (initial: unknown = 'midnight') => {
  let value = initial;
  const changes = new Emitter<void>();
  const write = vi.fn((background: Background) => {
    value = background;
    changes.fire();
    return Promise.resolve();
  });
  const onPick = vi.fn();
  const background = new MirrorBackground({ read: () => value, write, onDidChange: changes.event }, onPick);
  return { background, write, onPick, changes, set: (next: unknown) => (value = next) };
};

const painted = (channel: FakeChannel) => channel.posted.filter((message) => message.type === 'background').map((message) => (message.type === 'background' ? message.background : undefined));

describe('MirrorBackground', () => {
  it('reads the setting, falling back to none', () => {
    expect(setup('ocean').background.current).toBe('ocean');
    expect(setup('neon').background.current).toBe('none');
  });

  it('paints a webview with the current gradient when it reports ready', () => {
    const { background } = setup('aurora');
    const channel = new FakeChannel();
    background.attach(channel);
    channel.messages.fire({ type: 'ready' });
    expect(painted(channel)).toEqual(['aurora']);
  });

  it('asks for the picker when the webview button is pressed and ignores other messages', () => {
    const { background, onPick } = setup();
    const channel = new FakeChannel();
    background.attach(channel);
    channel.messages.fire({ type: 'reconnect' });
    expect(onPick).not.toHaveBeenCalled();
    channel.messages.fire({ type: 'pick-background' });
    expect(onPick).toHaveBeenCalledOnce();
    expect(channel.posted).toEqual([]);
  });

  it('repaints every attached webview when the setting changes, and stops after detach', () => {
    const { background, changes, set } = setup('none');
    const sidebar = new FakeChannel();
    const panel = new FakeChannel();
    background.attach(sidebar);
    const panelAttachment = background.attach(panel);
    set('sunset');
    changes.fire();
    panelAttachment.dispose();
    set('graphite');
    changes.fire();
    panel.messages.fire({ type: 'ready' });
    expect(painted(sidebar)).toEqual(['sunset', 'graphite']);
    expect(painted(panel)).toEqual(['sunset']);
  });

  it('previews without saving, restores the saved one and saves through the setting', async () => {
    const { background, write } = setup('midnight');
    const channel = new FakeChannel();
    background.attach(channel);
    background.preview('ocean');
    background.restore();
    await background.save('aurora');
    expect(write).toHaveBeenCalledWith('aurora');
    expect(painted(channel)).toEqual(['ocean', 'midnight', 'aurora']);
  });

  it('stops listening when disposed', () => {
    const { background, changes } = setup();
    const channel = new FakeChannel();
    background.attach(channel);
    background.dispose();
    changes.fire();
    background.preview('ocean');
    expect(channel.posted).toEqual([]);
  });
});
