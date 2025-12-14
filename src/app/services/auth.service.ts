// Auth Service:
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { TokenService } from './token.service';
import { Observable, tap } from 'rxjs';
import { User } from '../interfaces/User';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private api = `${environment.apiUrl}/auth`;
  private user:User={
    name:'',
    username:''
  }

  constructor(private http: HttpClient, private tokenService: TokenService) { }

  register(name: string, username: string, password: string): Observable<any> {
    return this.http.post(`${this.api}/register`, { name, username, password });
  }

  login(username: string, password: string): Observable<any> {
    return this.http.post(`${this.api}/login`, { username, password }).pipe(
      tap((res: any) => {
        if (res?.success && res?.data) {
          // Store both tokens after successful login
          this.tokenService.saveTokens(res.data.accessToken, res.data.refreshToken);
          this.user = {
            name: res.data.name,
            username: res.data.username
          };
        }
      })
    );
  }

  /**
   * Method to call the refresh endpoint.
   * @param refreshToken The token used to get a new access token.
   * @returns An Observable of the refresh response.
   */
  refresh(refreshToken: string): Observable<any> {
    // The full URL should be used here, matching your request: http://192.168.0.111:8080/api/auth/refresh
    // Assuming `${this.api}/refresh` resolves to the correct URL.
    return this.http.post(`${this.api}/refresh`, { refreshToken }).pipe(
      tap((res: any) => {
        if (res?.success && res?.data?.accessToken) {
          // Only update the access token
          this.tokenService.saveAccessToken(res.data.accessToken);
          this.user = {
            name: res.data.name,
            username: res.data.userName
          };
        } else {
          // If the backend refresh succeeds but doesn't return a token, or success is false
          this.handleLogout(); 
        }
      })
    );
  }

  logout(refreshToken: string): Observable<any> {
    // Optional: You might want to remove the tokens immediately
    this.handleLogout(); 
    return this.http.post(`${this.api}/logout`, { refreshToken });
  }

  /**
   * Helper to clear tokens and redirect (if necessary)
   */
  handleLogout(): void {
    this.tokenService.clear();
    // TODO: Add Router logic here to navigate to the /login route
    console.log('Tokens cleared and user logged out.');
  }

  isLoggedIn():boolean{
    return this.tokenService.getAccessToken() != null;
  }

  getUsername():User{
    return this.user;
  }

}