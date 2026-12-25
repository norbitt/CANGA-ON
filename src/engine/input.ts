export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  meleePressed: boolean;
  shootPressed: boolean;
  shootHeld: boolean;
  throwPressed: boolean;
  dashPressed: boolean;
  cycleWeaponPressed: boolean;
  pausePressed: boolean;
  mutePressed: boolean;
  confirmPressed: boolean;
  switchHero: number | null;
}

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export class InputManager {
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;

  constructor(target: Window = window) {
    this.boundKeyDown = (e) => this.onKeyDown(e);
    this.boundKeyUp = (e) => this.onKeyUp(e);
    this.boundBlur = () => this.clear();
    target.addEventListener('keydown', this.boundKeyDown);
    target.addEventListener('keyup', this.boundKeyUp);
    target.addEventListener('blur', this.boundBlur);
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (PREVENT_DEFAULT_KEYS.has(e.code)) {
      e.preventDefault();
    }
    if (!this.held.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.held.add(e.code);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.held.delete(e.code);
  }

  public clear(): void {
    this.held.clear();
    this.justPressed.clear();
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
  }

  private anyHeld(codes: string[]): boolean {
    for (const c of codes) {
      if (this.held.has(c)) return true;
    }
    return false;
  }

  private anyPressed(codes: string[]): boolean {
    for (const c of codes) {
      if (this.justPressed.has(c)) return true;
    }
    return false;
  }

  public snapshot(): InputState {
    let switchHero: number | null = null;
    if (this.justPressed.has('Digit1')) switchHero = 0;
    else if (this.justPressed.has('Digit2')) switchHero = 1;
    else if (this.justPressed.has('Digit3')) switchHero = 2;
    else if (this.justPressed.has('Digit4')) switchHero = 3;

    return {
      left: this.anyHeld(['KeyA', 'ArrowLeft']),
      right: this.anyHeld(['KeyD', 'ArrowRight']),
      up: this.anyHeld(['KeyW', 'ArrowUp']),
      down: this.anyHeld(['KeyS', 'ArrowDown']),
      jumpPressed: this.anyPressed(['Space', 'KeyW', 'ArrowUp']),
      jumpHeld: this.anyHeld(['Space', 'KeyW', 'ArrowUp']),
      meleePressed: this.anyPressed(['KeyJ', 'KeyZ']),
      shootPressed: this.anyPressed(['KeyK', 'KeyX']),
      shootHeld: this.anyHeld(['KeyK', 'KeyX']),
      throwPressed: this.anyPressed(['KeyE', 'KeyC']),
      dashPressed: this.anyPressed(['ShiftLeft', 'ShiftRight', 'KeyL']),
      cycleWeaponPressed: this.anyPressed(['KeyQ', 'Tab']),
      pausePressed: this.anyPressed(['KeyP', 'Escape']),
      mutePressed: this.anyPressed(['KeyM']),
      confirmPressed: this.anyPressed(['Enter', 'Space']),
      switchHero,
    };
  }

  public endTick(): void {
    this.justPressed.clear();
  }
}
