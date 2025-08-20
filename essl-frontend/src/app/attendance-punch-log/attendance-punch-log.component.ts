import { Component, OnInit } from '@angular/core';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi } from 'ag-grid-community';
import { MaterialModule } from '../_Material/material/material.module';
import { ServicesModule } from '../_Modules/services/services.module';
import { HttpModule } from '../_Http/http/http.module';
import { AttendancepunchlogService } from '../_Services/attendancepunchlog.service';
import { CommonGridComponent } from '../_Common/common-grid/common-grid.component';
import { ButtonService } from '../_Resolver/button.service';
import { CommonService } from '../_Resolver/common.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-attendance-punch-log',
    imports: [
        MaterialModule,
        AgGridAngular,
        ServicesModule,
        HttpModule,
        CommonGridComponent,
        CommonModule
    ],
    templateUrl: './attendance-punch-log.component.html',
    styleUrl: './attendance-punch-log.component.scss'
})
export class AttendancePunchLogComponent implements OnInit {
  gridApi!: GridApi;
  rowData: any = [];
  queryParams: { type: string; unique: string; empId?: string } = { type: '', unique: '' };
  allrows = {};
  colDefs: ColDef[] = [
    // { field: "PunchTimeDetailsId", headerName: 'Punch Id', width: 100 },
    { field: "EmployeeCode", headerName: 'Emp ID', width: 100, filter: true },
    { field: "EmployeeName", headerName: 'Emp Name', filter: true },
    { field: 'EmployementType', headerName: 'Employment Type' },
    { field: 'ContactNo', headerName: 'Contact No', width: 160, filter: true },
    { field: 'Team', headerName: 'Team Name', width: 170, filter: true },
    { field: 'Department', headerName: 'Department', width: 170, filter: true },
    { field: 'date', headerName: 'Date', width: 120, filter: 'agDateColumnFilter', valueGetter: params => params.data.date.substring(0, 10) },
    { field: 'hh_mm', headerName: 'Time', width: 100, filter: 'agTimeColumnFilter', valueGetter: params => params.data.date.substring(11, 16) }
  ];

  constructor(
    private attendancepunchlogService: AttendancepunchlogService,
    public buttonService: ButtonService,
    private commonService: CommonService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Enable calendar button for time and attendance module
    this.buttonService.isButtonVisible = { delete: false, edit: false, view: false, calendar: true };
    
    this.route.queryParams.subscribe((params: any) => {
      this.queryParams = { type: params.type || '', unique: params.unique || '' };
    });
    
    this.loadAttendanceData();
  }

  loadAttendanceData() {
    const role = localStorage.getItem('token');
    let data: any = {};
    // Default to empty string if no employee ID is found
    let empID = '';
    let arg = 'all'; // Default to 'all' for managers/admins

    try {
      if (role) {
        data = JSON.parse(role)[0];
        if (data && data.Role_ID == 3) {
          // For employees (role 3), set role arg and use their employee ID
          arg = data.Role_ID.toString();
          empID = data.EmployeeId || data.EmployeeCode || '';
          console.log('Employee mode - ID:', empID);
        } else if (data && (data.Role_ID == 1 || data.Role_ID == 2)) {
          // For managers/admins (roles 1/2), get all records
          arg = 'all';
          empID = ''; // Empty for all records
          console.log('Admin/Manager mode - Getting all records');
        }
      }
    } catch (e) {
      console.error('Error parsing token:', e);
    }

    // If empID is empty and we're using 'all', pass a placeholder for the API
    if (empID === '' && arg === 'all') {
      empID = 'all';
    }
    
    console.log(`Requesting attendance punch logs with arg: ${arg}, empID: ${empID}`);

    this.attendancepunchlogService.getAttendancePunchLog(arg, empID).subscribe(
      (res: any) => {
        console.log('Attendance punch log data received:', res);
        
        if (Array.isArray(res) && res.length > 0) {
          // Sort data by employee code
          res.sort((a: any, b: any) => {
            if (a.EmployeeCode < b.EmployeeCode) {
              return -1;
            } else if (a.EmployeeCode > b.EmployeeCode) {
              return 1;
            } else {
              return 0; // Equal
            }
          });
          
          this.rowData = res;
          // Update allrows for the common-grid component
          this.allrows = {};
          
          if (this.gridApi) {
            setTimeout(() => {
              // Use the correct API method for ag-grid v30+
              this.gridApi.setGridOption('rowData', this.rowData);
            }, 0);
          }
        } else {
          console.warn('No attendance records found or invalid format');
          // Create a placeholder row to inform the user
          this.rowData = [{
            EmployeeCode: 'N/A',
            EmployeeName: 'No attendance records found',
            date: new Date().toISOString().split('T')[0],
            hh_mm: '--:--',
            Team: '-',
            Department: '-'
          }];
        }
      },
      (error) => {
        console.error('Error loading attendance data:', error);
        // Create a placeholder row to inform the user about the error
        this.rowData = [{
          EmployeeCode: 'Error',
          EmployeeName: 'Unable to load attendance data. Please try again later.',
          date: new Date().toISOString().split('T')[0],
          hh_mm: '--:--',
          Team: '-',
          Department: '-'
        }];
      }
    );
  }

  onFilterChange(value: any): void {
    if (value.length >= 3) {
      this.applyFilter(value);
    } else {
      this.clearFilter();
    }
  }
  applyFilter(value: any): void {
    this.gridApi.setGridOption('quickFilterText', value)
  }

  clearFilter(): void {
    this.gridApi.setGridOption('quickFilterText', '');
  }

  onGridReady(event: any): void {
    if (event && event.api) {
      this.gridApi = event.api;
    }
  }
  
  // Navigate directly to the calendar view (for the button)
  navigateToCalendar() {
    const userType = localStorage.getItem('userType') || '';
    // When clicking the button, show calendar for all employees or current employee
    // depending on user role
    
    // Check if user is an employee (role 3) or admin/manager (roles 1 or 2)
    let role = null;
    let employeeCode = null;
    
    try {
      const tokenData = localStorage.getItem('token');
      if (tokenData) {
        const data = JSON.parse(tokenData)[0];
        role = data?.Role_ID;
        employeeCode = data?.EmployeeCode;
      }
    } catch (e) {
      console.error('Error parsing token:', e);
    }
    
    // For regular employees, only show their own calendar
    // For managers/admins, we can show a general view or prompt to select an employee
    this.queryParams = { 
      type: userType, 
      unique: '3',  // Numeric code for calendar view
      empId: role === 3 ? employeeCode : '' // Only specify empId for regular employees
    };
    
    console.log('Navigating to calendar with params:', this.queryParams);
    
    this.router.navigate(['/', 'dashboard', 'calendar'], {
      queryParams: this.queryParams
    });
  }
  
  // This method will be used to set the selected employee data for calendar view
  openPopup(data: any) {
    console.log('Row clicked in attendance-punch-log:', data);
    
    try {
      // Check if we have data and handle both direct data and nested event data formats
      // This handles data coming from ag-Grid and from the common-grid component
      const employeeData = data?.data || (data?.event?.data) || null;
      
      if (employeeData) {
        // Store the selected employee data for the calendar component to use
        this.commonService.commonData = employeeData;
        this.commonService.isEdit = 'false';
        
        // Get user type from localStorage for proper authorization in calendar view
        const userType = localStorage.getItem('userType') || '';
        
        // Update query params with employee info for calendar view
        this.queryParams = { 
          type: userType, 
          unique: '3',  // Numeric code for calendar view
          empId: employeeData.EmployeeCode
        };
        
        console.log('Navigating to calendar with params:', this.queryParams);
        console.log('Employee data for calendar:', employeeData);
        
        // Force navigation to calendar with updated parameters
        // Use setTimeout to ensure navigation happens after current call stack resolves
        setTimeout(() => {
          this.router.navigate(['/', 'dashboard', 'calendar'], {
            queryParams: this.queryParams
          });
        }, 0);
        
        return true;
      } else {
        console.error('Invalid or missing employee data in row click event');
        return false;
      }
    } catch (error) {
      console.error('Error processing row click:', error);
      return false;
    }
  }
}
