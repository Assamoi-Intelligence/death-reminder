import { TestBed } from '@angular/core/testing';
import { submit } from '@angular/forms/signals';
import { provideRouter } from '@angular/router';
import { ProfileStore } from '../profile-store';
import { Setup } from './setup';

describe('Setup', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ imports: [Setup], providers: [provideRouter([])] }),
  );
  afterEach(() => localStorage.clear());

  async function render() {
    const fixture = TestBed.createComponent(Setup);
    await fixture.whenStable();
    const type = (id: string, text: string) => {
      const input: HTMLInputElement = fixture.nativeElement.querySelector(`#${id}`);
      input.value = text;
      input.dispatchEvent(new Event('input'));
      return input;
    };
    return { form: fixture.componentInstance['profileForm'], type };
  }

  it('formats typed dates as jj/mm/aaaa in the field and the form value', async () => {
    const { form, type } = await render();
    expect(type('birth', '14071992').value).toBe('14/07/1992');
    expect(form.birth().value()).toBe('14/07/1992');
  });

  it('validates the age and stores birth date + age as the end date', async () => {
    const { form, type } = await render();
    type('name', 'Inès');
    type('birth', '14071992');
    const ageError = (age: string) => {
      type('age', age);
      return form.age().errors()[0]?.kind;
    };

    expect(ageError('')).toBe('required');
    expect(ageError('80.5')).toBe('integer');
    expect(ageError('151')).toBe('max');
    expect(ageError('30')).toBe('min');
    expect(ageError('80')).toBeUndefined();

    expect(await submit(form)).toBe(true);
    expect(TestBed.inject(ProfileStore).profile()).toEqual({
      name: 'Inès',
      birth: '1992-07-14',
      death: '2072-07-14',
    });
  });

  it('prefills the age from the saved dates', async () => {
    TestBed.inject(ProfileStore).save({ name: 'Inès', birth: '1992-07-14', death: '2072-07-14' });
    const { form } = await render();
    expect(form.age().value()).toBe('80');
  });
});
