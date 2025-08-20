import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MaterialModule } from '../../_Material/material/material.module';
import { FormsModule } from '@angular/forms';
import { EmployeeService } from '../../_Services/employee.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MessagesService } from '../../_Toastr/messages.service';

@Component({
  selector: 'app-employee-swap-dialog',
  standalone: true,
  imports: [CommonModule, MaterialModule, FormsModule],
  templateUrl: './employee-swap-dialog.component.html',
  styleUrls: ['./employee-swap-dialog.component.scss']
})
export class EmployeeSwapDialogComponent implements OnInit {
  employeeList: any[] = [];
  selectedEmployeeId: string = '';
  sourceEmployee: any;
  targetEmployee: any = null;
  isLoading = false;

  constructor(
    private employeeService: EmployeeService,
    private messageService: MessagesService,
    public dialogRef: MatDialogRef<EmployeeSwapDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.sourceEmployee = data?.employee;
  }

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getRosters().subscribe({
      next: (employees: any) => {
        // Filter out the source employee
        this.employeeList = employees.filter((emp: any) => 
          emp.Emp_ID !== this.sourceEmployee?.Emp_ID);
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Error loading employees:', err);
        this.messageService.errorMsg('Failed to load employees for swap');
        this.isLoading = false;
      }
    });
  }

  onEmployeeSelected() {
    if (this.selectedEmployeeId) {
      this.targetEmployee = this.employeeList.find(emp => emp.Emp_ID === this.selectedEmployeeId);
    } else {
      this.targetEmployee = null;
    }
  }

  swapRosters() {
    if (!this.sourceEmployee || !this.selectedEmployeeId) {
      this.messageService.infoMsg('Please select an employee to swap with');
      return;
    }

    this.isLoading = true;
    this.employeeService.putSwapEmployees(this.sourceEmployee.Emp_ID, this.selectedEmployeeId)
      .subscribe({
        next: (response: any) => {
          this.messageService.successMsg('Employee rosters swapped successfully');
          localStorage.setItem('swap', 'swap');
          this.isLoading = false;
          this.dialogRef.close(true);
        },
        error: (err: any) => {
          console.error('Error swapping rosters:', err);
          this.messageService.errorMsg('Failed to swap rosters');
          this.isLoading = false;
        }
      });
  }

  cancel() {
    this.dialogRef.close(false);
  }
}
