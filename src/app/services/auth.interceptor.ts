// src/app/auth.interceptor.ts
import { HttpInterceptorFn, HttpHandlerFn, HttpRequest, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { catchError, switchMap, filter, take, finalize } from 'rxjs/operators';
import { throwError, BehaviorSubject } from 'rxjs';
import { TokenService } from './token.service';

let isRefreshing = false;
// Subject to hold the new access token and notify waiting requests
const refreshTokenSubject: BehaviorSubject<string | null> = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const tokenService = inject(TokenService);
  const authToken = tokenService.getAccessToken();

  // Ignore the refresh and login endpoints from the token attachment/401 handling logic
  const isAuthRequest = req.url.includes('/auth/login') || req.url.includes('/auth/refresh');

  // **Requirement 2: Add Auth Token to all non-auth requests**
  const authReq = isAuthRequest ? req : addToken(req, authToken);

  // 2. Pass to the next handler and handle errors
  return next(authReq).pipe(
    catchError((error) => {
      // **Requirement 3: Handle expired access token (401)**
      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthRequest) {
        return handle401Error(authReq, next, tokenService, authService);
      }
      return throwError(() => error); // For other errors, just throw
    })
  );
};

// Helper function to clone and add the token
function addToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  // Requirement 2: Ensure Bearer token is set
  return token ? req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  }) : req;
}

// Helper function to handle the 401 error and token refresh
function handle401Error(req: HttpRequest<unknown>, next: HttpHandlerFn, tokenService: TokenService, authService: AuthService) {
  const refreshToken = tokenService.getRefreshToken();

  if (!refreshToken) {
    // No refresh token available, cannot proceed.
    authService.handleLogout(); 
    return throwError(() => new Error('No refresh token available. Logging out.'));
  }

  if (!isRefreshing) {
    // --- 1. Initiate Refresh (First 401 Request) ---
    isRefreshing = true;
    refreshTokenSubject.next(null); // Clear the subject value

    // Call the refresh token API
    return authService.refresh(refreshToken).pipe(
      switchMap((res) => {
        // Refresh succeeded
        const newAccessToken = res?.data?.accessToken;
        isRefreshing = false;
        
        if (newAccessToken) {
          // Notify all waiting requests of the new token
          refreshTokenSubject.next(newAccessToken);
          // Retry the original failed request with the new token
          return next(addToken(req, newAccessToken));
        } else {
            // Failed despite the service not throwing (e.g., success: false in body)
            authService.handleLogout();
            return throwError(() => new Error('Token refresh failed.'));
        }
      }),
      catchError((refreshError) => {
        // Refresh failed (e.g., refresh token is also expired) - Log out
        isRefreshing = false;
        authService.handleLogout();
        return throwError(() => refreshError);
      }),
      // Ensure isRefreshing is set to false even if there's an unexpected error
      finalize(() => {
        isRefreshing = false;
      })
    );
  } else {
    // --- 2. Refresh is ALREADY in progress (Queue subsequent 401 Requests) ---
    // Wait for the new token to be available via the subject
    return refreshTokenSubject.pipe(
      filter(token => token !== null), // Wait until a new token is emitted
      take(1), // Only take the first new token
      switchMap(token => {
        // Re-send the request with the newly acquired token
        return next(addToken(req, token!));
      })
    );
  }
}