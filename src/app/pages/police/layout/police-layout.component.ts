import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthMessageHandlerComponent } from '../../../shared/components/auth-message-handler/auth-message-handler.component';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-police-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, AuthMessageHandlerComponent],
  template: `
    <app-auth-message-handler></app-auth-message-handler>
    <div class="flex min-h-full bg-gray-100">
      <!-- Sidebar -->
      <div class="sidebar bg-navy-900 w-64 shrink-0 shadow-md hidden md:block">
        <div class="sticky top-16">
          <div class="p-4 border-b border-navy-800">
            <p class="text-[11px] uppercase tracking-[0.18em] text-navy-300">Officer portal</p>
            <h2 class="text-lg font-semibold text-white truncate">{{ officerName }}</h2>
          </div>
          <nav class="mt-2">
            <a routerLink="/police/dashboard" routerLinkActive="bg-navy-800 text-white" class="flex items-center px-4 py-3 text-navy-100 hover:bg-navy-800 hover:text-white">
              <span class="material-icons mr-3">dashboard</span>
              Dashboard
            </a>
            <a routerLink="/police/assign" routerLinkActive="bg-navy-800 text-white" class="flex items-center px-4 py-3 text-navy-100 hover:bg-navy-800 hover:text-white">
              <span class="material-icons mr-3">assignment</span>
              Assigned Complaints
            </a>
            <a routerLink="/police/my-cases" routerLinkActive="bg-navy-800 text-white" class="flex items-center px-4 py-3 text-navy-100 hover:bg-navy-800 hover:text-white">
              <span class="material-icons mr-3">folder_open</span>
              My Cases
            </a>
          </nav>
        </div>
      </div>

      <!-- Mobile sidebar -->
      <div class="md:hidden fixed inset-0 z-50 bg-gray-900 bg-opacity-50 transition-opacity duration-300"
           [class.hidden]="!isMobileSidebarOpen"
           (click)="toggleMobileSidebar()">
        <div class="bg-navy-900 w-64 min-h-screen shadow-md" (click)="$event.stopPropagation()">
          <div class="p-4 border-b border-navy-800 flex justify-between items-center">
            <h2 class="text-xl font-semibold text-white">Officer portal</h2>
            <button (click)="toggleMobileSidebar()" class="text-navy-100 hover:text-white">
              <span class="material-icons">close</span>
            </button>
          </div>
          <nav class="mt-2">
            <a routerLink="/police/dashboard" routerLinkActive="bg-navy-800 text-white" class="flex items-center px-4 py-3 text-navy-100 hover:bg-navy-800 hover:text-white">
              <span class="material-icons mr-3">dashboard</span>
              Dashboard
            </a>
            <a routerLink="/police/my-cases" routerLinkActive="bg-navy-800 text-white" class="flex items-center px-4 py-3 text-navy-100 hover:bg-navy-800 hover:text-white">
              <span class="material-icons mr-3">folder</span>
              My Cases
            </a>
            <a routerLink="/police/assign" routerLinkActive="bg-navy-800 text-white" class="flex items-center px-4 py-3 text-navy-100 hover:bg-navy-800 hover:text-white">
              <span class="material-icons mr-3">assignment</span>
              Assigned Complaints
            </a>
          </nav>
        </div>
      </div>

      <!-- Main content -->
      <div class="flex-1 flex flex-col overflow-hidden">
        <!-- Topbar (mobile only; the global nav covers desktop) -->
        <header class="bg-white shadow-sm md:hidden">
          <div class="flex items-center justify-between p-4">
            <div class="flex items-center space-x-3">
              <button class="text-gray-500 hover:text-gray-700" (click)="toggleMobileSidebar()" aria-label="Open section menu">
                <span class="material-icons">menu</span>
              </button>
              <h1 class="text-lg font-semibold text-gray-800">Officer portal</h1>
            </div>
          </div>
        </header>

        <!-- Page content -->
        <main class="flex-1 bg-gray-100 p-4 sm:p-6">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .sidebar {
      transition: transform 0.3s ease-in-out;
    }
  `]
})
export class PoliceLayoutComponent implements OnInit {
  isMobileSidebarOpen = false;
  isUserMenuOpen = false;
  officerName = 'Officer';

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    const user = this.authService.currentUserValue;
    if (user) {
      this.officerName = `${user.firstName || 'Officer'} ${user.lastName || ''}`.trim();
    }
  }

  toggleMobileSidebar() {
    this.isMobileSidebarOpen = !this.isMobileSidebarOpen;
  }

  toggleUserMenu() {
    this.isUserMenuOpen = !this.isUserMenuOpen;
  }
}
