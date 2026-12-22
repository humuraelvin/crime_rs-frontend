import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, from, of, throwError } from 'rxjs';
import { delay, mergeMap } from 'rxjs/operators';
import { environment } from '@environments/environment';
import { DemoStoreService } from './demo-store.service';
import {
  DemoComment, DemoComplaint, DemoDepartment, DemoEvidence, DemoOfficer, DemoRole, DemoUser, PRIORITY_SCORE
} from './demo-data';

type Handler = (ctx: RequestContext) => unknown | Promise<unknown>;

interface Route {
  method: string;
  pattern: RegExp;
  handler: Handler;
}

interface RequestContext {
  req: HttpRequest<unknown>;
  params: string[];
  query: URLSearchParams;
  body: any;
  user: DemoUser | null;
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ACTIVE_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'INVESTIGATING', 'PENDING_EVIDENCE'];
const OFFICER_ACTIVE = ['ASSIGNED', 'INVESTIGATING', 'PENDING_EVIDENCE', 'UNDER_REVIEW'];
const CRIME_TYPES = ['THEFT', 'ASSAULT', 'BURGLARY', 'FRAUD', 'VANDALISM', 'HARASSMENT', 'DRUG_RELATED', 'HOMICIDE', 'KIDNAPPING', 'ROBBERY', 'CYBER_CRIME', 'DOMESTIC_VIOLENCE', 'SEXUAL_ASSAULT', 'ARSON', 'OTHER'];
const MAX_INLINE_UPLOAD = 600 * 1024;

function base64url(input: string): string {
  return btoa(unescape(encodeURIComponent(input))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodePayload(token: string): any | null {
  try {
    const part = token.split('.')[1];
    const json = decodeURIComponent(escape(atob(part.replace(/-/g, '+').replace(/_/g, '/'))));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * In-browser implementation of the Crime Reporting System REST API.
 * Serves realistic seeded data from localStorage so the Angular app works
 * without the Spring Boot backend. Enabled by `environment.demoMode`.
 */
@Injectable({ providedIn: 'root' })
export class DemoApiService {
  private routes: Route[] = [];

  constructor(private store: DemoStoreService) {
    this.registerRoutes();
  }

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const latency = 160 + Math.random() * 240;
    return of(null).pipe(
      delay(latency),
      mergeMap(() => from(this.dispatch(req)))
    );
  }

  private async dispatch(req: HttpRequest<unknown>): Promise<HttpResponse<unknown>> {
    const full = req.urlWithParams.substring(environment.apiUrl.length);
    const [rawPath, rawQuery = ''] = full.split('?');
    const path = rawPath.replace(/^\/+|\/+$/g, '');
    const query = new URLSearchParams(rawQuery);

    for (const route of this.routes) {
      if (route.method !== req.method) { continue; }
      const match = route.pattern.exec(path);
      if (!match) { continue; }
      const ctx: RequestContext = {
        req, query,
        params: match.slice(1),
        body: req.body,
        user: this.currentUser(req)
      };
      try {
        const result = await route.handler(ctx);
        if (result instanceof HttpResponse) {
          return result;
        }
        this.store.save();
        return new HttpResponse({ status: result === undefined ? 204 : 200, body: result ?? null, url: req.url });
      } catch (err) {
        if (err instanceof ApiError) {
          throw new HttpErrorResponse({ status: err.status, statusText: err.message, url: req.url, error: { message: err.message, status: err.status } });
        }
        throw new HttpErrorResponse({ status: 500, url: req.url, error: { message: (err as Error)?.message || 'Demo API error' } });
      }
    }
    throw new HttpErrorResponse({ status: 404, url: req.url, error: { message: `Demo API: no handler for ${req.method} /${path}` } });
  }

  // ---------------------------------------------------------------- helpers

  private currentUser(req: HttpRequest<unknown>): DemoUser | null {
    const header = req.headers.get('Authorization') || '';
    const token = header.startsWith('Bearer ') ? header.substring(7) : localStorage.getItem('access_token');
    if (token) {
      const payload = decodePayload(token);
      if (payload?.uid) {
        const user = this.store.data.users.find(u => u.id === payload.uid);
        if (user) { return user; }
      }
    }
    try {
      const cached = JSON.parse(localStorage.getItem('currentUser') || 'null');
      if (cached?.id) {
        return this.store.data.users.find(u => u.id === cached.id) || null;
      }
    } catch { /* ignore */ }
    return null;
  }

  private requireUser(ctx: RequestContext): DemoUser {
    if (!ctx.user) { throw new ApiError(401, 'Authentication required'); }
    return ctx.user;
  }

  private requireRole(ctx: RequestContext, ...roles: DemoRole[]): DemoUser {
    const user = this.requireUser(ctx);
    if (!roles.includes(user.role)) { throw new ApiError(403, 'You do not have permission to perform this action'); }
    return user;
  }

  private makeToken(user: DemoUser, kind: 'access' | 'refresh'): string {
    const now = Math.floor(Date.now() / 1000);
    const exp = now + (kind === 'access' ? 60 * 60 * 24 * 7 : 60 * 60 * 24 * 30);
    const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = base64url(JSON.stringify({ sub: user.email, uid: user.id, role: user.role, roles: [user.role], iat: now, exp, kind }));
    return `${header}.${payload}.demo-signature`;
  }

  private authResponse(user: DemoUser) {
    return {
      accessToken: this.makeToken(user, 'access'),
      refreshToken: this.makeToken(user, 'refresh'),
      userId: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      mfaEnabled: user.mfaEnabled,
      mfaRequired: false
    };
  }

  private userDto(u: DemoUser) {
    const { ...dto } = u;
    return { ...dto, roles: [u.role], phone: u.phoneNumber };
  }

  private officerDto(o: DemoOfficer) {
    const db = this.store.data;
    const u = db.users.find(x => x.id === o.userId);
    const d = db.departments.find(x => x.id === o.departmentId);
    const activeCasesCount = db.complaints.filter(c => c.assignedOfficerId === o.id && OFFICER_ACTIVE.includes(c.status)).length;
    return {
      id: o.id,
      userId: o.userId,
      firstName: u?.firstName || 'Unknown',
      lastName: u?.lastName || '',
      email: u?.email || '',
      phoneNumber: u?.phoneNumber || '',
      badgeNumber: o.badgeNumber,
      departmentId: o.departmentId,
      department: d?.name || '',
      departmentName: d?.name || '',
      rank: o.rank,
      specialization: o.specialization,
      contactInfo: o.contactInfo,
      jurisdiction: o.jurisdiction,
      activeCasesCount,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt
    };
  }

  private officerName(officerId: number | null): string | null {
    if (!officerId) { return null; }
    const o = this.store.data.officers.find(x => x.id === officerId);
    const u = o && this.store.data.users.find(x => x.id === o.userId);
    return u ? `${u.firstName} ${u.lastName}` : null;
  }

  private departmentDto(d: DemoDepartment) {
    const officerCount = this.store.data.officers.filter(o => o.departmentId === d.id).length;
    return { ...d, officerCount };
  }

  private complaintDto(c: DemoComplaint) {
    const reporter = this.store.data.users.find(u => u.id === c.userId);
    return {
      id: c.id,
      userId: c.userId,
      userName: reporter ? `${reporter.firstName} ${reporter.lastName}` : 'Unknown',
      crimeType: c.crimeType,
      category: c.crimeType,
      description: c.description,
      location: c.location,
      status: c.status,
      priority: c.priority,
      priorityScore: c.priorityScore,
      assignedOfficerId: c.assignedOfficerId,
      assignedOfficerName: this.officerName(c.assignedOfficerId),
      dateFiled: c.createdAt,
      dateLastUpdated: c.updatedAt,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      evidences: c.evidences.map(e => ({ ...e })),
      comments: c.comments.map(x => ({ ...x }))
    };
  }

  private findComplaint(id: string | number): DemoComplaint {
    const c = this.store.data.complaints.find(x => x.id === Number(id));
    if (!c) { throw new ApiError(404, `Complaint #${id} not found`); }
    return c;
  }

  private touch(c: DemoComplaint): void {
    c.updatedAt = new Date().toISOString();
  }

  private addComment(c: DemoComplaint, author: DemoUser, content: string): DemoComment {
    const prefix = author.role === 'POLICE_OFFICER' ? 'Officer ' : '';
    const comment: DemoComment = {
      id: this.store.nextId('comments'),
      content,
      authorId: author.id,
      authorName: `${prefix}${author.firstName} ${author.lastName}`,
      createdAt: new Date().toISOString()
    };
    c.comments.push(comment);
    this.touch(c);
    return comment;
  }

  private async fileToEvidence(file: File, uploadedById: number): Promise<DemoEvidence> {
    let fileUrl = '/assets/demo/evidence-doc.svg';
    if (file.type.startsWith('image/') && file.size <= MAX_INLINE_UPLOAD) {
      fileUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => resolve('/assets/demo/evidence-doc.svg');
        reader.readAsDataURL(file);
      });
    } else if (file.type.startsWith('image/')) {
      fileUrl = '/assets/demo/evidence-1.svg';
    }
    return {
      id: this.store.nextId('evidences'),
      fileName: file.name,
      fileUrl,
      fileType: file.type || 'application/octet-stream',
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
      uploadedById
    };
  }

  private createComplaint(user: DemoUser, data: { crimeType: string; description: string; location: string; priority?: string }): DemoComplaint {
    if (!data.crimeType || !data.description || !data.location) {
      throw new ApiError(400, 'Crime type, location and description are required');
    }
    const priority = (String(data.priority || 'MEDIUM').toUpperCase() as DemoComplaint['priority']);
    const now = new Date().toISOString();
    const c: DemoComplaint = {
      id: this.store.nextId('complaints'),
      userId: user.id,
      crimeType: data.crimeType,
      description: data.description,
      location: data.location,
      status: 'SUBMITTED',
      priority: PRIORITY_SCORE[priority] ? priority : 'MEDIUM',
      priorityScore: PRIORITY_SCORE[priority] || PRIORITY_SCORE['MEDIUM'],
      assignedOfficerId: null,
      createdAt: now,
      updatedAt: now,
      comments: [],
      evidences: []
    };
    this.store.data.complaints.unshift(c);
    return c;
  }

  private findUser(id: string | number): DemoUser {
    const u = this.store.data.users.find(x => x.id === Number(id));
    if (!u) { throw new ApiError(404, `User #${id} not found`); }
    return u;
  }

  private createUser(data: any, defaultRole: DemoRole = 'CITIZEN'): DemoUser {
    const email = String(data.email || '').trim().toLowerCase();
    if (!email) { throw new ApiError(400, 'Email is required'); }
    if (this.store.data.users.some(u => u.email.toLowerCase() === email)) {
      throw new ApiError(400, 'Email is already in use');
    }
    const now = new Date().toISOString();
    const role = (['CITIZEN', 'POLICE_OFFICER', 'ADMIN'].includes(data.role) ? data.role : defaultRole) as DemoRole;
    const u: DemoUser = {
      id: this.store.nextId('users'),
      firstName: data.firstName || email.split('@')[0],
      lastName: data.lastName || '',
      username: data.username || email.split('@')[0],
      email,
      phoneNumber: data.phoneNumber || data.phone || '',
      address: data.address || '',
      role,
      status: data.status || 'ACTIVE',
      enabled: data.enabled !== false,
      emailNotifications: data.emailNotifications ?? true,
      smsNotifications: data.smsNotifications ?? false,
      mfaEnabled: !!data.enableMfa,
      createdAt: now,
      updatedAt: now
    };
    this.store.data.users.push(u);
    return u;
  }

  private page<T>(items: T[], query: URLSearchParams) {
    const page = Number(query.get('page') || 0);
    const size = Number(query.get('size') || 10);
    const content = items.slice(page * size, page * size + size);
    const totalPages = Math.max(1, Math.ceil(items.length / size));
    return {
      content, totalElements: items.length, totalPages, size, number: page,
      first: page === 0, last: page >= totalPages - 1, empty: content.length === 0
    };
  }

  private async buildPdf(reportType: string, params: any, user: DemoUser): Promise<HttpResponse<Blob>> {
    const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const autoTable = (autoTableModule as any).default || autoTableModule;
    const db = this.store.data;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const title = reportType === 'system-overview' ? 'System Overview Report' : 'Complaints Report';
    doc.setFontSize(18);
    doc.text(`Crime Reporting System - ${title}`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated ${new Date().toLocaleString()} by ${user.firstName} ${user.lastName} (demo data)`, 14, 25);

    const start = params?.startDate ? new Date(params.startDate) : null;
    const end = params?.endDate ? new Date(params.endDate) : null;
    const inRange = (c: DemoComplaint) => {
      const d = new Date(c.createdAt);
      return (!start || d >= start) && (!end || d <= end);
    };

    if (reportType === 'system-overview') {
      const complaints = db.complaints.filter(inRange);
      const byStatus = this.countBy(complaints, c => c.status);
      autoTable(doc, {
        startY: 32,
        head: [['Metric', 'Value']],
        body: [
          ['Total users', String(db.users.length)],
          ['Police officers', String(db.officers.length)],
          ['Departments', String(db.departments.length)],
          ['Complaints in range', String(complaints.length)],
          ...Object.entries(byStatus).map(([k, v]) => [`Complaints: ${k}`, String(v)])
        ],
        headStyles: { fillColor: [15, 42, 77] }
      });
    } else {
      let complaints = db.complaints.filter(inRange);
      if (params?.status) { complaints = complaints.filter(c => c.status === params.status); }
      if (params?.crimeType) { complaints = complaints.filter(c => c.crimeType === params.crimeType); }
      if (complaints.length === 0) {
        throw new ApiError(204, 'No data for the selected filters');
      }
      autoTable(doc, {
        startY: 32,
        head: [['ID', 'Reporter', 'Type', 'Status', 'Priority', 'Location', 'Assigned to', 'Filed']],
        body: complaints.map(c => {
          const dto = this.complaintDto(c);
          return [`#${c.id}`, dto.userName, c.crimeType, c.status, c.priority, c.location, dto.assignedOfficerName || 'Unassigned', new Date(c.createdAt).toLocaleDateString()];
        }),
        headStyles: { fillColor: [15, 42, 77] },
        styles: { fontSize: 8, overflow: 'linebreak' }
      });
    }
    const blob = doc.output('blob');
    const filename = `${title.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
    return new HttpResponse<Blob>({
      status: 200,
      body: blob,
      headers: new HttpHeaders({ 'Content-Disposition': `attachment; filename="${filename}"`, 'Content-Type': 'application/pdf' })
    });
  }

  private countBy<T>(items: T[], key: (item: T) => string): Record<string, number> {
    return items.reduce((acc, item) => {
      const k = key(item);
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  private on(method: string, pattern: string, handler: Handler): void {
    const re = new RegExp('^' + pattern.replace(/:[a-zA-Z]+/g, '([^/]+)') + '$');
    this.routes.push({ method, pattern: re, handler });
  }

  // ----------------------------------------------------------------- routes

  private registerRoutes(): void {
    const db = () => this.store.data;

    // ---- auth -------------------------------------------------------------
    this.on('POST', 'auth/login', ({ body }) => {
      const email = String(body?.email || '').trim().toLowerCase();
      if (!email || !body?.password) { throw new ApiError(401, 'Email and password are required'); }
      let user = db().users.find(u => u.email.toLowerCase() === email);
      if (!user) {
        // Demo mode: any credentials work. Unknown emails become a fresh citizen account.
        user = this.createUser({ email, firstName: this.prettyName(email), lastName: '' }, 'CITIZEN');
      }
      if (!user.enabled || user.status !== 'ACTIVE') { throw new ApiError(403, 'This account has been disabled by an administrator'); }
      return this.authResponse(user);
    });
    this.on('POST', 'auth/register', ({ body }) => this.authResponse(this.createUser(body, 'CITIZEN')));
    this.on('POST', 'auth/logout', () => ({ message: 'Logged out' }));
    this.on('POST', 'auth/refresh-token', ({ body }) => {
      const payload = body?.refreshToken ? decodePayload(body.refreshToken) : null;
      const user = payload?.uid ? db().users.find(u => u.id === payload.uid) : null;
      if (!user) { throw new ApiError(401, 'Invalid refresh token'); }
      return this.authResponse(user);
    });
    this.on('POST', 'auth/verify-2fa', ({ body }) => {
      const user = db().users.find(u => u.email.toLowerCase() === String(body?.email || '').toLowerCase());
      if (!user) { throw new ApiError(401, 'Unknown account'); }
      return this.authResponse(user);
    });
    this.on('GET', 'auth/mfa/generate', ({ query }) => ({
      message: 'Scan the QR code with an authenticator app (demo: any 6-digit code is accepted).',
      qrCodeUrl: '',
      secretKey: 'DEMO' + base64url(query.get('email') || 'demo').substring(0, 12).toUpperCase()
    }));
    this.on('POST', 'auth/mfa/enable', ({ body }) => {
      const user = db().users.find(u => u.email.toLowerCase() === String(body?.email || '').toLowerCase());
      if (user) { user.mfaEnabled = true; }
      return { message: 'MFA enabled' };
    });
    this.on('POST', 'auth/mfa/disable', ({ body }) => {
      const user = db().users.find(u => u.email.toLowerCase() === String(body?.email || '').toLowerCase());
      if (user) { user.mfaEnabled = false; }
      return { message: 'MFA disabled' };
    });
    this.on('GET', 'auth/users/profile', (ctx) => this.userDto(this.requireUser(ctx)));
    this.on('PUT', 'auth/users/profile', (ctx) => {
      const user = this.requireUser(ctx);
      const b = ctx.body || {};
      user.firstName = b.firstName ?? user.firstName;
      user.lastName = b.lastName ?? user.lastName;
      user.phoneNumber = b.phoneNumber ?? b.phone ?? user.phoneNumber;
      user.address = b.address ?? user.address;
      if (typeof b.emailNotifications === 'boolean') { user.emailNotifications = b.emailNotifications; }
      if (typeof b.smsNotifications === 'boolean') { user.smsNotifications = b.smsNotifications; }
      user.updatedAt = new Date().toISOString();
      return this.userDto(user);
    });
    this.on('POST', 'auth/change-password', (ctx) => {
      this.requireUser(ctx);
      if (!ctx.body?.newPassword || String(ctx.body.newPassword).length < 8) { throw new ApiError(400, 'New password must be at least 8 characters'); }
      return { message: 'Password updated' };
    });

    // ---- password reset ---------------------------------------------------
    this.on('POST', 'password/forgot', () => ({ message: 'If the email exists, a reset code has been sent. Demo code: 123456' }));
    this.on('POST', 'password/verify-code', ({ body }) => {
      if (!/^\d{6}$/.test(String(body?.resetCode || ''))) { throw new ApiError(400, 'Enter the 6-digit code (demo: 123456)'); }
      return { message: 'Code verified' };
    });
    this.on('POST', 'password/reset', () => ({ message: 'Password reset successfully' }));

    // ---- languages --------------------------------------------------------
    this.on('GET', 'languages', () => ({ en: 'English', fr: 'French', rw: 'Kinyarwanda' }));

    // ---- complaints -------------------------------------------------------
    this.on('GET', 'complaints', (ctx) => {
      const user = this.requireUser(ctx);
      let list = user.role === 'CITIZEN' ? db().complaints.filter(c => c.userId === user.id) : [...db().complaints];
      const status = ctx.query.get('status');
      const type = ctx.query.get('type');
      const priority = ctx.query.get('priority');
      if (status) { list = list.filter(c => c.status === status); }
      if (type) { list = list.filter(c => c.crimeType === type); }
      if (priority) { list = list.filter(c => c.priority === priority.toUpperCase()); }
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(c => this.complaintDto(c));
    });
    this.on('GET', 'complaints/my-complaints', (ctx) => {
      const user = this.requireUser(ctx);
      return db().complaints.filter(c => c.userId === user.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(c => this.complaintDto(c));
    });
    this.on('GET', 'complaints/statistics', (ctx) => {
      this.requireUser(ctx);
      const all = db().complaints;
      return {
        byStatus: Object.entries(this.countBy(all, c => c.status)).map(([status, count]) => ({ status, count })),
        byCrimeType: Object.entries(this.countBy(all, c => c.crimeType)).map(([crimeType, count]) => ({ crimeType, count }))
      };
    });
    this.on('GET', 'complaints/types', () => CRIME_TYPES);
    this.on('POST', 'complaints', (ctx) => {
      const user = this.requireUser(ctx);
      return this.complaintDto(this.createComplaint(user, ctx.body || {}));
    });
    this.on('POST', 'complaints/with-evidence', async (ctx) => {
      const user = this.requireUser(ctx);
      const form = ctx.body as FormData;
      const get = (k: string) => (form instanceof FormData ? String(form.get(k) ?? '') : ctx.body?.[k]);
      const c = this.createComplaint(user, { crimeType: get('type') || get('crimeType'), description: get('description'), location: get('location'), priority: get('priority') });
      if (form instanceof FormData) {
        for (const f of form.getAll('files')) {
          if (f instanceof File) { c.evidences.push(await this.fileToEvidence(f, user.id)); }
        }
      }
      return this.complaintDto(c);
    });
    this.on('POST', 'complaints/upload-evidence', async (ctx) => {
      const user = this.requireUser(ctx);
      const form = ctx.body as FormData;
      const c = this.findComplaint(String(form.get('complaintId')));
      const added: DemoEvidence[] = [];
      for (const f of form.getAll('files')) {
        if (f instanceof File) {
          const ev = await this.fileToEvidence(f, user.id);
          c.evidences.push(ev);
          added.push(ev);
        }
      }
      this.touch(c);
      return { message: `${added.length} file(s) uploaded`, evidences: added };
    });
    this.on('GET', 'complaints/:id', (ctx) => {
      const user = this.requireUser(ctx);
      const c = this.findComplaint(ctx.params[0]);
      if (user.role === 'CITIZEN' && c.userId !== user.id) { throw new ApiError(403, 'You can only view your own complaints'); }
      return this.complaintDto(c);
    });
    this.on('POST', 'complaints/:id/update', (ctx) => {
      const user = this.requireUser(ctx);
      const c = this.findComplaint(ctx.params[0]);
      if (user.role === 'CITIZEN' && c.userId !== user.id) { throw new ApiError(403, 'You can only edit your own complaints'); }
      const b = ctx.body || {};
      if (b.description) { c.description = b.description; }
      if (b.location) { c.location = b.location; }
      if (b.crimeType) { c.crimeType = b.crimeType; }
      if (b.status && user.role !== 'CITIZEN') { c.status = b.status; }
      if (b.assignedOfficerId && user.role !== 'CITIZEN') { c.assignedOfficerId = Number(b.assignedOfficerId); }
      if (b.notes) { this.addComment(c, user, b.notes); }
      this.touch(c);
      return this.complaintDto(c);
    });
    this.on('PUT', 'complaints/:id/status', (ctx) => {
      const user = this.requireRole(ctx, 'ADMIN', 'POLICE_OFFICER');
      const c = this.findComplaint(ctx.params[0]);
      const status = ctx.query.get('status') || ctx.body?.status;
      if (!status) { throw new ApiError(400, 'status is required'); }
      c.status = status;
      this.addComment(c, user, `Status changed to ${this.humanStatus(status)}.`);
      return this.complaintDto(c);
    });
    this.on('PATCH', 'complaints/:id/assign', (ctx) => {
      const user = this.requireRole(ctx, 'ADMIN');
      const c = this.findComplaint(ctx.params[0]);
      c.assignedOfficerId = Number(ctx.body?.officerId) || null;
      c.status = 'ASSIGNED';
      this.addComment(c, user, `Assigned to ${this.officerName(c.assignedOfficerId) || 'an officer'}.`);
      return this.complaintDto(c);
    });
    this.on('POST', 'complaints/:id/comments', (ctx) => {
      const user = this.requireUser(ctx);
      const c = this.findComplaint(ctx.params[0]);
      const content = String(ctx.body?.content || '').trim();
      if (!content) { throw new ApiError(400, 'Comment cannot be empty'); }
      return this.addComment(c, user, content);
    });
    this.on('POST', 'complaints/:id/evidences', async (ctx) => {
      const user = this.requireUser(ctx);
      const c = this.findComplaint(ctx.params[0]);
      const form = ctx.body as FormData;
      const file = form instanceof FormData ? form.get('file') : null;
      if (!(file instanceof File)) { throw new ApiError(400, 'file is required'); }
      const ev = await this.fileToEvidence(file, user.id);
      c.evidences.push(ev);
      this.touch(c);
      return { ...ev, complaintId: c.id, uploadDate: ev.uploadedAt };
    });
    this.on('DELETE', 'complaints/:id', (ctx) => {
      const user = this.requireUser(ctx);
      const c = this.findComplaint(ctx.params[0]);
      if (user.role === 'CITIZEN' && (c.userId !== user.id || c.status !== 'SUBMITTED')) { throw new ApiError(403, 'Only your own submitted complaints can be deleted'); }
      db().complaints = db().complaints.filter(x => x.id !== c.id);
      return undefined;
    });
    this.on('POST', 'complaints/:id/assign/:officerId', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const c = this.findComplaint(ctx.params[0]);
      c.assignedOfficerId = Number(ctx.params[1]);
      c.status = 'ASSIGNED';
      this.touch(c);
      return this.complaintDto(c);
    });
    this.on('POST', 'complaints/:id/unassign', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const c = this.findComplaint(ctx.params[0]);
      c.assignedOfficerId = null;
      c.status = 'UNDER_REVIEW';
      this.touch(c);
      return this.complaintDto(c);
    });

    // ---- police -----------------------------------------------------------
    const officerFor = (user: DemoUser): DemoOfficer => {
      const o = db().officers.find(x => x.userId === user.id);
      if (!o) { throw new ApiError(403, 'No officer profile is linked to this account'); }
      return o;
    };
    this.on('GET', 'police/stats', (ctx) => {
      const user = this.requireRole(ctx, 'POLICE_OFFICER');
      const officer = officerFor(user);
      const mine = db().complaints.filter(c => c.assignedOfficerId === officer.id);
      const dept = db().departments.find(d => d.id === officer.departmentId);
      const closed = mine.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED');
      return {
        assignedComplaints: mine.length,
        pendingComplaints: mine.filter(c => OFFICER_ACTIVE.includes(c.status)).length,
        resolvedComplaints: mine.filter(c => c.status === 'RESOLVED').length,
        totalCases: mine.length,
        activeCases: mine.filter(c => OFFICER_ACTIVE.includes(c.status)).length,
        closedCases: closed.length,
        badgeNumber: officer.badgeNumber,
        departmentName: dept?.name || '',
        rank: officer.rank,
        recentComplaints: [...mine].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5).map(c => this.complaintDto(c))
      };
    });
    this.on('GET', 'police/complaints/assigned', (ctx) => {
      const user = this.requireRole(ctx, 'POLICE_OFFICER');
      const officer = officerFor(user);
      return db().complaints.filter(c => c.assignedOfficerId === officer.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(c => this.complaintDto(c));
    });
    this.on('PUT', 'police/complaints/:id/status', (ctx) => {
      const user = this.requireRole(ctx, 'POLICE_OFFICER', 'ADMIN');
      const c = this.findComplaint(ctx.params[0]);
      const status = ctx.body?.status;
      if (!status) { throw new ApiError(400, 'status is required'); }
      c.status = status;
      const notes = String(ctx.body?.notes || '').trim();
      this.addComment(c, user, notes ? `Status changed to ${this.humanStatus(status)}. ${notes}` : `Status changed to ${this.humanStatus(status)}.`);
      return this.complaintDto(c);
    });

    // ---- admin ------------------------------------------------------------
    this.on('GET', 'admin/stats', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const d = db();
      const byMonth: Record<string, number> = {};
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
        byMonth[MONTHS[m.getMonth()]] = 0;
      }
      d.complaints.forEach(c => {
        const dt = new Date(c.createdAt);
        const name = MONTHS[dt.getMonth()];
        if (name in byMonth) { byMonth[name]++; }
      });
      const byDepartment: Record<string, number> = {};
      d.departments.forEach(dep => { byDepartment[dep.name] = 0; });
      d.complaints.forEach(c => {
        const o = d.officers.find(x => x.id === c.assignedOfficerId);
        const dep = o && d.departments.find(x => x.id === o.departmentId);
        if (dep) { byDepartment[dep.name]++; }
      });
      return {
        totalUsers: d.users.length,
        citizenCount: d.users.filter(u => u.role === 'CITIZEN').length,
        policeOfficerCount: d.users.filter(u => u.role === 'POLICE_OFFICER').length,
        adminCount: d.users.filter(u => u.role === 'ADMIN').length,
        totalComplaints: d.complaints.length,
        activeComplaints: d.complaints.filter(c => ACTIVE_STATUSES.includes(c.status)).length,
        resolvedComplaints: d.complaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length,
        totalDepartments: d.departments.length,
        activeCases: d.complaints.filter(c => c.assignedOfficerId && OFFICER_ACTIVE.includes(c.status)).length,
        complaintsByStatus: this.countBy(d.complaints, c => c.status),
        complaintsByDepartment: byDepartment,
        complaintsByMonth: byMonth
      };
    });
    this.on('GET', 'admin/complaints/all', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      return [...db().complaints].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(c => this.complaintDto(c));
    });
    this.on('POST', 'admin/complaints/:id/assign', (ctx) => {
      const user = this.requireRole(ctx, 'ADMIN');
      const c = this.findComplaint(ctx.params[0]);
      const officerId = Number(ctx.body?.officerId);
      if (!db().officers.some(o => o.id === officerId)) { throw new ApiError(400, 'Please select a valid officer'); }
      c.assignedOfficerId = officerId;
      c.status = ctx.body?.status || 'ASSIGNED';
      const notes = String(ctx.body?.notes || '').trim();
      this.addComment(c, user, `Assigned to ${this.officerName(officerId)} (${this.humanStatus(c.status)}).${notes ? ' ' + notes : ''}`);
      return this.complaintDto(c);
    });

    this.on('GET', 'admin/officers', (ctx) => { this.requireRole(ctx, 'ADMIN'); return db().officers.map(o => this.officerDto(o)); });
    this.on('GET', 'officers', (ctx) => { this.requireRole(ctx, 'ADMIN'); return db().officers.map(o => this.officerDto(o)); });
    this.on('GET', 'admin/officers/:id', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const o = db().officers.find(x => x.id === Number(ctx.params[0]));
      if (!o) { throw new ApiError(404, 'Officer not found'); }
      return this.officerDto(o);
    });
    this.on('POST', 'admin/officers', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const b = ctx.body || {};
      const departmentId = Number(b.departmentId);
      if (!db().departments.some(d => d.id === departmentId)) { throw new ApiError(400, 'Department not found'); }
      if (db().officers.some(o => o.badgeNumber.toLowerCase() === String(b.badgeNumber || '').toLowerCase())) { throw new ApiError(400, 'Badge number is already in use'); }
      const user = this.createUser({ ...b, role: 'POLICE_OFFICER' }, 'POLICE_OFFICER');
      const now = new Date().toISOString();
      const o: DemoOfficer = {
        id: this.store.nextId('officers'), userId: user.id, badgeNumber: b.badgeNumber, departmentId,
        rank: b.rank || 'Constable', specialization: b.specialization || '', contactInfo: b.contactInfo || b.phoneNumber || '',
        jurisdiction: b.jurisdiction || '', createdAt: now, updatedAt: now
      };
      db().officers.push(o);
      return this.officerDto(o);
    });
    this.on('PUT', 'admin/officers/:id', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const o = db().officers.find(x => x.id === Number(ctx.params[0]));
      if (!o) { throw new ApiError(404, 'Officer not found'); }
      const b = ctx.body || {};
      const user = db().users.find(u => u.id === o.userId);
      if (user) {
        user.firstName = b.firstName ?? user.firstName;
        user.lastName = b.lastName ?? user.lastName;
        user.email = b.email ?? user.email;
        user.phoneNumber = b.phoneNumber ?? user.phoneNumber;
        user.updatedAt = new Date().toISOString();
      }
      if (b.departmentId) { o.departmentId = Number(b.departmentId); }
      o.badgeNumber = b.badgeNumber ?? o.badgeNumber;
      o.rank = b.rank ?? o.rank;
      o.specialization = b.specialization ?? o.specialization;
      o.contactInfo = b.contactInfo ?? o.contactInfo;
      o.jurisdiction = b.jurisdiction ?? o.jurisdiction;
      o.updatedAt = new Date().toISOString();
      return this.officerDto(o);
    });
    this.on('DELETE', 'admin/officers/:id', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const o = db().officers.find(x => x.id === Number(ctx.params[0]));
      if (!o) { throw new ApiError(404, 'Officer not found'); }
      if (this.officerDto(o).activeCasesCount > 0) { throw new ApiError(400, 'Officer has active cases and cannot be deleted'); }
      db().officers = db().officers.filter(x => x.id !== o.id);
      db().users = db().users.filter(u => u.id !== o.userId);
      return undefined;
    });

    this.on('GET', 'admin/departments', (ctx) => { this.requireRole(ctx, 'ADMIN'); return db().departments.map(d => this.departmentDto(d)); });
    this.on('GET', 'admin/departments/paged', (ctx) => { this.requireRole(ctx, 'ADMIN'); return this.page(db().departments.map(d => this.departmentDto(d)), ctx.query); });
    this.on('GET', 'admin/departments/:id', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const d = db().departments.find(x => x.id === Number(ctx.params[0]));
      if (!d) { throw new ApiError(404, 'Department not found'); }
      return this.departmentDto(d);
    });
    this.on('POST', 'admin/departments', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const b = ctx.body || {};
      if (!b.name) { throw new ApiError(400, 'Department name is required'); }
      const now = new Date().toISOString();
      const d: DemoDepartment = { id: this.store.nextId('departments'), name: b.name, description: b.description || '', location: b.location || '', contactInfo: b.contactInfo || '', createdAt: now, updatedAt: now };
      db().departments.push(d);
      return this.departmentDto(d);
    });
    this.on('PUT', 'admin/departments/:id', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const d = db().departments.find(x => x.id === Number(ctx.params[0]));
      if (!d) { throw new ApiError(404, 'Department not found'); }
      Object.assign(d, { name: ctx.body?.name ?? d.name, description: ctx.body?.description ?? d.description, location: ctx.body?.location ?? d.location, contactInfo: ctx.body?.contactInfo ?? d.contactInfo, updatedAt: new Date().toISOString() });
      return this.departmentDto(d);
    });
    this.on('DELETE', 'admin/departments/:id', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const id = Number(ctx.params[0]);
      if (db().officers.some(o => o.departmentId === id)) { throw new ApiError(400, 'Department still has officers assigned'); }
      db().departments = db().departments.filter(x => x.id !== id);
      return undefined;
    });

    this.on('GET', 'admin/users', (ctx) => { this.requireRole(ctx, 'ADMIN'); return this.page(db().users.map(u => this.userDto(u)), ctx.query); });

    // ---- users & roles ----------------------------------------------------
    this.on('GET', 'users', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const search = (ctx.query.get('search') || '').toLowerCase();
      const list = db().users.filter(u => !search || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(search));
      return this.page(list.map(u => this.userDto(u)), ctx.query);
    });
    this.on('GET', 'users/officers', (ctx) => { this.requireRole(ctx, 'ADMIN'); return db().users.filter(u => u.role === 'POLICE_OFFICER').map(u => this.userDto(u)); });
    this.on('GET', 'users/officers/:id/statistics', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const o = db().officers.find(x => x.id === Number(ctx.params[0]));
      return o ? this.officerDto(o) : {};
    });
    this.on('GET', 'users/officers/:id/complaints', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      return db().complaints.filter(c => c.assignedOfficerId === Number(ctx.params[0])).map(c => this.complaintDto(c));
    });
    this.on('GET', 'users/:id', (ctx) => { this.requireRole(ctx, 'ADMIN'); return this.userDto(this.findUser(ctx.params[0])); });
    this.on('POST', 'users', (ctx) => { this.requireRole(ctx, 'ADMIN'); return this.userDto(this.createUser(ctx.body || {}, 'CITIZEN')); });
    this.on('PUT', 'users/:id', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const u = this.findUser(ctx.params[0]);
      const b = ctx.body || {};
      Object.assign(u, {
        firstName: b.firstName ?? u.firstName, lastName: b.lastName ?? u.lastName, email: b.email ?? u.email,
        phoneNumber: b.phoneNumber ?? u.phoneNumber, role: b.role ?? u.role, status: b.status ?? u.status,
        enabled: b.status ? b.status === 'ACTIVE' : u.enabled, updatedAt: new Date().toISOString()
      });
      return this.userDto(u);
    });
    this.on('DELETE', 'users/:id', (ctx) => {
      const admin = this.requireRole(ctx, 'ADMIN');
      const u = this.findUser(ctx.params[0]);
      if (u.id === admin.id) { throw new ApiError(400, 'You cannot delete your own account'); }
      db().users = db().users.filter(x => x.id !== u.id);
      db().officers = db().officers.filter(o => o.userId !== u.id);
      return undefined;
    });
    this.on('PATCH', 'users/:id/enable', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const u = this.findUser(ctx.params[0]);
      u.enabled = !!ctx.body?.enabled;
      u.status = u.enabled ? 'ACTIVE' : 'INACTIVE';
      return this.userDto(u);
    });
    this.on('POST', 'users/:id/roles', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      const u = this.findUser(ctx.params[0]);
      const role = (ctx.body?.roles || [])[0];
      if (role) { u.role = role; }
      return this.userDto(u);
    });
    this.on('GET', 'roles', () => [
      { id: 1, name: 'ADMIN', description: 'System administrator', permissions: ['*'] },
      { id: 2, name: 'POLICE_OFFICER', description: 'Investigating officer', permissions: ['complaints:read', 'complaints:update'] },
      { id: 3, name: 'CITIZEN', description: 'Registered citizen', permissions: ['complaints:create', 'complaints:read:own'] }
    ]);

    // ---- system settings --------------------------------------------------
    this.on('GET', 'system-settings', (ctx) => { this.requireRole(ctx, 'ADMIN'); return db().settings; });
    this.on('PUT', 'system-settings', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      Object.assign(db().settings, ctx.body || {}, { updatedAt: new Date().toISOString() });
      return db().settings;
    });
    this.on('POST', 'system-settings/reset', (ctx) => {
      this.requireRole(ctx, 'ADMIN');
      Object.assign(db().settings, {
        emailNotificationsEnabled: true, smsNotificationsEnabled: true, maintenanceMode: false, maxFileUploadSize: 10,
        allowedFileTypes: ['jpg', 'jpeg', 'png', 'pdf', 'mp4'], autoAssignComplaints: false, defaultPriorityLevel: 'MEDIUM',
        retentionPeriodDays: 365, updatedAt: new Date().toISOString()
      });
      return db().settings;
    });

    // ---- reports ----------------------------------------------------------
    this.on('GET', 'reports/test-access', (ctx) => { this.requireRole(ctx, 'ADMIN'); return { status: 'ok', mode: 'demo' }; });
    this.on('POST', 'reports/:type', (ctx) => this.buildPdf(ctx.params[0], ctx.body, this.requireRole(ctx, 'ADMIN')));

    // ---- location (not used by the UI yet, kept for completeness) ---------
    this.on('POST', 'api/v1/location/geocode', ({ body }) => ({ latitude: -1.9441, longitude: 30.0619, formattedAddress: body?.address || 'Kigali, Rwanda' }));
    this.on('POST', 'api/v1/location/reverse-geocode', () => ({ latitude: -1.9441, longitude: 30.0619, formattedAddress: 'Kigali, Rwanda' }));
    this.on('GET', 'api/v1/hotspots', () => []);
    this.on('POST', 'api/v1/hotspots/analyze', () => []);
  }

  private humanStatus(status: string): string {
    return status.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
  }

  private prettyName(email: string): string {
    const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    return local ? local.charAt(0).toUpperCase() + local.slice(1) : 'Demo';
  }
}
