import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, retry, Subject, toArray, Observable } from 'rxjs';
import { Url } from '../_setUrl/url';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  err: Subject<string> = new Subject<string>();

  constructor(private http: HttpClient) { }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('jwt_token');
    return new HttpHeaders().set('Authorization', 'Bearer ' + token);
  }

  getRosters() {
    return this.http.get(Url.baseUrl + 'rosters', {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  getEmpDetailsById(empId: any) {
    const currentUserEmpId = localStorage.getItem('employee_id');
    const currentUserType = localStorage.getItem('userType');

    if (currentUserEmpId !== empId && !['1', '2'].includes(currentUserType || '')) {
      this.err.next('Unauthorized: You can only access your own roster data');
      return this.err.asObservable();
    }

    return this.http.get<any[]>(Url.baseUrl + `rosters/${empId}`, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  getTeamCount() {
    return this.http.get(Url.baseUrl + 'employees/totalteams', {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  getDeptCount() {
    return this.http.get(Url.baseUrl + 'employees/totalDept', {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  getEmployees() {
    const timestamp = new Date().getTime();
    return this.http.get(Url.baseUrl + 'employees?_=' + timestamp, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  getEmployeesByTeamNameShiftID(teamName: any, shiftID: any) {
    return this.http.get(Url.baseUrl + 'employees/team/' + teamName + '/shift/' + shiftID, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  updateEmployee(data: any) {
    return this.http.put(Url.baseUrl + 'employees/' + data.EmployeeCode, data, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  getEmployeeById(empId: any) {
    const timestamp = new Date().getTime();
    return this.http.get(Url.baseUrl + 'employees/' + empId + '?_=' + timestamp, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      toArray(),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  postBulkEmployees(body: any) {
    return this.http.post(Url.baseUrl + 'rosters/bulk-insert', body, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  putSwapEmployees(id1: any, id2: any) {
    return this.http.put(Url.baseUrl + 'rosters/swap/' + id1 + '/' + id2, null, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  getAttendanceLogsByEmpId(empId: any) {
    console.log('Fetching attendance logs for employee ID:', empId);
    
    if (!empId) {
      console.warn('No employee ID provided');
      return new Observable(observer => {
        observer.next([]);
        observer.complete();
      });
    }
    
    return this.http.get(Url.baseUrl + 'attendance/attendanceLogs/' + empId, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        console.error('Error fetching attendance logs:', error);
        // Return empty array on error to prevent calendar from breaking
        return new Observable(observer => {
          observer.next([]);
          observer.complete();
        });
      })
    );
  }

  updateLeaveInAttendanceLog(empId: any, body: any) {
    return this.http.put(Url.baseUrl + `attendance/attendanceLogs/${empId}`, body, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  insertApplicationLog(body: any) {
    return this.http.post(Url.baseUrl + 'applicationlogs', body, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return this.err.asObservable();
      })
    );
  }

  disableEmployee(empId: number) {
    return this.http.put(Url.baseUrl + `employees/disableemployee/${empId}`, {
      Is_Active: 0
    }, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error.message);
        return this.err.asObservable();
      })
    );
  }

  reactivateEmployee(empId: number) {
    return this.http.put(Url.baseUrl + `employees/reactiveemployee/${empId}`, {
      Is_Active: 1
    }, {
      headers: this.getAuthHeaders()
    }).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error.message);
        return this.err.asObservable();
      })
    );
  }
}
