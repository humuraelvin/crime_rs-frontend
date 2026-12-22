import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '@environments/environment';
import { DemoApiService } from './demo-api.service';

/**
 * When `environment.demoMode` is on, every call to the backend API is answered
 * in the browser by DemoApiService. Switch the flag off to talk to the real
 * Spring Boot backend again; nothing else in the app changes.
 */
export const demoInterceptor: HttpInterceptorFn = (request, next) => {
  if (!environment.demoMode || !request.url.startsWith(environment.apiUrl)) {
    return next(request);
  }
  return inject(DemoApiService).handle(request);
};
