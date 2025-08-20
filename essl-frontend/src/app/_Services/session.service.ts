import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { SessionWarningComponentComponent } from '../_Popup/session-warning-component/session-warning-component.component';
import { MessagesService } from '../_Toastr/messages.service';
import { LoginService } from './login.service';
import { BehaviorSubject, Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SessionService {
  private readonly SESSION_TIMEOUT = 10 * 60 * 1000; // 10 minutes
  private readonly WARNING_TIMEOUT = 9 * 60 * 1000; // 9 minutes
  private sessionTimer: any;
  private warningTimer: any;
  private countdownTimer: any;

  private timeRemaining = new BehaviorSubject<{ minutes: number; seconds: number }>({ minutes: 10, seconds: 0 });
  public timeRemaining$ = this.timeRemaining.asObservable();

  private sessionResetEvent = new Subject<void>();

  public tokenReady = new BehaviorSubject<boolean>(false); // ✅ Exposed for app components

  private activityHandler = () => this.resetTimers();

  constructor(
    private router: Router,
    private dialog: MatDialog,
    private messageService: MessagesService,
    private loginService: LoginService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  initializeSession(): void {
    if (isPlatformBrowser(this.platformId)) {
      // First check if jwt_token exists directly (preferred method)
      const jwtToken = localStorage.getItem('jwt_token');
      
      if (jwtToken) {
        // JWT token found directly
        this.tokenReady.next(true);
      } else {
        // Fallback: Extract JWT from token data if jwt_token isn't available
        const raw = localStorage.getItem('token');
        
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            const jwt = parsed[0]?.jwtToken;
            
            if (jwt) {
              localStorage.setItem('jwt_token', jwt);
              this.tokenReady.next(true);
            } else {
              // JWT missing in parsed data
              this.tokenReady.next(false);
            }
          } catch (e) {
            // Failed to parse token
            this.tokenReady.next(false);
          }
        } else {
          // No auth tokens found
          this.tokenReady.next(false);
        }
      }

      this.resetTimers();
      this.setupActivityListeners();
      this.startCountdown();
    }
  }

  private setupActivityListeners(): void {
    if (isPlatformBrowser(this.platformId)) {
      const events = ['mousedown', 'keydown', 'mousemove', 'click', 'scroll', 'touchstart'];
      events.forEach(event => document.addEventListener(event, this.activityHandler));
    }
  }

  private removeActivityListeners(): void {
    if (isPlatformBrowser(this.platformId)) {
      const events = ['mousedown', 'keydown', 'mousemove', 'click', 'scroll', 'touchstart'];
      events.forEach(event => document.removeEventListener(event, this.activityHandler));
    }
  }

  private startCountdown(): void {
    if (this.countdownTimer) clearInterval(this.countdownTimer);

    let totalSeconds = 10 * 60;
    this.countdownTimer = setInterval(() => {
      totalSeconds--;
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      this.timeRemaining.next({ minutes, seconds });
      if (totalSeconds <= 0) clearInterval(this.countdownTimer);
    }, 1000);
  }

  private resetTimers(): void {
    clearTimeout(this.sessionTimer);
    clearTimeout(this.warningTimer);
    clearInterval(this.countdownTimer);

    this.timeRemaining.next({ minutes: 10, seconds: 0 });
    this.startCountdown();

    this.warningTimer = setTimeout(() => this.showWarningDialog(), this.WARNING_TIMEOUT);
    this.sessionTimer = setTimeout(() => this.endSession(), this.SESSION_TIMEOUT);
  }

  private showWarningDialog(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const dialogRef = this.dialog.open(SessionWarningComponentComponent, {
      width: '400px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.resetTimers();
      } else {
        this.endSession();
      }
    });
  }

  endSession(): void {
    if (this.sessionTimer) clearTimeout(this.sessionTimer);
    if (this.warningTimer) clearTimeout(this.warningTimer);
    if (this.countdownTimer) clearInterval(this.countdownTimer);

    this.timeRemaining.next({ minutes: 0, seconds: 0 });
    this.removeActivityListeners();

    if (isPlatformBrowser(this.platformId)) localStorage.clear();

    this.messageService.errorMsg('Session expired. Please login again.');
    this.router.navigate(['/login']);
  }

  logout(): void {
    this.endSession();
  }

  getSessionResetEvent() {
    return this.sessionResetEvent.asObservable();
  }

  resetSession() {
    this.sessionResetEvent.next();
  }
}
