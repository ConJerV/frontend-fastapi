// src/app/services/auth.interceptor.ts
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

const SKIP_AUTH_PATHS = ['/login', '/openapi.json', '/docs', '/login-microsoft'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  const url = req.url.toLowerCase();
  const skip = SKIP_AUTH_PATHS.some(p => url.includes(p));
  let authReq = req;

  if (!skip) {
    const token =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token') ||
      '';
    if (token) {
      authReq = req.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      });
    }
  }

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 || err.status === 403) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        if (!router.url.startsWith('/login')) router.navigate(['/login']);
      }
      return throwError(() => err);
    })
  );
};
