import { afterRenderEffect, Component, ElementRef, input, viewChild } from '@angular/core';

const LIVED = '#94544c'; // ash-500: 4:1 against the background
const NOW = '#e8382f'; // blood
const LEFT = '#eddcd6'; // ash-200

/** One cell per unit of life: lived, current, remaining. */
@Component({
  selector: 'app-life-grid',
  template: `<canvas #canvas class="block w-full" role="img" [attr.aria-label]="label()"></canvas>`,
})
export class LifeGrid {
  readonly total = input.required<number>();
  readonly lived = input.required<number>();
  readonly columns = input.required<number>();
  readonly label = input.required<string>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    // shortcut: drawn at the width seen on render; a rotation just rescales the bitmap. Add a ResizeObserver if blur matters.
    afterRenderEffect(() => {
      const el = this.canvas().nativeElement;
      const [total, lived, cols] = [this.total(), this.lived(), this.columns()];
      const cell = el.clientWidth / cols;
      const size = cell * 0.72;
      const height = Math.ceil(total / cols) * cell;
      const dpr = devicePixelRatio || 1;

      el.width = el.clientWidth * dpr;
      el.height = height * dpr;
      el.style.height = `${height}px`;
      const ctx = el.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      for (let i = 0; i < total; i++) {
        ctx.fillStyle = i < lived ? LIVED : i === lived ? NOW : LEFT;
        ctx.beginPath();
        ctx.roundRect((i % cols) * cell, Math.floor(i / cols) * cell, size, size, size * 0.1);
        ctx.fill();
      }
    });
  }
}
