import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { ComplaintService, ComplaintResponse, ComplaintStatistics } from '../../core/services/complaint.service';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/user.model';
import { TranslateModule } from '@ngx-translate/core';

interface StatCard { labelKey: string; value: number; icon: string; tone: string; }

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  template: `
    <div class="page">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p class="text-sm font-medium text-navy-600">{{ greeting }}, {{ firstName }}</p>
          <h1 class="page-title">{{ 'dashboard.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'dashboard.welcomeMessage' | translate }}</p>
        </div>
        <div class="flex gap-2">
          <a routerLink="/complaints" class="btn-secondary">
            <span class="material-icons text-[18px]" aria-hidden="true">list_alt</span>
            {{ 'dashboard.viewComplaints' | translate }}
          </a>
          <a routerLink="/complaints/create" class="btn-accent">
            <span class="material-icons text-[18px]" aria-hidden="true">add_circle</span>
            {{ 'dashboard.reportNewCrime' | translate }}
          </a>
        </div>
      </div>

      <!-- Error -->
      <div *ngIf="error" class="mt-6 rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 flex items-center justify-between">
        <span>{{ error }}</span>
        <button (click)="logout()" class="underline text-sm">{{ 'actions.logout' | translate }}</button>
      </div>

      <!-- Loading skeleton -->
      <div *ngIf="isLoading" class="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true" aria-live="polite">
        <div *ngFor="let i of [1,2,3,4]" class="card p-5">
          <div class="skeleton h-3 w-24"></div>
          <div class="skeleton h-8 w-16 mt-4"></div>
        </div>
      </div>

      <ng-container *ngIf="!isLoading && !error">
        <!-- Stat cards -->
        <div class="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div *ngFor="let card of cards" class="card p-5 flex items-start justify-between">
            <div>
              <p class="text-sm text-slate-500">{{ card.labelKey | translate }}</p>
              <p class="mt-2 text-3xl font-bold text-slate-900">{{ card.value }}</p>
            </div>
            <span class="inline-flex h-10 w-10 items-center justify-center rounded-lg" [ngClass]="card.tone">
              <span class="material-icons text-[20px]" aria-hidden="true">{{ card.icon }}</span>
            </span>
          </div>
        </div>

        <div class="mt-8 grid lg:grid-cols-3 gap-6">
          <!-- Recent complaints -->
          <section class="card lg:col-span-2 overflow-hidden">
            <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 class="font-semibold text-slate-900">Recent complaints</h2>
              <a routerLink="/complaints" class="text-sm font-medium text-navy-700 hover:underline">View all</a>
            </div>

            <div *ngIf="recent.length === 0" class="empty-state">
              <span class="inline-flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-4">
                <span class="material-icons" aria-hidden="true">inbox</span>
              </span>
              <p class="font-medium text-slate-700">{{ 'messages.noComplaints' | translate }}</p>
              <p class="text-sm mt-1">Your reports will appear here with their live status.</p>
              <a routerLink="/complaints/create" class="btn-primary mt-5">{{ 'dashboard.reportNewCrime' | translate }}</a>
            </div>

            <ul *ngIf="recent.length > 0" class="divide-y divide-slate-100">
              <li *ngFor="let c of recent">
                <a [routerLink]="['/complaints', c.id]" class="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors">
                  <span class="hidden sm:inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
                    <span class="material-icons text-[20px]" aria-hidden="true">{{ crimeIcon(c.crimeType) }}</span>
                  </span>
                  <span class="flex-1 min-w-0">
                    <span class="flex items-center gap-2">
                      <span class="font-medium text-slate-900">#{{ c.id }}</span>
                      <span class="text-xs text-slate-500">{{ formatType(c.crimeType) }}</span>
                    </span>
                    <span class="block text-sm text-slate-600 truncate">{{ c.description }}</span>
                    <span class="block text-xs text-slate-400 mt-0.5">{{ c.location }} · {{ c.dateFiled | date:'MMM d, y' }}</span>
                  </span>
                  <span class="status-pill" [ngClass]="statusClass(c.status)">{{ formatStatus(c.status) }}</span>
                </a>
              </li>
            </ul>
          </section>

          <!-- Breakdown -->
          <section class="card p-5">
            <h2 class="font-semibold text-slate-900">By category</h2>
            <p class="text-sm text-slate-500 mt-1">{{ 'dashboard.stats.topCategory' | translate }}: <span class="font-medium text-slate-800">{{ getTopCategory() }}</span></p>
            <ul class="mt-4 space-y-3" *ngIf="categories.length > 0; else noCategories">
              <li *ngFor="let cat of categories">
                <div class="flex items-center justify-between text-sm">
                  <span class="text-slate-700">{{ formatType(cat.name) }}</span>
                  <span class="font-medium text-slate-900">{{ cat.count }}</span>
                </div>
                <div class="mt-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div class="h-full rounded-full bg-navy-700" [style.width.%]="cat.pct"></div>
                </div>
              </li>
            </ul>
            <ng-template #noCategories>
              <p class="mt-4 text-sm text-slate-400">No data yet.</p>
            </ng-template>

            <div class="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-3 text-sm">
              <div>
                <p class="text-slate-500">{{ 'dashboard.stats.highPriority' | translate }}</p>
                <p class="text-xl font-bold text-orange-600">{{ stats.highPriorityComplaints }}</p>
              </div>
              <div>
                <p class="text-slate-500">{{ 'dashboard.stats.evidenceUploads' | translate }}</p>
                <p class="text-xl font-bold text-navy-800">{{ stats.totalEvidenceUploads }}</p>
              </div>
            </div>
          </section>
        </div>
      </ng-container>
    </div>
  `,
  styles: [`:host { display: block; }`]
})
export class DashboardComponent implements OnInit {
  stats: ComplaintStatistics = this.emptyStats();
  cards: StatCard[] = [];
  recent: ComplaintResponse[] = [];
  categories: { name: string; count: number; pct: number }[] = [];
  isLoading = true;
  error: string | null = null;
  firstName = '';
  greeting = 'Welcome back';

  constructor(
    private complaintService: ComplaintService,
    private authService: AuthService,
    private toastr: ToastrService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.toastr.clear();
    const hour = new Date().getHours();
    this.greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    const user = this.authService.currentUserValue;
    if (!user) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.firstName = user.firstName || 'there';

    if (user.role === UserRole.ADMIN) {
      this.router.navigate(['/admin/dashboard']);
      return;
    }
    if (user.role === UserRole.POLICE_OFFICER) {
      this.router.navigate(['/police/dashboard']);
      return;
    }
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;
    this.complaintService.getMyComplaints().subscribe({
      next: (complaints: ComplaintResponse[]) => {
        const sorted = [...complaints].sort((a, b) => new Date(b.dateLastUpdated).getTime() - new Date(a.dateLastUpdated).getTime());
        this.recent = sorted.slice(0, 6);
        this.stats = this.computeStats(complaints);
        this.buildCards();
        this.buildCategories();
        this.isLoading = false;
      },
      error: () => {
        this.toastr.error('Failed to load statistics');
        this.stats = this.emptyStats();
        this.buildCards();
        this.isLoading = false;
      }
    });
  }

  private computeStats(complaints: ComplaintResponse[]): ComplaintStatistics {
    const inProgress = ['UNDER_REVIEW', 'ASSIGNED', 'INVESTIGATING', 'PENDING_EVIDENCE'];
    return {
      totalComplaints: complaints.length,
      pendingComplaints: complaints.filter(c => c.status === 'SUBMITTED').length,
      underInvestigationComplaints: complaints.filter(c => inProgress.includes(c.status)).length,
      resolvedComplaints: complaints.filter(c => c.status === 'RESOLVED').length,
      rejectedComplaints: complaints.filter(c => c.status === 'REJECTED').length,
      closedComplaints: complaints.filter(c => c.status === 'CLOSED').length,
      complaintsByCategory: complaints.reduce((acc: { [k: string]: number }, c) => {
        const key = c.crimeType || 'OTHER';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {}),
      highPriorityComplaints: complaints.filter(c => (c.priorityScore || 0) >= 7).length,
      totalEvidenceUploads: complaints.reduce((sum, c) => sum + (c.evidences?.length || 0), 0)
    };
  }

  private buildCards(): void {
    this.cards = [
      { labelKey: 'dashboard.stats.totalComplaints', value: this.stats.totalComplaints, icon: 'description', tone: 'bg-navy-50 text-navy-800' },
      { labelKey: 'dashboard.stats.pending', value: this.stats.pendingComplaints, icon: 'schedule', tone: 'bg-amber-50 text-amber-700' },
      { labelKey: 'dashboard.stats.underInvestigation', value: this.stats.underInvestigationComplaints, icon: 'search', tone: 'bg-blue-50 text-blue-700' },
      { labelKey: 'dashboard.stats.resolved', value: this.stats.resolvedComplaints + this.stats.closedComplaints, icon: 'task_alt', tone: 'bg-emerald-50 text-emerald-700' }
    ];
  }

  private buildCategories(): void {
    const entries = Object.entries(this.stats.complaintsByCategory);
    const max = Math.max(1, ...entries.map(([, v]) => v));
    this.categories = entries
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count, pct: Math.round((count / max) * 100) }));
  }

  private emptyStats(): ComplaintStatistics {
    return {
      totalComplaints: 0, pendingComplaints: 0, underInvestigationComplaints: 0, resolvedComplaints: 0,
      rejectedComplaints: 0, closedComplaints: 0, complaintsByCategory: {}, highPriorityComplaints: 0, totalEvidenceUploads: 0
    };
  }

  getTopCategory(): string {
    const categories = this.stats.complaintsByCategory;
    if (!categories || Object.keys(categories).length === 0) { return 'N/A'; }
    const top = Object.entries(categories).reduce((a, b) => (b[1] > a[1] ? b : a));
    return `${this.formatType(top[0])} (${top[1]})`;
  }

  formatType(type: string): string {
    if (!type) { return 'N/A'; }
    return type.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
  }

  formatStatus(status: string): string {
    return this.formatType(status || 'UNKNOWN');
  }

  statusClass(status: string): string {
    switch (status) {
      case 'SUBMITTED': return 'bg-amber-100 text-amber-800';
      case 'UNDER_REVIEW': return 'bg-blue-100 text-blue-800';
      case 'ASSIGNED': return 'bg-purple-100 text-purple-800';
      case 'INVESTIGATING': return 'bg-indigo-100 text-indigo-800';
      case 'PENDING_EVIDENCE': return 'bg-orange-100 text-orange-800';
      case 'RESOLVED': return 'bg-emerald-100 text-emerald-800';
      case 'CLOSED': return 'bg-slate-200 text-slate-700';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      default: return 'bg-slate-100 text-slate-700';
    }
  }

  crimeIcon(type: string): string {
    const map: { [k: string]: string } = {
      THEFT: 'shopping_bag', BURGLARY: 'home', ROBBERY: 'warning', ASSAULT: 'personal_injury', FRAUD: 'credit_card_off',
      CYBER_CRIME: 'computer', VANDALISM: 'format_paint', HARASSMENT: 'record_voice_over', DRUG_RELATED: 'medication',
      DOMESTIC_VIOLENCE: 'family_restroom', KIDNAPPING: 'child_care', ARSON: 'local_fire_department', HOMICIDE: 'gavel', SEXUAL_ASSAULT: 'report'
    };
    return map[type] || 'report_problem';
  }

  logout(): void {
    this.authService.logout();
  }
}
