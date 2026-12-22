import { type Background, DEFAULT_BACKGROUND } from '../shared/background';

/** Paints the gradient behind the device and adds the toolbar button that opens the picker. */
export class StageBackground {
  readonly button: HTMLButtonElement;

  constructor(
    toolbar: HTMLElement,
    private readonly stage: HTMLElement,
    onPick: () => void,
  ) {
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.className = 'toolbar__button codicon codicon-symbol-color';
    this.button.title = 'Background';
    this.button.setAttribute('aria-label', 'Background');
    this.button.addEventListener('click', onPick);
    const group = document.createElement('div');
    group.className = 'toolbar__group';
    group.append(this.button);
    toolbar.insertBefore(group, toolbar.querySelector('.toolbar__timer'));
    this.set(DEFAULT_BACKGROUND);
  }

  set(background: Background): void {
    this.stage.dataset['background'] = background;
  }
}
