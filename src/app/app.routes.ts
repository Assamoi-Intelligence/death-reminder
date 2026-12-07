import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { ProfileStore } from './profile-store';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./life/life').then((m) => m.Life),
    canActivate: [
      () => inject(ProfileStore).profile() !== null || inject(Router).parseUrl('/setup'),
    ],
  },
  { path: 'setup', loadComponent: () => import('./setup/setup').then((m) => m.Setup) },
  { path: '**', redirectTo: '' },
];
