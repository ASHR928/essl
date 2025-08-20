import { Component, OnInit, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MaterialModule } from '../_Material/material/material.module';
import { HttpModule } from '../_Http/http/http.module';
import { ServicesModule } from '../_Modules/services/services.module';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MessagesService } from '../_Toastr/messages.service';
import { SafeResourceUrl } from '@angular/platform-browser';
import { LoginService } from '../_Services/login.service';
import { UserTypeListService } from '../_Services/user-type-list.service';
import { SessionService } from '../_Services/session.service';

@Component({
    selector: 'app-login',
    imports: [
        MaterialModule,
        HttpModule,
        ServicesModule
    ],
    templateUrl: './login.component.html',
    styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  url: string = '';
  dynamicUrl!: SafeResourceUrl;
  unsafeUrl: string = '';
  error: string = '';
  loader: boolean = true;
  loginForm!: FormGroup;
  selectedType = '';
  selectedTypeValue = '';
  userType: any = [];

  constructor(private formBuilder: FormBuilder, private route: ActivatedRoute, private messageService: MessagesService,
    private router: Router, private loginService: LoginService, private userTypeListService: UserTypeListService,
    private sessionService: SessionService, @Inject(PLATFORM_ID) private platformId: Object) { }

  ngOnInit(): void {
    // Use LoginService's loginType method to fetch user types
    this.loginService.loginType().subscribe({
      next: (res: any) => {
        if (!res) {
          // Log empty response to error but don't expose data
          this.messageService.errorMsg('Error: Empty user type response');
          return;
        }
        
        // Directly assign the API response to userType
        this.userType = res;
        
        // Force change detection if needed
        setTimeout(() => {
          // Use timeout to ensure UI updates with user types
        }, 100);
      },
      error: (error) => {
        console.error('Error fetching user types:', error);
        this.messageService.errorMsg('Failed to load user types: ' + JSON.stringify(error));
      }
    });

    // For login, we'll only use the required validator to allow existing passwords to work
    // The strong password policy will be enforced on password changes and resets
    this.loginForm = this.formBuilder.group({
      Emp_ID: ['', [Validators.required]],
      usertype: ['', [Validators.required]],
      password: ['', [Validators.required]]
    });
  }

  getValue(data: any) {
    this.selectedTypeValue = data.value;
    
    // Find the selected user type object based on the value
    const selectedUserType = this.userType.find((user: any) => user.user_id === data.value);
    
    // Set the selectedType to the user_type value if found, otherwise use the triggerValue
    if (selectedUserType) {
      this.selectedType = selectedUserType.user_type.toLowerCase();
    } else if (data.triggerValue) {
      this.selectedType = data.triggerValue.toLowerCase();
    } else {
      this.selectedType = '';
    }
    
    // Type selection handled
  }

  login() {
    const userName = this.loginForm.controls['Emp_ID'].value;
    const userType = this.loginForm.controls['usertype'].value;
    const pwd = this.loginForm.controls['password'].value;

    const obj = { Emp_ID: userName, Role: userType, pwd: pwd };

    this.loginService.login(obj).subscribe({
      next: (response: any) => {
        if (response.sqlMessage == undefined) {
          response[0].userType = this.selectedType;
          if (isPlatformBrowser(this.platformId)) {
            // Store the complete response for backward compatibility
            localStorage.setItem('token', JSON.stringify(response));
            
            // Store user information separately
            localStorage.setItem('userType', userType);
            localStorage.setItem('username', response[0].Emp_Name);
            localStorage.setItem('employee_id', response[0].Emp_ID);
            
            // Directly extract and store JWT token for easier access
            if (response[0]?.jwtToken) {
              // Store JWT token securely without logging
              localStorage.setItem('jwt_token', response[0].jwtToken);
            } else {
              this.messageService.errorMsg('Authentication error: Missing token');
            }
          }
          
          // Initialize session management after successful login
          this.sessionService.initializeSession();
          
          this.router.navigate(['/', 'dashboard', 'admin'], { 
            queryParams: { type: userType, unique: 1 } 
          });
        } else {
          this.error = response.sqlMessage;
        }
      },
      error: (error) => {
        this.messageService.errorMsg(error);
      }
    });
  }
}
