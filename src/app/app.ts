import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (splash()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-ash-950/70 px-5 backdrop-blur-2xl">
        <figure class="glass max-w-md rounded-3xl px-8 py-10 text-center motion-safe:animate-rise">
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
