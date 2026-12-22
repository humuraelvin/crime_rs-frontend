import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/user.model';
import { environment } from '@environments/environment';
import { DEMO_ACCOUNTS } from '../../core/demo/demo-data';
import { DemoStoreService } from '../../core/demo/demo-store.service';

interface Feature { icon: string; titleKey: string; descKey: string; }
interface Faq { qKey: string; aKey: string; }

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  template: `
    <div class="bg-white text-slate-800">
      <!-- Hero -->
      <section class="relative overflow-hidden bg-navy-900 text-white">
        <div class="absolute inset-0 hero-grid" aria-hidden="true"></div>
        <div class="absolute -top-32 -right-32 w-[34rem] h-[34rem] rounded-full bg-amber-400/10 blur-3xl" aria-hidden="true"></div>
        <div class="absolute -bottom-40 -left-20 w-[28rem] h-[28rem] rounded-full bg-blue-500/10 blur-3xl" aria-hidden="true"></div>

        <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28 grid lg:grid-cols-12 gap-12 items-center">
          <div class="lg:col-span-7 min-w-0">
            <span class="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-navy-100">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
              {{ 'home.hero.tagline' | translate }}
            </span>
            <h1 class="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
              Report crime.<br>
              <span class="text-amber-400">Track every case</span> to resolution.
            </h1>
            <p class="mt-6 text-lg text-navy-100 max-w-xl leading-relaxed">
              {{ 'home.hero.subtitle' | translate }} A single, secure place for citizens to file complaints,
              for officers to investigate, and for administrators to keep the whole system accountable.
            </p>
            <div class="mt-8 flex flex-col sm:flex-row gap-3">
              <ng-container *ngIf="!isLoggedIn; else loggedInCta">
                <a routerLink="/auth/register" class="btn-accent px-6 py-3 text-base">
                  <span class="material-icons text-[20px]" aria-hidden="true">campaign</span>
                  Report an incident
                </a>
                <a routerLink="/auth/login" class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-base font-semibold text-white ring-1 ring-white/25 hover:bg-white/10 transition-colors">
                  Sign in to track a case
                </a>
              </ng-container>
              <ng-template #loggedInCta>
                <a [routerLink]="dashboardLink" class="btn-accent px-6 py-3 text-base">
                  <span class="material-icons text-[20px]" aria-hidden="true">dashboard</span>
                  Go to your dashboard
                </a>
              </ng-template>
            </div>

            <dl class="mt-12 grid grid-cols-3 gap-4 sm:gap-6 max-w-lg">
              <div *ngFor="let s of stats">
                <dt class="text-[11px] sm:text-xs uppercase tracking-wider text-navy-200 leading-tight">{{ s.label }}</dt>
                <dd class="mt-1 text-2xl sm:text-3xl font-bold text-white">{{ s.value }}</dd>
              </div>
            </dl>
          </div>

          <!-- Demo access card -->
          <div class="lg:col-span-5 min-w-0">
            <div class="rounded-2xl bg-white text-slate-800 shadow-2xl ring-1 ring-black/5 overflow-hidden">
              <div class="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 class="text-lg font-semibold">Try the demo</h2>
                  <p class="text-sm text-slate-500">One click, no sign-up. Pick a role to explore.</p>
                </div>
                <span class="material-icons text-amber-500" aria-hidden="true">bolt</span>
              </div>
              <ul class="divide-y divide-slate-100">
                <li *ngFor="let acc of demoAccounts">
                  <button type="button" (click)="loginAs(acc.role)"
                          class="w-full flex items-center gap-4 px-6 py-4 text-left hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50 transition-colors">
                    <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                          [ngClass]="roleTone(acc.role)">
                      <span class="material-icons" aria-hidden="true">{{ roleIcon(acc.role) }}</span>
                    </span>
                    <span class="flex-1 min-w-0">
                      <span class="block font-semibold text-slate-900">{{ acc.label }}</span>
                      <span class="block text-sm text-slate-500 truncate">{{ acc.blurb }}</span>
                    </span>
                    <span class="material-icons text-slate-300" aria-hidden="true">arrow_forward</span>
                  </button>
                </li>
              </ul>
              <div class="px-6 py-3 bg-slate-50 text-xs text-slate-500">
                Demo data lives in your browser only. Sign in with
                <code class="font-mono text-slate-700">citizen&#64;demo.gov</code> /
                <code class="font-mono text-slate-700">demo1234</code> or any email.
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Trust strip -->
      <section class="border-b border-slate-200 bg-slate-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm text-slate-600">
          <span class="inline-flex items-center gap-2"><span class="material-icons text-emerald-600 text-[20px]" aria-hidden="true">lock</span> End-to-end case audit trail</span>
          <span class="inline-flex items-center gap-2"><span class="material-icons text-emerald-600 text-[20px]" aria-hidden="true">translate</span> English · Français · Kinyarwanda</span>
          <span class="inline-flex items-center gap-2"><span class="material-icons text-emerald-600 text-[20px]" aria-hidden="true">verified_user</span> Role-based access for citizens, officers, admins</span>
        </div>
      </section>

      <!-- Features -->
      <section class="py-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold uppercase tracking-wider text-amber-600">Platform</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold">{{ 'home.features.title' | translate }}</h2>
            <p class="mt-3 text-slate-500">Everything a community needs to move an incident from first report to a closed, documented case.</p>
          </div>
          <div class="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <article *ngFor="let f of features" class="card p-6 hover:shadow-md transition-shadow">
              <span class="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                <span class="material-icons" aria-hidden="true">{{ f.icon }}</span>
              </span>
              <h3 class="mt-4 text-lg font-semibold">{{ f.titleKey | translate }}</h3>
              <p class="mt-2 text-sm text-slate-500 leading-relaxed">{{ f.descKey | translate }}</p>
            </article>
          </div>
        </div>
      </section>

      <!-- How it works -->
      <section class="py-20 bg-navy-950 text-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-2xl mx-auto">
            <p class="text-sm font-semibold uppercase tracking-wider text-amber-400">Process</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-bold text-white">{{ 'home.howItWorks.title' | translate }}</h2>
          </div>
          <ol class="mt-14 grid md:grid-cols-3 gap-8">
            <li *ngFor="let step of steps; let i = index" class="relative rounded-2xl bg-white/5 ring-1 ring-white/10 p-8">
              <span class="absolute -top-5 left-8 flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-navy-950 font-bold">{{ i + 1 }}</span>
              <h3 class="mt-3 text-xl font-semibold text-white">{{ step.titleKey | translate }}</h3>
              <p class="mt-3 text-navy-100 leading-relaxed">{{ step.descKey | translate }}</p>
            </li>
          </ol>
        </div>
      </section>

      <!-- FAQ -->
      <section class="py-20 bg-slate-50">
        <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 class="text-3xl font-bold text-center">{{ 'home.faq.title' | translate }}</h2>
          <div class="mt-10 space-y-3">
            <div *ngFor="let faq of faqs; let i = index" class="card overflow-hidden">
              <button type="button" (click)="toggleFaq(i)"
                      class="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-medium text-slate-900 hover:bg-slate-50"
                      [attr.aria-expanded]="faqOpen[i]">
                <span>{{ faq.qKey | translate }}</span>
                <span class="material-icons text-slate-400 transition-transform" [class.rotate-180]="faqOpen[i]" aria-hidden="true">expand_more</span>
              </button>
              <div *ngIf="faqOpen[i]" class="px-5 pb-5 text-slate-600 leading-relaxed">{{ faq.aKey | translate }}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Support -->
      <section class="py-16 text-center">
        <div class="max-w-2xl mx-auto px-4">
          <h2 class="text-2xl font-bold">{{ 'home.support.title' | translate }}</h2>
          <p class="mt-3 text-slate-500">
            {{ 'home.support.description' | translate }}
            <a href="mailto:support@crimereporting.demo" class="text-navy-800 font-semibold underline underline-offset-2">{{ 'home.support.email' | translate }}</a>
          </p>
          <p class="mt-6 inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 ring-1 ring-red-100">
            <span class="material-icons text-[18px]" aria-hidden="true">emergency</span>
            In an emergency, always call your local emergency number first.
          </p>
        </div>
      </section>

      <footer class="bg-navy-950 text-navy-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
          <div class="flex items-center gap-3">
            <span class="material-icons text-amber-400" aria-hidden="true">shield</span>
            <span>{{ 'home.footer.copyright' | translate: { year: currentYear } }}</span>
          </div>
          <div class="flex items-center gap-6">
            <a routerLink="/auth/login" class="hover:text-white">Sign in</a>
            <a routerLink="/auth/register" class="hover:text-white">Create account</a>
            <a href="https://github.com/humuraelvin/crime_rs-frontend" target="_blank" rel="noopener" class="hover:text-white inline-flex items-center gap-1">
              Source <span class="material-icons text-[16px]" aria-hidden="true">open_in_new</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .hero-grid {
      background-image:
        linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px);
      background-size: 48px 48px;
      mask-image: radial-gradient(ellipse at 30% 20%, black 20%, transparent 70%);
    }
  `]
})
export class HomeComponent implements OnInit {
  currentYear = new Date().getFullYear();
  faqOpen: boolean[] = [true, false, false];
  demoAccounts = DEMO_ACCOUNTS;
  isLoggedIn = false;
  dashboardLink = '/dashboard';
  stats = [
    { label: 'Reports filed', value: '—' },
    { label: 'Cases resolved', value: '—' },
    { label: 'Officers on duty', value: '—' }
  ];

  features: Feature[] = [
    { icon: 'lock', titleKey: 'home.features.secureReporting.title', descKey: 'home.features.secureReporting.description' },
    { icon: 'timeline', titleKey: 'home.features.tracking.title', descKey: 'home.features.tracking.description' },
    { icon: 'folder_shared', titleKey: 'home.features.caseManagement.title', descKey: 'home.features.caseManagement.description' },
    { icon: 'attach_file', titleKey: 'home.features.evidenceHandling.title', descKey: 'home.features.evidenceHandling.description' },
    { icon: 'local_police', titleKey: 'home.features.officerDashboard.title', descKey: 'home.features.officerDashboard.description' },
    { icon: 'privacy_tip', titleKey: 'home.features.safetyPrivacy.title', descKey: 'home.features.safetyPrivacy.description' }
  ];

  steps = [
    { titleKey: 'home.howItWorks.submit.title', descKey: 'home.howItWorks.submit.description' },
    { titleKey: 'home.howItWorks.track.title', descKey: 'home.howItWorks.track.description' },
    { titleKey: 'home.howItWorks.notify.title', descKey: 'home.howItWorks.notify.description' }
  ];

  faqs: Faq[] = [
    { qKey: 'home.faq.q1.question', aKey: 'home.faq.q1.answer' },
    { qKey: 'home.faq.q2.question', aKey: 'home.faq.q2.answer' },
    { qKey: 'home.faq.q3.question', aKey: 'home.faq.q3.answer' }
  ];

  constructor(private authService: AuthService, private router: Router, private store: DemoStoreService) {}

  ngOnInit(): void {
    const user = this.authService.currentUserValue;
    this.isLoggedIn = !!user && this.authService.isAuthenticated();
    if (user?.role === UserRole.ADMIN) { this.dashboardLink = '/admin/dashboard'; }
    else if (user?.role === UserRole.POLICE_OFFICER) { this.dashboardLink = '/police/dashboard'; }

    if (environment.demoMode) {
      const db = this.store.data;
      this.stats = [
        { label: 'Reports filed', value: String(db.complaints.length) },
        { label: 'Cases resolved', value: String(db.complaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length) },
        { label: 'Officers on duty', value: String(db.officers.length) }
      ];
    }
  }

  toggleFaq(index: number): void {
    this.faqOpen[index] = !this.faqOpen[index];
  }

  loginAs(role: string): void {
    this.router.navigate(['/auth/login'], { queryParams: { demo: role.toLowerCase() } });
  }

  roleIcon(role: string): string {
    return role === 'ADMIN' ? 'admin_panel_settings' : role === 'POLICE_OFFICER' ? 'local_police' : 'person';
  }

  roleTone(role: string): string {
    return role === 'ADMIN' ? 'bg-purple-50 text-purple-700' : role === 'POLICE_OFFICER' ? 'bg-navy-50 text-navy-800' : 'bg-emerald-50 text-emerald-700';
  }
}
