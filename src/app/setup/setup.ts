import { Component, inject, signal } from '@angular/core';
import { FieldTree, form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { ProfileStore } from '../profile-store';
import { addYears, frToIso, isoToFr, maskDay, todayIso, yearsBetween } from '../time';

@Component({
  selector: 'app-setup',
  imports: [FormField, FormRoot, RouterLink],
  template: `
    <main
      class="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))] lg:grid lg:max-w-6xl lg:grid-cols-2 lg:content-center lg:gap-x-24 lg:px-10"
    >
      <div>
        <p class="flex items-center gap-2 text-sm font-medium text-ash-300">
          <span aria-hidden="true" class="size-2 bg-blood"></span>Death Reminder
        </p>
        <h1
          class="mt-8 text-3xl font-medium leading-tight tracking-tight text-ash-50 lg:text-5xl lg:tracking-tighter"
        >
          Le temps est la seule chose qu'on ne rattrape pas.
        </h1>
        <p class="mt-3 max-w-[38ch] text-base leading-relaxed text-ash-400">
          Trois informations, gardées uniquement sur cet appareil.
        </p>
      </div>

      <form
        [formRoot]="profileForm"
        class="glass mt-10 flex flex-1 flex-col gap-6 rounded-3xl p-5 sm:p-8 lg:mt-0 lg:flex-none"
      >
        @for (f of fields; track f.key; let i = $index) {
          @let field = profileForm[f.key];
          @let showError = field().touched() && field().invalid();
          <div
            class="flex flex-col gap-2 motion-safe:animate-rise"
            [style.animation-delay.ms]="i * 90"
          >
            <label [for]="f.key" class="text-sm font-medium text-ash-200">{{ f.label }}</label>
            <input
              [id]="f.key"
              type="text"
              [formField]="field"
              [attr.autocomplete]="f.autocomplete"
              [attr.inputmode]="f.inputmode"
              [attr.placeholder]="f.placeholder"
              [attr.aria-invalid]="showError"
              [attr.aria-describedby]="f.key + '-hint ' + f.key + '-error'"
              (input)="f.key === 'birth' && maskDate($event, field)"
              class="h-12 rounded-xl border border-ash-500 bg-ash-950/40 px-4 shadow-[inset_0_1px_2px_rgb(13_6_6/0.5)] text-base text-ash-50 transition-colors duration-300 placeholder:text-ash-400 focus:border-blood focus:outline-2 focus:outline-offset-2 focus:outline-blood aria-[invalid=true]:border-red-400"
            />
            <p [id]="f.key + '-hint'" class="text-sm text-ash-400">{{ f.hint }}</p>
            <p [id]="f.key + '-error'" class="text-sm text-red-400" aria-live="polite">
              @if (showError) {
                {{ field().errors()[0].message }}
              }
            </p>
          </div>
        }

        <div class="mt-auto flex flex-col gap-3 pt-6">
          <button
            type="submit"
            class="h-14 rounded-xl bg-blood font-medium shadow-[inset_0_1px_0_rgb(255_236_232/0.35)] text-ash-950 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood active:scale-[0.98]"
          >
            {{ editing ? 'Enregistrer' : 'Commencer' }}
          </button>
          @if (editing) {
            <a
              routerLink="/"
              class="flex h-12 items-center justify-center rounded-xl text-ash-300 focus-visible:outline-2 focus-visible:outline-blood"
              >Annuler</a
            >
          }
        </div>
      </form>
    </main>
  `,
})
export class Setup {
  private readonly store = inject(ProfileStore);
  private readonly router = inject(Router);

  private readonly saved = this.store.profile();
  protected readonly editing = this.saved !== null;
  protected readonly fields = [
    {
      key: 'name',
      label: 'Prénom',
      autocomplete: 'given-name',
      inputmode: null,
      placeholder: null,
      hint: 'Pour personnaliser l’affichage.',
    },
    {
      key: 'birth',
      label: 'Date de naissance',
      autocomplete: 'bday',
      inputmode: 'numeric',
      placeholder: 'jj/mm/aaaa',
      hint: 'Au format jj/mm/aaaa, par exemple 14/07/1992.',
    },
    {
      key: 'age',
      label: 'À quel âge penses-tu partir ?',
      autocomplete: 'off',
      inputmode: 'numeric',
      placeholder: null,
      hint: 'En années. Une estimation suffit : l’espérance de vie tourne autour de 80 ans.',
    },
  ] as const;

  // Birth is typed as jj/mm/aaaa and the end as an age; both are stored as ISO 'YYYY-MM-DD' dates.
  private readonly model = signal({
    name: this.saved?.name ?? '',
    birth: this.saved ? isoToFr(this.saved.birth) : '',
    age: this.saved ? String(yearsBetween(this.saved.birth, this.saved.death)) : '',
  });
  protected readonly profileForm = form(
    this.model,
    (p) => {
      required(p.name, { message: 'Indique ton prénom.' });
      required(p.birth, { message: 'Indique ta date de naissance.' });
      required(p.age, { message: 'Indique un âge.' });
      validate(p.birth, ({ value }) => {
        if (!value()) return null; // reported by required()
        const iso = frToIso(value());
        if (!iso) return { kind: 'date', message: 'Date invalide (format jj/mm/aaaa).' };
        return iso > todayIso()
          ? { kind: 'future', message: 'Cette date est dans le futur.' }
          : null;
      });
      validate(p.age, ({ value, valueOf }) => {
        if (!value()) return null; // reported by required()
        if (!/^\d+$/.test(value()))
          return { kind: 'integer', message: 'Indique un nombre entier, par exemple 80.' };
        const age = Number(value());
        if (age > 150) return { kind: 'max', message: '150 ans maximum.' };
        const birth = frToIso(valueOf(p.birth));
        if (!birth) return null; // the birth field reports its own error
        const current = yearsBetween(birth, todayIso());
        return age > current
          ? null
          : { kind: 'min', message: `Choisis un âge supérieur à ton âge actuel (${current} ans).` };
      });
    },
    {
      submission: {
        action: async () => {
          const { name, birth, age } = this.model();
          // Submission only runs once validation passed, so the birth date parses.
          const birthIso = frToIso(birth)!;
          this.store.save({
            name: name.trim(),
            birth: birthIso,
            death: addYears(birthIso, Number(age)),
          });
          await this.router.navigateByUrl('/');
          return null;
        },
      },
    },
  );

  /** Rewrites the typed text as jj/mm/aaaa; sets the DOM and the model so the result holds whichever listener runs first. */
  protected maskDate(event: Event, field: FieldTree<string>) {
    const input = event.target as HTMLInputElement;
    input.value = maskDay(input.value);
    field().value.set(input.value);
  }
}
