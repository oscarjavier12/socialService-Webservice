import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const esBrowser = isPlatformBrowser(inject(PLATFORM_ID));

    const token = auth.token;
    const conToken = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next(conToken).pipe(
        catchError((err) => {
            const esPdf = req.url.endsWith('/pdf');
            if (esBrowser && err.status === 401 && !req.url.includes('/auth/login') && !(esPdf && auth.estaLogueado())) {
                auth.logout();
                router.navigate(['/login']);
            }
            return throwError(() => err);
        })
    );
};