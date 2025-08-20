import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SessionService } from './_Services/session.service';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet],
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  title = 'Essl';

  constructor(private sessionService: SessionService) {}

  ngOnInit() {
    // Check if we're running in browser environment before using localStorage
    if (typeof window !== 'undefined') {
      // Try to get JWT token directly first (it should be stored directly by login component)
      let jwtToken = localStorage.getItem('jwt_token');
      
      // If not found, try to extract from the token object as fallback
      if (!jwtToken) {
        const tokenData = localStorage.getItem('token');
        if (tokenData) {
          try {
            const parsed = JSON.parse(tokenData);
            jwtToken = parsed[0]?.jwtToken;
            if (jwtToken) {
              localStorage.setItem('jwt_token', jwtToken);
              console.log('[AppComponent] jwt_token extracted from token data');
            } else {
            console.warn('[AppComponent] JWT not found in parsed token data');
          }
        } catch (err) {
          console.error('[AppComponent] Token parsing error:', err);
        }
      }
    } else {
      console.log('[AppComponent] jwt_token already exists in localStorage');
    }
    
    // Always initialize session, even if we don't have a token
    // The session service will handle the case when no token is available
    this.sessionService.initializeSession();
   }
  }
  
  
  
}
