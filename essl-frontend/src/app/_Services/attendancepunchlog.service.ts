import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, retry, Subject } from 'rxjs';
import { Url } from '../_setUrl/url';

@Injectable({
  providedIn: 'root'
})
export class AttendancepunchlogService {
  err: Subject<string> = new Subject<string>();
  
  constructor(private http: HttpClient) { }

  // Get authentication headers with JWT token
  private getAuthHeaders() {
    const token = localStorage.getItem('jwt_token');
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  getAttendancePunchLog(arg:any,empID:any) {
    // Fix API URL to match backend routes (no /api/ prefix)
    return this.http.get(Url.baseUrl + 'punchrecords/attendancepunchlogs/' + arg + '/'+ empID, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        console.error('Error fetching attendance punch logs:', error);
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }
  getAllAttendanceLogs() {
    return this.http.get(Url.baseUrl + 'attendance/attendanceLogs', {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3), // Retry the request up to 3 times on failure
      catchError((error) => {
        this.err.next(error.message); // Emit the error message to subscribers
        return this.err.asObservable(); // Return the Subject as an Observable
      })
    );
  }
  
}
