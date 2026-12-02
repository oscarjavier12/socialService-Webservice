import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth';

export const authGuard: CanActivateFn = (_route, state) => {
    // En el servidor no hay sesión que revisar: lo decide el navegador
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.estaLogueado()
        ? true
        : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};