import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const token = auth.token;
    const conToken = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next(conToken).pipe(
        catchError((err) => {
            if (err.status === 401 && !req.url.endsWith('/login')) {
                auth.logout();
                router.navigate(['/login']);
            }
            return throwError(() => err);
        })
    );
};