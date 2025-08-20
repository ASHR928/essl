import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError, retry } from 'rxjs';
import { Url } from '../_setUrl/url';

@Injectable({
  providedIn: 'root'
})
export class EmployeeUploadService {
  err: Subject<string> = new Subject<string>();

  constructor(private http: HttpClient) { }

  // Upload employee data file
  uploadEmployeeData(formData: FormData): Observable<any> {
    return this.http.post(
      'employeeupload/upload',
      formData
    ).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error);
        return throwError(() => error);
      })
    );
  }

  // Download employee template file
  downloadEmployeeTemplate(): Observable<HttpResponse<Blob>> {
    return this.http.get<Blob>(
      'employeeupload/template',
      {
        observe: 'response',
        responseType: 'blob' as 'json' // Special handling for Blob response
      }
    ).pipe(
      retry(3),
      catchError((error) => {
        this.err.next(error.message);
        return throwError(() => error);
      })
    );
  }

  // Get all employees for the data grid
  getAllEmployees(): Observable<any> {
    return this.http.get(
      'employees'
    ).pipe(
      retry(3),
      catchError(error => {
        this.err.next(error.message);
        return throwError(() => error);
      })
    );
  }
}
