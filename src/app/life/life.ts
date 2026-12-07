import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProfileStore } from '../profile-store';
import { Reminder } from '../reminder';
import { lifeStats, parseDay, todayIso, Unit } from '../time';
import { Hourglass } from './hourglass';
import { LifeGrid } from './life-grid';

const UNITS = [
  { id: 'hours', label: 'Heures', word: 'heures', columns: 0 },
  { id: 'weeks', label: 'Semaines', word: 'semaines', columns: 52 },
  { id: 'years', label: 'Années', word: 'ans', columns: 10 },
] as const;

const fmt = new Intl.NumberFormat('fr-FR');
const pad = (n: number) => String(n).padStart(2, '0');
const hms = (ms: number) => {
  const secs = Math.max(0, Math.floor(ms / 1000));
  return {
    h: fmt.format(Math.floor(secs / 3600)),
    m: pad(Math.floor(secs / 60) % 60),
    s: pad(secs % 60),
  };
};

@Component({
  selector: 'app-life',
  imports: [RouterLink, LifeGrid, Hourglass],
  template: `
    <main
      class="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] lg:max-w-6xl lg:px-10"
    >
      <header class="flex items-center justify-between">
        <p class="flex items-center gap-2 text-sm font-medium text-ash-300">
          <span aria-hidden="true" class="size-2 bg-blood"></span>Death Reminder
        </p>
        <a
          routerLink="/setup"
          class="glass flex h-11 items-center rounded-full px-4 text-sm text-ash-300 transition-colors hover:text-ash-50 focus-visible:outline-2 focus-visible:outline-blood"
          >Modifier</a
        >
      </header>

      <div
        class="mt-8 grid gap-5 lg:mt-16 lg:gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr] lg:gap-x-20"
      >
        <div class="glass rounded-3xl p-5 motion-safe:animate-rise sm:p-8">
          <h1 class="text-2xl lg:text-3xl font-medium tracking-tight text-ash-50">
            {{ profile.name }}, il te reste
          </h1>

          <p class="mt-2 flex items-baseline gap-3">
            <span
              class="font-display text-7xl font-medium tracking-tight text-blood lg:text-8xl tabular-nums"
              >{{ remaining() }}</span
            >
            <span class="text-lg text-ash-300">{{ unit().word }}</span>
          </p>
          <p class="mt-3 text-sm text-ash-400">
            Déjà vécu : <span class="font-display text-ash-200 tabular-nums">{{ lived() }}</span>
            {{ unit().word }} <span aria-hidden="true">&middot;</span> {{ percent() }}
          </p>

          <div
            role="progressbar"
            aria-label="Part de vie déjà vécue"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="percentValue()"
            class="mt-5 h-1.5 overflow-hidden rounded-full bg-ash-950/60"
          >
            <div
              class="h-full origin-left rounded-full bg-blood transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
              [style.transform]="'scaleX(' + stats().ratio + ')'"
            ></div>
          </div>

          <fieldset class="mt-10">
            <legend class="sr-only">Unité de temps</legend>
            <div class="relative grid grid-cols-3 rounded-xl border border-ash-800 bg-ash-950/50 p-1 shadow-[inset_0_1px_2px_rgb(13_6_6/0.6)]">
              <span
                aria-hidden="true"
                class="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-ash-100 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                [style.transform]="'translateX(' + unitIndex() * 100 + '%)'"
              ></span>
              @for (u of units; track u.id) {
                <label
                  class="relative flex h-11 cursor-pointer select-none items-center justify-center rounded-lg text-sm font-medium transition-colors duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blood"
                  [class.text-ash-950]="unit().id === u.id"
                  [class.text-ash-300]="unit().id !== u.id"
                >
                  <input
                    type="radio"
                    name="unit"
                    class="sr-only"
                    [value]="u.id"
                    [checked]="unit().id === u.id"
                    (change)="unitId.set(u.id)"
                  />
                  {{ u.label }}
                </label>
              }
            </div>
          </fieldset>
        </div>

        <section
          aria-label="Visualisation"
          class="glass rounded-3xl p-5 motion-safe:animate-rise sm:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
          style="animation-delay: 120ms"
        >
          @if (unit().columns) {
            <app-life-grid
              [total]="stats().total"
              [lived]="stats().lived"
              [columns]="unit().columns"
              [label]="gridLabel()"
            />
            <ul class="mt-4 flex gap-5 text-xs text-ash-400">
              <li class="flex items-center gap-2">
                <span class="size-2.5 rounded-[1px] bg-ash-500"></span>Vécu
              </li>
              <li class="flex items-center gap-2">
                <span class="size-2.5 rounded-[1px] bg-blood"></span>Maintenant
              </li>
              <li class="flex items-center gap-2">
                <span class="size-2.5 rounded-[1px] bg-ash-200"></span>Restant
              </li>
            </ul>
          } @else {
            <div>
              <div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-6 sm:gap-10">
                <app-hourglass
                  class="w-20 sm:w-28"
                  [ratio]="stats().ratio"
                  [label]="hourglassLabel()"
                />
                <dl class="flex flex-col gap-5">
                  @for (c of clock(); track c.label; let first = $first) {
                    <div [class]="first ? '' : 'border-t border-ash-800 pt-5'">
                      <dt class="flex items-center gap-2 text-sm text-ash-400">
                        <span class="size-2.5 rounded-[1px]" [class]="c.swatch"></span>{{ c.label }}
                      </dt>
                      <dd class="mt-1 font-display text-3xl text-ash-50 tabular-nums sm:text-4xl">
                        {{ c.h }}<span class="text-base text-ash-400"> h</span>
                      </dd>
                      <dd class="font-display text-sm text-ash-400 tabular-nums">
                        {{ c.m }} min {{ c.s }} s
                      </dd>
                    </div>
                  }
                </dl>
              </div>
              <p class="mt-6 text-sm text-ash-400">Chaque grain qui tombe ne remonte pas.</p>
            </div>
          }
        </section>

        <section
          aria-labelledby="reminder-title"
          class="glass rounded-3xl p-5 motion-safe:animate-rise sm:p-8 lg:self-start"
          style="animation-delay: 240ms"
        >
          <h2 id="reminder-title" class="font-medium text-ash-100">Rappel quotidien</h2>
          <p class="mt-1 text-sm leading-relaxed text-ash-400" aria-live="polite">
            @switch (reminder.permission()) {
              @case ('granted') {
                Activé : le décompte t'est envoyé une fois par jour, à l'ouverture de l'app.
              }
              @case ('denied') {
                Les notifications sont bloquées. Autorise-les dans les réglages du navigateur.
              }
              @case ('unsupported') {
                Ce navigateur ne gère pas les notifications. Sur iPhone, ajoute d'abord l'app à
                l'écran d'accueil.
              }
              @default {
                Reçois chaque jour le nombre d'heures, de semaines et d'années qu'il te reste.
              }
            }
          </p>
          @if (reminder.permission() === 'default' || reminder.permission() === 'granted') {
            <button
              type="button"
              (click)="reminder.enable(summary(), today())"
              class="mt-4 h-12 w-full rounded-xl border border-ash-500 bg-ash-50/5 font-medium text-ash-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood active:scale-[0.98]"
            >
              {{
                reminder.permission() === 'granted'
                  ? 'Envoyer le rappel maintenant'
                  : 'Activer les notifications'
              }}
            </button>
          }
        </section>
      </div>
    </main>
  `,
})
export class Life {
  // The route guard guarantees a profile.
  protected readonly profile = inject(ProfileStore).profile()!;
  protected readonly reminder = inject(Reminder);

  protected readonly units = UNITS;
  protected readonly unitId = signal<Unit>('hours');
  protected readonly unitIndex = computed(() => UNITS.findIndex((u) => u.id === this.unitId()));
  protected readonly unit = computed(() => UNITS[this.unitIndex()]);

  private readonly now = signal(Date.now());
  protected readonly today = computed(() => todayIso(this.now()));
  protected readonly stats = computed(() =>
    lifeStats(this.profile.birth, this.profile.death, this.now(), this.unitId()),
  );
  protected readonly remaining = computed(() => fmt.format(this.stats().remaining));
  protected readonly lived = computed(() => fmt.format(this.stats().lived));
  protected readonly percentValue = computed(() => Math.round(this.stats().ratio * 1000) / 10);
  protected readonly percent = computed(() => `${fmt.format(this.percentValue())} %`);
  protected readonly gridLabel = computed(
    () =>
      `Grille de ${fmt.format(this.stats().total)} ${this.unit().word}. Vécu : ${this.lived()}. Restant : ${this.remaining()}.`,
  );

  protected readonly hourglassLabel = computed(
    () => `Sablier : ${this.percent()} de ta vie déjà écoulé.`,
  );
  protected readonly clock = computed(() => {
    const [birth, death, now] = [
      parseDay(this.profile.birth),
      parseDay(this.profile.death),
      this.now(),
    ];
    return [
      { label: 'Restant', swatch: 'bg-ash-200', ...hms(death - now) },
      { label: 'Déjà écoulé', swatch: 'bg-ash-500', ...hms(Math.min(now, death) - birth) },
    ];
  });

  protected readonly summary = computed(() => {
    const parts = UNITS.map(
      (u) =>
        `${fmt.format(lifeStats(this.profile.birth, this.profile.death, this.now(), u.id).remaining)} ${u.word}`,
    );
    return `${this.profile.name}, il te reste ${parts.join(' · ')}.`;
  });

  constructor() {
    const id = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
    // Re-evaluates when the day changes; Reminder dedupes to one notification per day.
    effect(() => void this.reminder.notifyOnce(this.summary(), this.today()));
  }
}
