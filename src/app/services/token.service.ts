// Token Service:
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class TokenService {
 private accessKey = 'access_token';
 private refreshKey = 'refresh_token';

 saveTokens(access: string, refresh: string): void {
  localStorage.setItem(this.accessKey, access);
  localStorage.setItem(this.refreshKey, refresh);
 }

   saveAccessToken(access: string): void {
   localStorage.setItem(this.accessKey, access);
  }

   getAccessToken(): string | null {
   return localStorage.getItem(this.accessKey);
   }

  getRefreshToken(): string | null {
   return localStorage.getItem(this.refreshKey);
  }

  clear(): void {
   localStorage.removeItem(this.accessKey);
   localStorage.removeItem(this.refreshKey);
 }
}