import { HttpInterceptorFn, HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { SessionService } from '../../_Services/session.service';
import { Url } from '../../_setUrl/url';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionService = inject(SessionService);
  
  // Get authentication token
  let authToken = localStorage.getItem('jwt_token');
  
  // If jwt_token is not found, try to extract from token object
  if (!authToken) {
    const tokenData = localStorage.getItem('token');
    if (tokenData) {
      try {
        const parsedToken = JSON.parse(tokenData as string);
        if (parsedToken[0]?.jwtToken) {
          authToken = parsedToken[0].jwtToken;
          // Store for future use
          if (authToken) {
            localStorage.setItem('jwt_token', authToken);
          }
        }
      } catch (e) {
        console.error('Error parsing token data:', e);
      }
    }
  }
  
  // Clone the request to add authentication header
  let modifiedReq = req;
  
  // Only modify requests going to the API, not to assets or other local resources
  if (!req.url.startsWith('http') && !req.url.startsWith('assets/')) {
    // Remove leading slash if present to avoid double slashes
    const apiPath = req.url.startsWith('/') ? req.url.substring(1) : req.url;
    
    // Create a new request with the base URL prepended and auth token if available
    if (authToken) {
      modifiedReq = req.clone({
        url: `${Url.baseUrl}${apiPath}`,
        setHeaders: {
          Authorization: `Bearer ${authToken}`
        }
      });
    } else {
      modifiedReq = req.clone({
        url: `${Url.baseUrl}${apiPath}`
      });
    }
    
    // Use the modified request
    req = modifiedReq;
  } else if (authToken && !req.url.startsWith('assets/')) {
    // For direct URLs that are not asset requests, just add the auth header
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${authToken}`
      }
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        sessionService.endSession();
      }
      return throwError(() => error);
    })
  );
};