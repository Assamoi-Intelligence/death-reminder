import { Component, computed, input } from '@angular/core';

/**
 * Hourglass: the top bulb holds the time left, the bottom one the time already lived.
 * Bulbs are triangles, so sand height follows area, not the ratio itself.
 */
@Component({
  selector: 'app-hourglass',
  host: { class: 'block' },
  template: `
    <svg viewBox="0 0 100 160" class="block w-full" role="img" [attr.aria-label]="label()">
      <defs>
        <clipPath id="hg-top"><polygon points="19,17 81,17 52,77 48,77" /></clipPath>
        <clipPath id="hg-bottom"><polygon points="48,81 52,81 81,143 19,143" /></clipPath>
      </defs>

      <g clip-path="url(#hg-top)">
        <rect
          class="sand"
          x="0"
          y="17"
          width="100"
          height="60"
          fill="#eddcd6"
          [style.transform]="topScale()"
        />
      </g>
      @if (ratio() > 0 && ratio() < 1) {
        <line
          class="stream"
          x1="50"
          y1="76"
          x2="50"
          y2="143"
          stroke="#e8382f"
          stroke-width="1.4"
          stroke-dasharray="2 4"
        />
      }
      <g clip-path="url(#hg-bottom)">
        <rect
          class="sand"
          x="0"
          y="81"
          width="100"
          height="62"
          fill="#94544c"
          [style.transform]="bottomScale()"
        />
      </g>

      <path
        d="M16 13 H84 L53 79 L84 147 H16 L47 79 Z"
        fill="none"
        stroke="#6b3631"
        stroke-width="1.5"
        stroke-linejoin="round"
      />
      <rect x="8" y="5" width="84" height="6" rx="3" fill="#c09a92" />
      <rect x="8" y="149" width="84" height="6" rx="3" fill="#c09a92" />
    </svg>
  `,
  styles: `
    .sand {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      transition: transform 1s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @media (prefers-reduced-motion: no-preference) {
      .stream {
        animation: fall 0.6s linear infinite;
      }
    }
    @keyframes fall {
      to {
        stroke-dashoffset: -6;
      }
    }
  `,
})
export class Hourglass {
  /** Share of life already lived, 0..1. */
  readonly ratio = input.required<number>();
  readonly label = input.required<string>();

  // Apex-down triangle: area left = (h/H)^2. Apex-up triangle: area filled = 1 - (1 - h/H)^2.
  protected readonly topScale = computed(() => `scaleY(${Math.sqrt(1 - this.ratio())})`);
  protected readonly bottomScale = computed(() => `scaleY(${1 - Math.sqrt(1 - this.ratio())})`);
}
