import { Service, signal } from '@angular/core';

export interface Profile {
  name: string;
  birth: string;
  death: string;
}

const KEY = 'sablier.profile';
const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

function read(): Profile | null {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (p && typeof p === 'object' && 'name' in p && 'birth' in p && 'death' in p) {
      const { name, birth, death } = p;
      if (typeof name === 'string' && isDay(birth) && isDay(death)) {
        return { name, birth, death } as Profile;
      }
    }
  } catch {
    // corrupted storage: treat as no profile
  }
  return null;
}

@Service()
export class ProfileStore {
  readonly profile = signal(read());

  save(profile: Profile) {
    localStorage.setItem(KEY, JSON.stringify(profile));
    this.profile.set(profile);
  }
}
