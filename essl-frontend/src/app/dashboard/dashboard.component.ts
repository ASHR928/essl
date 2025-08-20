import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { MaterialModule } from '../_Material/material/material.module';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DashboardMenuService } from '../_Services/dashboard-menu.service';
import { MessagesService } from '../_Toastr/messages.service';
import { ServicesModule } from '../_Modules/services/services.module';
import { NgxBootstrapIconsModule } from 'ngx-bootstrap-icons';
import { EmployeeService } from '../_Services/employee.service';
import { SessionTimerComponent } from '../_Popup/session-timer/session-timer.component';
import { MediaMatcher } from '@angular/cdk/layout';
import { ForceMenuReloadService } from '../force-menu-reload.service';
@Component({
    selector: 'app-dashboard',
    imports: [
        MaterialModule,
        RouterModule,
        NgxBootstrapIconsModule,
        ServicesModule,
        SessionTimerComponent
    ],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  userName: string = '';
  login: any;
  token: any;
  MenuList: any = [];
  
  // Mobile query for responsive design
  mobileQuery: MediaQueryList;
  private _mobileQueryListener: () => void;

  constructor(
    private route: ActivatedRoute, 
    private router: Router, 
    private dashboardMenuServices: DashboardMenuService,
    private forceMenuReloadService: ForceMenuReloadService,
    private employeeService: EmployeeService,
    private messageService: MessagesService,
    private media: MediaMatcher,
    private changeDetectorRef: ChangeDetectorRef
  ) { 
    // Initialize mobile query for responsive sidebar
    this.mobileQuery = this.media.matchMedia('(max-width: 768px)');
    this._mobileQueryListener = () => this.changeDetectorRef.detectChanges();
    this.mobileQuery.addEventListener('change', this._mobileQueryListener);
  }

  ngOnInit(): void {
    // Get user information from localStorage
    const getToken = localStorage.getItem('token');
    const username = localStorage.getItem('username')
    if (username != null) {
      this.userName = (username)
    }

    if (getToken != null) {
      this.token = JSON.parse(getToken)[0];
    }
    
    // Use the ForceMenuReloadService to bypass cache issues
    this.route.queryParams.subscribe(params => {
      const type = params['type'];
      if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
        localStorage.setItem('userType', type);
        localStorage.getItem('userType');
      }
      console.log('Loading menu for user type:', type);
      
      // Force reload the menu to ensure we get fresh data
      this.forceMenuReloadService.forceReloadMenu().subscribe(
        (data: any) => {
          console.log('Available menu items after force reload:', data);
          
          // Convert both values to strings before comparison to avoid type mismatches
          this.MenuList = data.filter((item: any) => String(item.loginType) === String(type));
          console.log('Filtered menu items after force reload:', this.MenuList);
        },
        (error: any) => {
          console.error('Error loading menu items during force reload:', error);
          this.messageService.errorMsg(JSON.stringify(error));
        }
      );
    });
  }
  logout() {
    localStorage.setItem('token', '');
    this.router.navigate(['/']);
  }
  changePassword(){
    this.router.navigate(['/changePassword'])
  }
  
  ngOnDestroy(): void {
    // Clean up event listener when component is destroyed
    this.mobileQuery.removeEventListener('change', this._mobileQueryListener);
  }

  /**
   * Forces a menu reload - can be called from template if needed
   */
  reloadMenu(): void {
    // Get current user type
    const userType = localStorage.getItem('userType');
    
    console.log('Manual menu reload triggered for user type:', userType);
    
    if (userType) {
      this.forceMenuReloadService.forceReloadMenu().subscribe(
        (data: any) => {
          console.log('Menu reloaded manually with items:', data);
          this.MenuList = data.filter((item: any) => String(item.loginType) === String(userType));
        },
        (error: any) => {
          console.error('Error during manual menu reload:', error);
          this.messageService.errorMsg('Failed to reload menu: ' + JSON.stringify(error));
        }
      );
    }
  }
}
