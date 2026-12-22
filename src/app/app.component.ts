import { Component, OnInit, PLATFORM_ID, Inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavComponent } from './core/components/nav/nav.component';
import { TranslationService } from './core/services/translation.service';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from './core/services/auth.service';
import { AuthTokenService } from './core/services/auth-token.service';
import { isPlatformBrowser } from '@angular/common';
import { TitleService } from './core/services/title.service';
import { DemoBannerComponent } from './core/demo/demo-banner.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavComponent, DemoBannerComponent],
  template: `
    <div class="app-container">
      <app-nav></app-nav>
      <app-demo-banner></app-demo-banner>
      <main class="main-content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .app-container {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }
    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      background-color: #f8fafc;
    }
    .main-content > * { flex: 1; }
    .main-content > router-outlet { flex: 0 0 0; }
  `]
})
export class AppComponent implements OnInit {
  private isBrowser: boolean;

  constructor(
    private toastr: ToastrService,
    private translationService: TranslationService,
    private authService: AuthService,
    private authTokenService: AuthTokenService,
    private titleService: TitleService,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit() {
    if (this.isBrowser) {
      this.toastr.clear();
    }

    const currentLang = this.translationService.getCurrentLanguage();
    this.translationService.loadTranslations(currentLang).subscribe();

    if (this.isBrowser && this.authTokenService.isAuthenticated()) {
      this.authService.refreshUserProfile();
    }

    this.titleService.init();
  }
}
