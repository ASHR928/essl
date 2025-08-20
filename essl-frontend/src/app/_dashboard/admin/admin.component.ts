import { Component } from '@angular/core';
import { CommonGridComponent } from '../../_Common/common-grid/common-grid.component';
import { ServicesModule } from '../../_Modules/services/services.module';
import { ButtonsComponent } from '../../_Common/buttons/buttons.component';
import { ButtonService } from '../../_Resolver/button.service';
import { CurrencyPipe } from '@angular/common';
import { EmployeeService } from '../../_Services/employee.service';

@Component({
    selector: 'app-admin',
    imports: [
        CommonGridComponent,
        ServicesModule,
        ButtonsComponent,
        CurrencyPipe
    ],
    templateUrl: './admin.component.html',
    styleUrl: './admin.component.scss'
})
export class AdminComponent {

  teamCount: any
  deptCount: any
  empCount: any
  // rowData: any[] = [];
  rowData: any = [
    {
      EmployeeName: "EMP001",
      EmployementType: "Full-time",
      ContactNo: "9885736726",
      Email: 'divatea26@yahoo.com', // August 1, 2024
      Team: 'sdsds',
      Department: 'Demoo test'
    }
    // ... more rows
  ];

  allrows = {
    EmployeeName: "",
    EmployementType: '',
    ContactNo: '',
    Email: '',
    Team: '',
    Department: ""
  };

  colDefs: any[] = [
    { field: 'EmployeeName', headerName: 'Employee Name', filter: 'text', width: 180 },
    { field: "EmployementType", headerName: 'Employment Type', filter: 'text', width: 180 },
    { field: 'ContactNo', headerName: 'Contact', filter: 'text', width: 120 },
    { field: 'Email', headerName: 'Email', filter: 'text', width: 180 },
    { field: 'Team', headerName: 'Team Name', filter: 'text', width: 170 },
    { field: 'Department', headerName: 'Department', filter: 'text', width: 180 },
    // { field: 'Action', cellRenderer: ButtonsComponent, width: 80, cellStyle: { 'text-align': 'center' } }
  ];

  constructor(private buttonService: ButtonService, private employeeService:EmployeeService) {}

  ngOnInit(): void {
    this.employeeService.getDeptCount().subscribe((data: any) => {
      this.deptCount = data.totalDepartments
    })

    this.employeeService.getTeamCount().subscribe((data: any) => {
      this.teamCount = data.totalUniqueTeams
    })
    this.employeeService.getEmployees().subscribe((data: any) => {
      this.empCount = data.length;
    })

    this.buttonService.isButtonVisible = {delete: true, edit: false, view: false, calendar: false};
  }
}
