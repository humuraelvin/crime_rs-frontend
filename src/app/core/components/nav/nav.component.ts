import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID, HostListener, ElementRef } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Subscription, filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { UserRole } from '../../models/user.model';
import { TranslateModule } from '@ngx-translate/core';
import { LanguageSelectorComponent } from '../../../shared/components/language-selector/language-selector.component';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  exact?: boolean;
  roles?: UserRole[];
}

@Component({
  selector: 'app-nav',
  templateUrl: './nav.component.html',
  styleUrls: ['./nav.component.css'],
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslateModule, LanguageSelectorComponent]
})
export class NavComponent implements OnInit, OnDestroy {
  user: any;
  isMobileMenuOpen = false;
  isUserMenuOpen = false;
  isBrowser: boolean;
  private subs = new Subscription();

  navItems: NavItem[] = [
    { label: 'nav.dashboard', route: '/dashboard', icon: 'dashboard', exact: true, roles: [UserRole.CITIZEN] },
    { label: 'nav.complaints', route: '/complaints', icon: 'description', exact: true, roles: [UserRole.CITIZEN] },
    { label: 'nav.report', route: '/complaints/create', icon: 'add_circle', roles: [UserRole.CITIZEN] },

    { label: 'nav.dashboard', route: '/police/dashboard', icon: 'dashboard', roles: [UserRole.POLICE_OFFICER] },
    { label: 'nav.assigned', route: '/police/assign', icon: 'assignment', roles: [UserRole.POLICE_OFFICER] },
    { label: 'nav.myCases', route: '/police/my-cases', icon: 'folder_open', roles: [UserRole.POLICE_OFFICER] },

    { label: 'nav.dashboard', route: '/admin/dashboard', icon: 'dashboard', roles: [UserRole.ADMIN] },
    { label: 'nav.complaints', route: '/admin/complaints', icon: 'report', roles: [UserRole.ADMIN] },
    { label: 'nav.officers', route: '/admin/officers', icon: 'badge', roles: [UserRole.ADMIN] },
    { label: 'nav.departments', route: '/admin/departments', icon: 'business', roles: [UserRole.ADMIN] },
    { label: 'nav.users', route: '/admin/users', icon: 'people', roles: [UserRole.ADMIN] },
    { label: 'nav.reports', route: '/admin/reports', icon: 'assessment', roles: [UserRole.ADMIN] }
  ];

  constructor(
    private authService: AuthService,
    private router: Router,
    private host: ElementRef<HTMLElement>,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    this.subs.add(this.authService.currentUser.subscribe(user => (this.user = user)));
    this.subs.add(
      this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.closeMenus())
    );
  }

  get visibleItems(): NavItem[] {
    return this.navItems.filter(item => this.canShowNavItem(item));
  }

  get roleLabel(): string {
    switch (this.user?.role) {
      case UserRole.ADMIN: return 'Administrator';
      case UserRole.POLICE_OFFICER: return 'Police officer';
      case UserRole.CITIZEN: return 'Citizen';
      default: return '';
    }
  }

  get initials(): string {
    if (!this.user) { return ''; }
    const f = (this.user.firstName || '').charAt(0);
    const l = (this.user.lastName || '').charAt(0);
    return (f + l || (this.user.email || '?').charAt(0)).toUpperCase();
  }

  isAuthenticated(): boolean {
    return this.authService.isLoggedIn;
  }

  hasRole(role: UserRole): boolean {
    return this.authService.hasRole(role);
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    if (this.isMobileMenuOpen) { this.isUserMenuOpen = false; }
  }

  toggleUserMenu(event?: Event): void {
    event?.stopPropagation();
    this.isUserMenuOpen = !this.isUserMenuOpen;
    if (this.isUserMenuOpen) { this.isMobileMenuOpen = false; }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.isUserMenuOpen && !this.host.nativeElement.contains(event.target as Node)) {
      this.isUserMenuOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenus();
  }

  closeMenus(): void {
    this.isMobileMenuOpen = false;
    this.isUserMenuOpen = false;
  }

  logout(): void {
    this.closeMenus();
    this.authService.logout();
  }

  canShowNavItem(item: NavItem): boolean {
    if (!item.roles || item.roles.length === 0) { return true; }
    return item.roles.some(role => this.hasRole(role));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }
}
