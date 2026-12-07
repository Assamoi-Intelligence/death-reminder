import { Service, signal } from '@angular/core';

const KEY = 'sablier.lastReminder';
const supported = typeof Notification !== 'undefined' && 'serviceWorker' in navigator;

/**
 * Daily notification, shown at most once per calendar day.
 * shortcut: fires only when the app is opened (or left open past midnight); a true background
 * daily push needs Periodic Background Sync (installed PWA, Chromium only) or a native wrapper like Capacitor.
 */
@Service()
export class Reminder {
  readonly permission = signal<NotificationPermission | 'unsupported'>(
    supported ? Notification.permission : 'unsupported',
  );

  // Mobile browsers only show notifications through a service worker registration.
  private readonly registration = supported ? navigator.serviceWorker.register('sw.js') : null;

  async enable(body: string, day: string) {
    if (!supported) return;
    this.permission.set(await Notification.requestPermission());
    localStorage.removeItem(KEY);
    await this.notifyOnce(body, day);
  }

  async notifyOnce(body: string, day: string) {
    if (this.permission() !== 'granted' || !this.registration || localStorage.getItem(KEY) === day)
      return;
    localStorage.setItem(KEY, day);
    const reg = await this.registration;
    await reg.showNotification('Death Reminder', { body, tag: 'daily', icon: 'icon-192.png' });
  }
}
