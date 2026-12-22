import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { SystemSettings, SystemSettingsService } from '../../../core/services/system-settings.service';
import { environment } from '@environments/environment';

@Component({
  selector: 'app-system-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="container mx-auto p-4">
      <div class="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">System Settings</h1>
          <p class="text-sm text-gray-500 mt-1">Platform-wide behaviour for notifications, uploads and case handling.</p>
        </div>
        <button type="button" (click)="resetDefaults()" [disabled]="saving"
                class="px-3 py-2 text-sm font-medium text-gray-700 bg-white ring-1 ring-gray-300 rounded hover:bg-gray-50 disabled:opacity-60">
          Reset to defaults
        </button>
      </div>

      <div *ngIf="loading" class="bg-white rounded-lg shadow-md p-6 mb-6 animate-pulse space-y-3">
        <div class="h-4 w-48 bg-gray-200 rounded"></div>
        <div class="h-4 w-72 bg-gray-200 rounded"></div>
        <div class="h-4 w-56 bg-gray-200 rounded"></div>
      </div>

      <form *ngIf="!loading" [formGroup]="form" (ngSubmit)="save()">
        <div class="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 class="text-xl font-semibold mb-4">Notifications</h2>
          <div class="space-y-4">
            <label class="flex items-start gap-3 cursor-pointer">
              <input id="emailNotifications" type="checkbox" formControlName="emailNotificationsEnabled"
                     class="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
              <span class="text-sm">
                <span class="block font-medium text-gray-700">Email notifications</span>
                <span class="text-gray-500">Send status updates and officer comments by email</span>
              </span>
            </label>
            <label class="flex items-start gap-3 cursor-pointer">
              <input id="smsNotifications" type="checkbox" formControlName="smsNotificationsEnabled"
                     class="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
              <span class="text-sm">
                <span class="block font-medium text-gray-700">SMS notifications</span>
                <span class="text-gray-500">Text the complainant when a case changes status</span>
              </span>
            </label>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 class="text-xl font-semibold mb-4">Case handling</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label class="flex items-start gap-3 cursor-pointer md:col-span-2">
              <input type="checkbox" formControlName="autoAssignComplaints"
                     class="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
              <span class="text-sm">
                <span class="block font-medium text-gray-700">Auto-assign new complaints</span>
                <span class="text-gray-500">Route new complaints to the officer with the fewest active cases in the relevant department</span>
              </span>
            </label>
            <div>
              <label for="defaultPriorityLevel" class="block text-sm font-medium text-gray-700 mb-1">Default priority</label>
              <select id="defaultPriorityLevel" formControlName="defaultPriorityLevel"
                      class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div>
              <label for="retentionPeriodDays" class="block text-sm font-medium text-gray-700 mb-1">Retention period (days)</label>
              <input id="retentionPeriodDays" type="number" min="30" max="3650" formControlName="retentionPeriodDays"
                     class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label for="maxFileUploadSize" class="block text-sm font-medium text-gray-700 mb-1">Max evidence upload (MB)</label>
              <input id="maxFileUploadSize" type="number" min="1" max="100" formControlName="maxFileUploadSize"
                     class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label for="allowedFileTypes" class="block text-sm font-medium text-gray-700 mb-1">Allowed file types</label>
              <input id="allowedFileTypes" type="text" formControlName="allowedFileTypes" placeholder="jpg, png, pdf"
                     class="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 class="text-xl font-semibold mb-4">Maintenance</h2>
          <label class="flex items-start gap-3 cursor-pointer">
            <input id="maintenanceMode" type="checkbox" formControlName="maintenanceMode"
                   class="mt-0.5 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
            <span class="text-sm">
              <span class="block font-medium text-gray-700">Maintenance mode</span>
              <span class="text-gray-500">Block citizen access while the system is being updated (administrators stay signed in)</span>
            </span>
          </label>
          <div *ngIf="form.value.maintenanceMode" class="mt-3 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-sm px-3 py-2">
            Citizens will see a maintenance notice after you save.
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 mb-6">
          <span *ngIf="form.dirty" class="text-sm text-gray-500">Unsaved changes</span>
          <button type="submit" [disabled]="saving || !form.dirty"
                  class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
            {{ saving ? 'Saving...' : 'Save settings' }}
          </button>
        </div>
      </form>

      <div class="bg-white rounded-lg shadow-md p-6">
        <h2 class="text-xl font-semibold mb-4">System Information</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p class="text-sm font-medium text-gray-500">System version</p>
            <p class="text-base text-gray-900">{{ settings?.systemVersion || '—' }}</p>
          </div>
          <div>
            <p class="text-sm font-medium text-gray-500">Settings last updated</p>
            <p class="text-base text-gray-900">{{ settings?.updatedAt ? (settings?.updatedAt | date:'medium') : '—' }}</p>
          </div>
          <div>
            <p class="text-sm font-medium text-gray-500">Data store</p>
            <p class="text-base text-gray-900">{{ demoMode ? 'Browser localStorage (demo mode)' : 'PostgreSQL · connected' }}</p>
          </div>
          <div>
            <p class="text-sm font-medium text-gray-500">API</p>
            <p class="text-base text-gray-900">{{ demoMode ? 'In-browser demo API' : 'Operational' }}</p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class SystemSettingsComponent implements OnInit {
  form: FormGroup;
  settings: SystemSettings | null = null;
  loading = true;
  saving = false;
  demoMode = environment.demoMode;

  constructor(private fb: FormBuilder, private settingsService: SystemSettingsService, private toastr: ToastrService) {
    this.form = this.fb.group({
      emailNotificationsEnabled: [true],
      smsNotificationsEnabled: [false],
      autoAssignComplaints: [false],
      defaultPriorityLevel: ['MEDIUM'],
      retentionPeriodDays: [365],
      maxFileUploadSize: [10],
      allowedFileTypes: ['jpg, png, pdf'],
      maintenanceMode: [false]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.settingsService.getSettings().subscribe({
      next: (settings) => {
        this.apply(settings);
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.toastr.error(error.message || 'Failed to load system settings');
      }
    });
  }

  private apply(settings: SystemSettings): void {
    this.settings = settings;
    this.form.reset({
      emailNotificationsEnabled: settings.emailNotificationsEnabled,
      smsNotificationsEnabled: settings.smsNotificationsEnabled,
      autoAssignComplaints: settings.autoAssignComplaints,
      defaultPriorityLevel: settings.defaultPriorityLevel,
      retentionPeriodDays: settings.retentionPeriodDays,
      maxFileUploadSize: settings.maxFileUploadSize,
      allowedFileTypes: (settings.allowedFileTypes || []).join(', '),
      maintenanceMode: settings.maintenanceMode
    });
  }

  save(): void {
    if (this.saving) { return; }
    this.saving = true;
    const v = this.form.value;
    const payload: Partial<SystemSettings> = {
      ...v,
      retentionPeriodDays: Number(v.retentionPeriodDays),
      maxFileUploadSize: Number(v.maxFileUploadSize),
      allowedFileTypes: String(v.allowedFileTypes || '').split(',').map((t: string) => t.trim().toLowerCase()).filter(Boolean)
    };
    this.settingsService.updateSettings(payload).subscribe({
      next: (settings) => {
        this.apply(settings);
        this.saving = false;
        this.toastr.success('System settings saved');
      },
      error: (error) => {
        this.saving = false;
        this.toastr.error(error.message || 'Failed to save settings');
      }
    });
  }

  resetDefaults(): void {
    if (!confirm('Reset all system settings to their defaults?')) { return; }
    this.saving = true;
    this.settingsService.resetToDefaults().subscribe({
      next: (settings) => {
        this.apply(settings);
        this.saving = false;
        this.toastr.success('Settings reset to defaults');
      },
      error: (error) => {
        this.saving = false;
        this.toastr.error(error.message || 'Failed to reset settings');
      }
    });
  }
}
