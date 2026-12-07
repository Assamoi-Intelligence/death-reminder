import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (splash()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-ash-950 px-8">
        <figure class="max-w-md text-center motion-safe:animate-rise">
          <blockquote class="text-xl leading-relaxed text-ash-100 italic">
            « Enseigne-nous à bien compter nos jours, afin que nous appliquions notre cœur à la
            sagesse. »
          </blockquote>
          <figcaption class="mt-4 text-sm text-ash-400">Psaume 90:12</figcaption>
        </figure>
      </div>
    }
    <router-outlet />
  `,
})
export class App {
  protected readonly splash = signal(true);

  constructor() {
    setTimeout(() => this.splash.set(false), 1000);
  }
}
