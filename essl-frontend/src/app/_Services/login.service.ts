import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, retry, Subject } from 'rxjs';
import { Url } from '../_setUrl/url';

@Injectable({
  providedIn: 'root'
})
export class LoginService {
  err: Subject<string> = new Subject<string>();

  constructor(private http: HttpClient) { }

  loginType() {
    // Use the full URL to the API endpoint
    return this.http.get(Url.baseUrl + 'api/usertypes/usertypes').pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  login(obj: any) {
    return this.http.post(Url.baseUrl + 'login/loginstatus', obj).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  insertEmployee(obj: any) {
    return this.http.post(Url.baseUrl + 'api/employees', obj).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  signUp(obj: any) {
    return this.http.post('login/signup', obj).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  DeleteEmployee(data: any) {
    return this.http.patch('/login/delete?userId=' + data, data).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  updatePassword(obj: any) {
    return this.http.put(Url.baseUrl + 'login/updatePassword', obj).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  sendEmail(obj: any) {
    return this.http.post('/mailer/sendmail', obj).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }
  
  adminResetPasswords(adminData: any) {
    return this.http.post(Url.baseUrl + 'login/admin/reset-passwords', adminData).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }
}
