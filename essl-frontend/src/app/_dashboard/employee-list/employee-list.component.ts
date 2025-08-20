import { Component, OnInit } from '@angular/core';
import { CommonGridComponent } from '../../_Common/common-grid/common-grid.component';
import { ServicesModule } from '../../_Modules/services/services.module';
import { ButtonsComponent } from '../../_Common/buttons/buttons.component';
import { ButtonService } from '../../_Resolver/button.service';
import { EmployeeService } from '../../_Services/employee.service';
import { ActivatedRoute } from '@angular/router';
import { EditComponent } from '../../editModal/edit/edit.component';
import { MatDialog } from '@angular/material/dialog';
import { EditDialogComponent } from '../../dialog/edit-dialog/edit-dialog.component';
import { CommonService } from '../../_Resolver/common.service';
import { LoginService } from '../../_Services/login.service';
import { MessagesService } from '../../_Toastr/messages.service';
import { CommonModule } from '@angular/common';
import { SessionService } from '../../_Services/session.service';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [
    CommonGridComponent,
    ServicesModule,
    CommonModule,
    ButtonsComponent
  ],
  templateUrl: './employee-list.component.html',
  styleUrl: './employee-list.component.scss'
})
export class EmployeeListComponent implements OnInit {
  rowData: any[] = [];
  queryParams = { type: '', unique: '' };
  colDefs: any[] = [];

  allrows = {
    Emp_Name: "",
    EmployementType: '',
    ContactNo: '',
    Email: '',
    Team: '',
    // Department comes from JOIN
    Is_Active: true
  };

  constructor(
    private buttonService: ButtonService,
    private employeeService: EmployeeService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private commonService: CommonService,
    private loginService: LoginService,
    private messageService: MessagesService,
    private sessionService: SessionService
  ) {}

  ngOnInit(): void {
    this.buttonService.isButtonVisible = { delete: true, edit: false, view: false, calendar: false };

    this.route.queryParams.subscribe((params: any) => {
      this.queryParams = { type: params.type, unique: params.unique };
      this.setColumnDefinitions(params.type);
    });

    // ✅ Wait for token to be available before making API calls
    const token = localStorage.getItem('jwt_token');
    if (token) {
      this.populateEmployeeList();
    } else {
      this.sessionService.tokenReady.subscribe((ready) => {
        if (ready) {
          this.populateEmployeeList();
        }
      });
    }
  }

  setColumnDefinitions(paramType: string) {
    const userType = localStorage.getItem('userType');

    this.colDefs = [
      { field: 'EmployeeCode', headerName: 'Employee ID', filter: 'text', width: 150 },
      { field: 'EmployeeName', headerName: 'Employee Name', filter: 'text', width: 180 },
      { field: 'EmployementType', headerName: 'Employment Type', filter: 'text', width: 150 },
      { field: 'ContactNo', headerName: 'Contact', filter: 'text', width: 120 },
      { field: 'Email', headerName: 'Email', filter: 'text', width: 180 },
      { field: 'Department', headerName: 'Department', filter: 'text', width: 180 },
      { field: 'Shift_StartTime', headerName: 'Shift Start Time', filter: 'text', width: 180 },
      { field: 'Shift_EndTime', headerName: 'Shift End Time', filter: 'text', width: 180 },
      { field: 'Is_Active', headerName: 'IsActive', filter: 'text', width: 180 }
    ];

    if (userType === '1' || userType === '2') {
      this.colDefs.push({
        field: 'Action',
        cellRenderer: EditComponent,
        cellRendererParams: {
          onEdit: this.onEdit.bind(this),
          onDelete: this.onDelete.bind(this),
          onDisable: this.onDisable.bind(this),
          onReactivate: this.onReactivate.bind(this),
        }
      });
    }
  }

  populateEmployeeList() {
    const userType = localStorage.getItem('userType');
    const employeeId = localStorage.getItem('employee_id');

    if (userType === '1' || userType === '2') {
      this.employeeService.getEmployees().subscribe((res: any) => {
        console.log('Admin view - All employees data:', res);
        this.rowData = res.map((emp: any) => ({
          ...emp,
          Shift_StartTime: this.formatTime(emp.Shift_StartTime || emp.Shift_Timings?.[0]?.Shift_StartTime) || 'N/A',
          Shift_EndTime: this.formatTime(emp.Shift_EndTime || emp.Shift_Timings?.[0]?.Shift_EndTime) || 'N/A',
          Is_Active: emp.Is_Active ?? true
        }));
      });
    } else if (employeeId) {
      this.employeeService.getEmployeeById(employeeId).subscribe((res: any) => {
        console.log('Employee view - Single employee data:', res);
        if (res && res.length > 0) {
          const employeeData = res[0];
          this.rowData = [{
            EmployeeCode: employeeData.EmployeeCode,
            EmployeeName: employeeData.EmployeeName,
            EmployementType: employeeData.EmployementType,
            ContactNo: employeeData.ContactNo,
            Email: employeeData.Email,
            Department: employeeData.Department,
            Shift_StartTime: this.formatTime(employeeData.Shift_StartTime || employeeData.Shift_Timings?.[0]?.Shift_StartTime) || 'N/A',
            Shift_EndTime: this.formatTime(employeeData.Shift_EndTime || employeeData.Shift_Timings?.[0]?.Shift_EndTime) || 'N/A',
            Is_Active: employeeData.Is_Active ?? true
          }];
        } else {
          this.messageService.errorMsg('Unable to retrieve employee data. Please try again later.');
        }
      }, error => {
        this.messageService.errorMsg('Error retrieving employee data: ' + (error.message || 'Unknown error'));
      });
    } else {
      this.messageService.errorMsg('Unable to retrieve employee data. Please log in again.');
    }
  }

  formatTime(dateTimeString: string): string {
    if (!dateTimeString) return '';
    const date = new Date(dateTimeString);
    if (isNaN(date.getTime())) {
      console.error('Invalid date format:', dateTimeString);
      return '';
    }
    const hours = date.getUTCHours();
    const minutes = date.getUTCMinutes();
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  }

  onEdit(rowData: any) {
    this.commonService.isEdit = 'true';
    const dialogRef = this.dialog.open(EditDialogComponent, {
      width: '90%',
      height: '80%',
      data: { ...rowData }
    });

    dialogRef.afterClosed().subscribe(result => {
      this.commonService.isEdit = 'false';
      this.commonService.showPopup = false;
      this.commonService.buttonText = '';

      if (result) {
        this.employeeService.updateEmployee(result).subscribe(() => {
          this.populateEmployeeList();
        });
      }
    });
  }

  onDelete(rowData: any) {
    this.loginService.DeleteEmployee(rowData.EmployeeCode).subscribe((res: any) => {
      this.messageService.successMsg(res.msg);
    }, error => {
      this.messageService.errorMsg(error);
    });
  }

  onDisable(rowData: any) {
    this.employeeService.disableEmployee(rowData.EmployeeCode).subscribe(() => {
      const employee = this.rowData.find(emp => emp.EmployeeCode === rowData.EmployeeCode);
      if (employee) employee.Is_Active = false;
      this.messageService.successMsg('Employee disabled successfully');
      this.rowData = [...this.rowData];
    }, error => {
      this.messageService.errorMsg(error);
    });
  }

  onReactivate(rowData: any) {
    this.employeeService.reactivateEmployee(rowData.EmployeeCode).subscribe(() => {
      const employee = this.rowData.find(emp => emp.EmployeeCode === rowData.EmployeeCode);
      if (employee) employee.Is_Active = true;
      this.messageService.successMsg('Employee reactivated successfully');
      this.rowData = [...this.rowData];
    }, error => {
      this.messageService.errorMsg(error);
    });
  }
}
