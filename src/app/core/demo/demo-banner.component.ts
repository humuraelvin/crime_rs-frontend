import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '@environments/environment';
import { DemoStoreService } from './demo-store.service';

const DISMISS_KEY = 'crs_demo_banner_dismissed';

/** Small dismissible notice shown while the app runs without a backend. */
@Component({
  selector: 'app-demo-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="visible" role="status"
         class="bg-amber-50 border-b border-amber-200 text-amber-900">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center gap-3 text-sm">
        <span class="material-icons text-amber-500 text-[20px]" aria-hidden="true">science</span>
        <p class="flex-1 min-w-0">
          <strong class="font-semibold">Demo mode.</strong>
          Data is stored in your browser only. Any email and password signs you in;
          use <code class="px-1 rounded bg-amber-100 font-mono text-[12px]">citizen&#64;demo.gov</code>,
          <code class="px-1 rounded bg-amber-100 font-mono text-[12px]">officer&#64;demo.gov</code> or
          <code class="px-1 rounded bg-amber-100 font-mono text-[12px]">admin&#64;demo.gov</code> to explore each role.
        </p>
        <button type="button" (click)="reset()" class="hidden sm:inline-flex text-xs font-semibold underline underline-offset-2 hover:text-amber-700">
          Reset demo data
        </button>
        <button type="button" (click)="dismiss()" aria-label="Dismiss demo notice"
                class="p-1 rounded hover:bg-amber-100 text-amber-700">
          <span class="material-icons text-[18px]" aria-hidden="true">close</span>
        </button>
      </div>
    </div>
  `
})
export class DemoBannerComponent {
  visible = environment.demoMode && sessionStorage.getItem(DISMISS_KEY) !== '1';

  constructor(private store: DemoStoreService) {}

  dismiss(): void {
    this.visible = false;
    sessionStorage.setItem(DISMISS_KEY, '1');
  }

  reset(): void {
    if (!confirm('Reset all demo data to the original seed? You will be signed out.')) { return; }
    this.store.reset();
    ['currentUser', 'access_token', 'refresh_token'].forEach(k => localStorage.removeItem(k));
    window.location.href = '/';
  }
}
