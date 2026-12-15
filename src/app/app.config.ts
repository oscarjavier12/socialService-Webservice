import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './servicios/auth.interceptor';

class AppErrorHandler extends ErrorHandler {
  override handleError(error: unknown): void {
    const msg = error instanceof Error ? error.message : String(error ?? '');
    if (msg.includes('ResizeObserver loop')) return;
    super.handleError(error);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: AppErrorHandler },
    provideRouter(routes), provideClientHydration(),
    provideHttpClient(withInterceptors([authInterceptor])),
  ]
};
