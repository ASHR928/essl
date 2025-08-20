import { Component, OnInit } from '@angular/core';
import { MaterialModule } from '../_Material/material/material.module';
import { HttpModule } from '../_Http/http/http.module';
import { ServicesModule } from '../_Modules/services/services.module';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MessagesService } from '../_Toastr/messages.service';
import { LoginService } from '../_Services/login.service';
import { DatePipe } from '@angular/common';

@Component({
    selector: 'app-signup',
    imports: [
        MaterialModule,
        HttpModule,
        ServicesModule,
        DatePipe
    ],
    templateUrl: './signup.component.html',
    styleUrl: './signup.component.scss'
})
export class SignupComponent implements OnInit {
  error: any;
  signUpForm!: FormGroup;
  flag: boolean = false;

  constructor(private formBuilder: FormBuilder, private messageService: MessagesService, private loginService: LoginService) { }

  ngOnInit(): void {
    this.signUpForm = this.formBuilder.group({
      EmployeeName: ['', [Validators.required]],
      // Emp_Alias_Name removed from model
      Emp_Alias_Name: ['', [Validators.required]], 
      // Emp_Company: [''], // Removed from model
      EmployementType: ['', [Validators.required]], // Replaces Emp_Designation
      ContactNo: ['', [Validators.required]],
      Email: ['', [Validators.required]],
      Team: ['', [Validators.required]], // Was Emp_Team_Name
      Location: ['', [Validators.required]],
      DOB: ['', [Validators.required]], // Was dob
      DOJ: ['', [Validators.required]], // Was doj
      Department: ['', [Validators.required]], // Was Emp_Department_Name
      PAN_Number: ['', [Validators.required]],
      AADHAR_Number: ['', [Validators.required]],
      // ESIC_Number: ['']
    });
  }

  signUp() {
    const employeeName = this.signUpForm.controls['EmployeeName'].value;
    const empAliasName = this.signUpForm.controls['Emp_Alias_Name'].value; // Kept for backwards compatibility
    const employmentType = this.signUpForm.controls['EmployementType'].value;
    const contactNo = this.signUpForm.controls['ContactNo'].value;
    const email = this.signUpForm.controls['Email'].value;
    const team = this.signUpForm.controls['Team'].value;
    const location = this.signUpForm.controls['Location'].value;
    const dob = this.signUpForm.controls['DOB'].value;
    const doj = this.signUpForm.controls['DOJ'].value;
    const department = this.signUpForm.controls['Department'].value;
    const panNumber = this.signUpForm.controls['PAN_Number'].value;
    const adhaarNumber = this.signUpForm.controls['AADHAR_Number'].value;

    const obj = {
      EmployeeName: employeeName, 
      Emp_Alias_Name: empAliasName, // Keeping for backwards compatibility
      EmployementType: employmentType,
      ContactNo: contactNo, 
      Email: email, 
      Team: team,
      Location: location, 
      DOB: dob, 
      DOJ: doj,
      Department: department, 
      PAN_Number: panNumber, 
      AadhaarNumber: adhaarNumber
    };

    this.flag = true;

    this.loginService.insertEmployee(obj).subscribe((res: any) => {
      const body = {
        EmployeeId: res.employee
      }
      this.loginService.signUp(body).subscribe((res:any) => {
        const mailBody = {
          'name': employeeName,
          'to': email,
          'user': res.EmployeeId, // Updated from Emp_ID to EmployeeId
          'pass': res.Password,
        }
        this.loginService.sendEmail(mailBody).subscribe(res=>{
          
        })



        this.flag = false;
        this.messageService.successMsg('Details submitted successfully, Please check your email for login credentials');
      })

      this.signUpForm.reset();
    });
  }

  generateEmployeeId() {

  }
}
