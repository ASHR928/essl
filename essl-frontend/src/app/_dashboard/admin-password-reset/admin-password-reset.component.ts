import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatRadioModule } from '@angular/material/radio';
import { HttpClient } from '@angular/common/http';
import { LoginService } from '../../_Services/login.service';
import { MessagesService } from '../../_Toastr/messages.service';
import { Url } from '../../_setUrl/url';

@Component({
  selector: 'app-admin-password-reset',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatCheckboxModule,
    MatDividerModule,
    MatIconModule,
    MatRadioModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './admin-password-reset.component.html',
  styleUrls: ['./admin-password-reset.component.scss']
})
export class AdminPasswordResetComponent implements OnInit {
  resetForm!: FormGroup;
  loading: boolean = false;
  resetSuccess: boolean = false;
  resetError: string | null = null;
  showAllEmployees: boolean = false;
  employees: any[] = [];
  resetResults: any[] = [];
  
  constructor(
    private formBuilder: FormBuilder,
    private http: HttpClient,
    private loginService: LoginService,
    private messageService: MessagesService
  ) { }

  ngOnInit(): void {
    // Initialize the form
    this.resetForm = this.formBuilder.group({
      adminId: ['', Validators.required],
      adminPassword: ['', Validators.required],
      resetOption: ['all', Validators.required], // 'all' or 'selected'
      selectedEmployees: [[]],
      passwordOption: ['auto', Validators.required], // 'auto' or 'custom'
      customPassword: ['', []]
    });
    
    // Fetch employee list
    this.fetchEmployees();
    
    // Handle reset option changes
    this.resetForm.get('resetOption')?.valueChanges.subscribe(value => {
      if (value === 'selected') {
        this.resetForm.get('selectedEmployees')?.setValidators(Validators.required);
      } else {
        this.resetForm.get('selectedEmployees')?.clearValidators();
      }
      this.resetForm.get('selectedEmployees')?.updateValueAndValidity();
    });

    // Handle password option changes
    this.resetForm.get('passwordOption')?.valueChanges.subscribe(value => {
      if (value === 'custom') {
        // Add validators for custom password - must meet strong password requirements
        this.resetForm.get('customPassword')?.setValidators([
          Validators.required,
          Validators.minLength(12),
          this.strongPasswordValidator
        ]);
      } else {
        this.resetForm.get('customPassword')?.clearValidators();
      }
      this.resetForm.get('customPassword')?.updateValueAndValidity();
    });
  }

  // Custom validator to ensure strong passwords
  strongPasswordValidator(control: any) {
    const password = control.value;
    
    // Check if password meets all requirements
    const hasMinLength = password && password.length >= 12;
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*()_+{}\[\]:;<>,.?~\-]/.test(password);
    
    // Return error object if any requirement fails
    if (!hasMinLength || !hasLowercase || !hasNumber || !hasSpecialChar) {
      return {
        strongPassword: {
          valid: false,
          message: 'Password must be at least 12 characters and contain lowercase letters, numbers, and special characters'
        }
      };
    }
    
    return null; // Valid password
  }
  
  fetchEmployees() {
    // Get actual employee data from the backend
    this.loading = true;
    
    // Using full URL for API call per the app's connectivity pattern
    this.http.get(Url.baseUrl + 'employee/getEmployee').subscribe(
      (data: any) => {
        if (Array.isArray(data)) {
          // Map the employee data to the format we need
          this.employees = data.map(emp => ({
            id: emp.Emp_ID || emp.EmployeeCode,
            name: emp.Emp_Name || 'Unknown'
          }));
        } else {
          console.error('Unexpected employee data format:', data);
          this.messageService.errorMsg('Error loading employee data');
        }
        this.loading = false;
      },
      (error: any) => {
        console.error('Error fetching employees:', error);
        this.messageService.errorMsg('Failed to load employee list');
        this.loading = false;
      }
    );
  }
  
  onSubmit() {
    if (this.resetForm.invalid) {
      return;
    }
    
    this.loading = true;
    this.resetSuccess = false;
    this.resetError = null;
    this.resetResults = [];
    
    const formData = this.resetForm.value;
    
    // Prepare request data
    const requestData: any = {
      adminId: formData.adminId,
      adminPassword: formData.adminPassword,
      useCustomPassword: formData.passwordOption === 'custom',
      customPassword: formData.customPassword
    };
    
    // Add target employees if selected option is 'selected'
    if (formData.resetOption === 'selected') {
      requestData.targetEmployees = formData.selectedEmployees;
    }
    
    this.loginService.adminResetPasswords(requestData).subscribe(
      (response: any) => {
        this.loading = false;
        this.resetSuccess = true;
        this.resetResults = response.newCredentials;
        this.messageService.successMsg(`Successfully reset ${response.passwordsReset} passwords.`);
      },
      (error) => {
        this.loading = false;
        this.resetError = error.error?.error || 'An unknown error occurred';
        this.messageService.errorMsg(this.resetError);
      }
    );
  }
  
  downloadCsv() {
    if (!this.resetResults.length) return;
    
    // Create CSV content
    const csvContent = [
      'Employee ID,New Password',
      ...this.resetResults.map(item => `${item.Emp_ID},${item.newPassword}`)
    ].join('\n');
    
    // Create blob and download link
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `password_reset_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
}
