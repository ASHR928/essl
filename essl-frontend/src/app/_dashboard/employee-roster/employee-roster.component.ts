import { Component, OnInit } from '@angular/core';
import { CommonGridComponent } from '../../_Common/common-grid/common-grid.component';
import { ServicesModule } from '../../_Modules/services/services.module';
import { ButtonsComponent } from '../../_Common/buttons/buttons.component';
import { ButtonService } from '../../_Resolver/button.service';
import { EmployeeService } from '../../_Services/employee.service';
import { ActivatedRoute } from '@angular/router';
import { MessagesService } from '../../_Toastr/messages.service';
import { MatDialog } from '@angular/material/dialog';
import { RoasterModelComponent } from '../../_Popup/roaster-model/roaster-model.component';
import { CommonService } from '../../_Resolver/common.service';
import { MaterialModule } from '../../_Material/material/material.module';
import { CommonModule } from '@angular/common';
import { EmployeeSwapDialogComponent } from '../../_Popup/employee-swap-dialog/employee-swap-dialog.component';

@Component({
    selector: 'app-employee-roster',
    standalone: true,
    imports: [
        CommonGridComponent,
        ButtonsComponent,
        MaterialModule,
        CommonModule,
        EmployeeSwapDialogComponent
    ],
    templateUrl: './employee-roster.component.html',
    styleUrl: './employee-roster.component.scss'
})
export class EmployeeRosterComponent implements OnInit {
  rowData: any[] = [];
  userType = 0;
  isAdminUser = false;

  allrows = {
    Emp_ID: "",
    Weekly_Off1: '',
    Weekly_Off2: "",
    Shift_ID: '',
    Start_Date: '',
    End_Date: ''
  };

  colDefs: any[] = [
    { field: 'Emp_ID', headerName: 'Employee ID', filter: 'text', width: 180 },
    { field: "Weekly_Off1", headerName: 'Weekly Off1', filter: 'text', width: 160 },
    { field: 'Weekly_Off2', headerName: "Weekly Off2", filter: 'text', width: 160 },
    { field: 'Shift_ID', headerName: 'Shift ID', filter: 'text', width: 120 },
    { field: 'Start_Date', headerName: 'Roaster Valid From', filter: 'text', width: 200 },
    { field: 'End_Date', headerName: 'Roaster Valid Till', filter: 'text', width: 200 },
    // { field: 'Action', cellRenderer: ButtonsComponent, width: 80, cellStyle: { 'text-align': 'center' } }
  ];

  constructor(
    private buttonService: ButtonService, 
    private employeeService: EmployeeService, 
    private route: ActivatedRoute, 
    private messageService: MessagesService,
    private dialog: MatDialog,
    private commonService: CommonService
  ) { }

  ngOnInit(): void {
    this.buttonService.isButtonVisible = { delete: true, edit: false, view: false, calendar: false };
    this.route.queryParams.subscribe((params: any) => {
      this.userType = params.type;
    });

    this.loadData();
  }

  loadData() {
    // Get the current user's role type and employee ID from localStorage
    const userType = localStorage.getItem('userType');
    const employeeId = localStorage.getItem('employee_id');
    
    // Check if user is admin for displaying swap button
    this.isAdminUser = userType === '1' || userType === '2';
    
    // Get the requested employee ID from URL params - if present
    let requestedEmpId: string | null = null;
    this.route.params.subscribe(params => {
      requestedEmpId = params['id'] || null;
    });
    
    // Security check - ensure we're not trying to access unauthorized data
    // If URL parameter exists but user isn't admin and parameter doesn't match their ID
    if (requestedEmpId && !this.isAdminUser && requestedEmpId !== employeeId) {
      this.messageService.errorMsg('Unauthorized: You can only view your own roster data');
      console.error('Security warning: Attempted unauthorized roster access');
      // Log security incident
      this.logSecurityIncident(employeeId || 'unknown', requestedEmpId);
      // Reset to employee's own data
      requestedEmpId = employeeId;
    }
    
    if (this.isAdminUser) {
      // Admin users can see all roster data
      this.employeeService.getRosters().subscribe({
        next: (res: any) => {
          this.rowData = res;
          if (localStorage.getItem('swap') == 'swap') {
            this.messageService.successMsg('Employee Roster successfully swap..');
            localStorage.setItem('swap', '');
          }
        },
        error: (err) => {
          console.error('Error fetching roster data:', err);
          this.messageService.errorMsg('Unable to retrieve roster data. Please try again later.');
        }
      });
    } else {
      // Regular employees can only see their own roster data
      if (employeeId) {
        this.employeeService.getEmpDetailsById(employeeId).subscribe({
          next: (res) => {
            console.log('Received roster data:', res);
            
            // Handle both array and single object responses
            if (Array.isArray(res)) {
              // If it's an array, use it directly
              this.rowData = res;
            } else if (res && typeof res === 'object') {
              // If it's a single object, convert it to an array
              this.rowData = [res];
            } else {
              // If it's neither an array nor an object
              this.rowData = [];
              console.error('Unexpected response format:', res);
            }
            
            if (this.rowData.length === 0) {
              this.messageService.infoMsg('No roster data available for your employee ID.');
            }
          },
          error: (err) => {
            // Check if it's an authorization error
            if (typeof err === 'string' && err.includes('Unauthorized')) {
              this.messageService.errorMsg(err);
              // Log security incident
              this.logSecurityIncident(employeeId, requestedEmpId || 'unknown');
            } else {
              console.error('Error fetching employee roster data:', err);
              this.messageService.errorMsg('Unable to retrieve roster data. Please try again later.');
            }
          }
        });
      } else {
        console.error('No employee ID found in localStorage');
        this.messageService.errorMsg('Unable to retrieve employee data. Please log in again.');
      }
    }
  }
  
  // Method to log security incidents for auditing
  private logSecurityIncident(userId: string, targetId: string) {
    const incident = {
      timestamp: new Date().toISOString(),
      userId: userId,
      targetId: targetId,
      action: 'unauthorized_roster_access_attempt',
      userIP: '0.0.0.0' // In a real implementation, you'd get the user's IP
    };
    
    // Log to application logs for security auditing
    this.employeeService.insertApplicationLog(incident).subscribe({
      next: () => console.log('Security incident logged'),
      error: (err) => console.error('Failed to log security incident:', err)
    });
  }

  // Method to open the swap roster dialog
  openSwapRosterDialog(): void {
    // Check if we have roster data to swap
    if (this.rowData && this.rowData.length > 0) {
      // Get the first employee data (could be enhanced to use a selection model)
      const selectedRow = this.rowData[0];
      
      // Open the dialog with the selected employee data
      const dialogRef = this.dialog.open(EmployeeSwapDialogComponent, {
        width: '600px',
        data: { employee: selectedRow }
      });

      // Handle dialog close
      dialogRef.afterClosed().subscribe((result: any) => {
        // Reload data after dialog closes if swap was successful
        if (result) {
          this.loadData();
        }
      });
    } else {
      this.messageService.infoMsg('No roster data available to swap.');
    }
  }
}
