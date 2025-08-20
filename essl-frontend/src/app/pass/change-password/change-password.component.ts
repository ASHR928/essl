import { Component, OnInit } from '@angular/core';
import { MaterialModule } from '../../_Material/material/material.module';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpModule } from '../../_Http/http/http.module';
import { ServicesModule } from '../../_Modules/services/services.module';
import { MessagesService } from '../../_Toastr/messages.service';
import { LoginService } from '../../_Services/login.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

@Component({
    selector: 'app-change-password',
    imports: [
        MaterialModule,
        HttpModule,
        ServicesModule,
        RouterModule
    ],
    templateUrl: './change-password.component.html',
    styleUrl: './change-password.component.scss'
})
export class ChangePasswordComponent implements OnInit {

  passChangeForm!: FormGroup;
  submitting = false;

  constructor(private router: Router, private route: ActivatedRoute, private formBuilder: FormBuilder, private messageService: MessagesService, private loginService: LoginService) { }

  ngOnInit(): void {
    const empID = localStorage.getItem('employee_id')

    this.passChangeForm = this.formBuilder.group({
      Emp_ID: [empID],
      CurrentPassword: ['', Validators.required],
      NewPassword: ['', [Validators.required, Validators.minLength(6)]],
      ConfirmPassword: ['', Validators.required]
    });
  }

  updatePassword() {
    if (this.passChangeForm.invalid) {
      this.messageService.warningMsg('Please fill all required fields');
      return;
    }

    const newPassword = this.passChangeForm.get('NewPassword')?.value;
    const confirmPassword = this.passChangeForm.get('ConfirmPassword')?.value;
    const currentPassword = this.passChangeForm.get('CurrentPassword')?.value;

    if (newPassword !== confirmPassword) {
      this.messageService.warningMsg('New password and confirm password do not match');
      return;
    }

    this.submitting = true;
    
    const Emp_ID = this.passChangeForm.get('Emp_ID')?.value;
    const Password = newPassword;
    const CurrentPassword = currentPassword;

    const obj = { Emp_ID, CurrentPassword, Password };
    
    this.loginService.updatePassword(obj).subscribe(
      (data: any) => {
        console.log(data);
        this.messageService.successMsg('Password updated successfully');
        this.submitting = false;
        this.router.navigate(['/']);
      },
      (error) => {
        console.error('Error updating password:', error);
        if (error.status === 401) {
          this.messageService.errorMsg('Current password is incorrect');
        } else {
          this.messageService.errorMsg('Failed to update password. Please try again.');
        }
        this.submitting = false;
      }
    );
  }

}
