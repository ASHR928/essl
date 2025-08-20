import { Component } from '@angular/core';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridApi, IFilterComp } from 'ag-grid-community';
import { AttendancepunchlogService } from '../../_Services/attendancepunchlog.service';
import { MaterialModule } from '../../_Material/material/material.module';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { delay } from 'rxjs/operators';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';


@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [
        AgGridAngular, 
        MaterialModule, 
        MatProgressBarModule,
        ReactiveFormsModule,
        CommonModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatSelectModule
    ],
    templateUrl: './reports.component.html',
    styleUrl: './reports.component.scss'
})
export class ReportsComponent {
  // Form group for advanced filters
  filterForm: FormGroup;
  
  // Department options for dropdown
  departments: string[] = [];
  
  // Original unfiltered data
  originalRowData: any[] = [];

  colDefs: any[] = [
    { field: 'EmployeeCode', headerName: 'Employee Code', width: 150, filter: 'agTextColumnFilter' },
    { field: 'EmployeeName', headerName: 'Employee Name', width: 150, filter: 'agTextColumnFilter' },
    { field: 'Department', headerName: 'Department', width: 150, filter: 'agTextColumnFilter' },
    { field: 'AttendanceDate', headerName: 'Attendance Date', width: 150 },
    { field: 'EmployeeId', headerName: 'Employee ID', filter: 'agTextColumnFilter', width: 120 },
    { field: 'InTime', headerName: 'In Time', width: 120 },
    { field: 'OutTime', headerName: 'Out Time', width: 120 },
    { field: 'Duration', headerName: 'Duration', width: 120 },
    { field: 'LateBy', headerName: 'Late By', width: 120 },
    { field: 'EarlyBy', headerName: 'Early By', width: 120 },
    { field: 'PunchRecords', headerName: 'Punch Records', filter: 'agTextColumnFilter', width: 150 },
    { field: 'ShiftId', headerName: 'Shift ID', filter: 'agTextColumnFilter', width: 120 },
    { field: 'Status', headerName: 'Status', filter: 'agTextColumnFilter', width: 120, cellRenderer: (params: any) => this.statusCellRenderer(params) }
  ];

  rowData: any[] = [];
  gridApi!: GridApi;
  searchQuery: string = '';
  loading: boolean = true;
  progressValue: number = 0; // Progress value for the buffer loader
  bufferValue: number = 10
  allrows = true;

  queryParams = { /* Add your query parameters here */ };

  constructor(
    private attendanceLogService: AttendancepunchlogService,
    private fb: FormBuilder
  ) {
    // Initialize form with date range and department filter
    this.filterForm = this.fb.group({
      startDate: [null],
      endDate: [null],
      department: [''],
    });
  }

  ngOnInit(): void {
    this.loadAttendanceLogs();
    this.simulateProgress();
    
    // Subscribe to form value changes for filtering
    this.filterForm.valueChanges.subscribe(values => {
      this.applyAdvancedFilters();
    });
  }

  simulateProgress(): void {
    const interval = setInterval(() => {
      if (this.loading) {
        // Increase progressValue by 5 and loop around at 100%
        this.progressValue = (this.progressValue + 5) % 100;
        // Set bufferValue slightly ahead of progressValue
        this.bufferValue = this.progressValue + 10;
      } else {
        clearInterval(interval);
      }
    }, 100);
  }


  private loadAttendanceLogs(): void {
    this.loading = true;
    this.attendanceLogService.getAllAttendanceLogs().pipe(delay(3000)).subscribe({
      next: (data) => {
        // Ensure data is an array
        if (Array.isArray(data)) {
          // Store original data for filtering
          this.originalRowData = data;
          this.rowData = data;
          // Extract unique departments for filter dropdown
          this.extractDepartments();
        } else {
          // If data is not an array, wrap it in an array
          this.originalRowData = data ? [data] : [];
          this.rowData = [...this.originalRowData];
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading attendance logs:', error);
        this.loading = false;
      }
    });
  }
  
  /**
   * Extract unique departments from data for dropdown filter
   */
  private extractDepartments(): void {
    // Get unique department values
    const uniqueDepartments = new Set<string>();
    
    this.originalRowData.forEach(row => {
      if (row.Department && typeof row.Department === 'string') {
        uniqueDepartments.add(row.Department);
      }
    });
    
    // Convert Set to array and sort alphabetically
    this.departments = Array.from(uniqueDepartments).sort();
  }
  
  /**
   * Apply date range and department filters to the data
   */
  applyAdvancedFilters(): void {
    if (!this.originalRowData.length) return;
    
    const filters = this.filterForm.value;
    const startDate = filters.startDate ? new Date(filters.startDate) : null;
    const endDate = filters.endDate ? new Date(filters.endDate) : null;
    const department = filters.department;
    
    // Reset to original data before applying filters
    let filteredData = [...this.originalRowData];
    
    // Apply department filter if selected
    if (department) {
      filteredData = filteredData.filter(row => row.Department === department);
    }
    
    // Apply date range filter if dates are selected
    if (startDate || endDate) {
      filteredData = filteredData.filter(row => {
        // Convert attendance date string to Date object for comparison
        const rowDate = new Date(row.AttendanceDate);
        
        // Check if date is valid before comparing
        if (isNaN(rowDate.getTime())) return true;
        
        // Apply start date filter
        if (startDate && rowDate < startDate) return false;
        
        // Apply end date filter
        if (endDate && rowDate > endDate) return false;
        
        return true;
      });
    }
    
    // Update grid with filtered data
    this.rowData = filteredData;
    
    // Refresh the grid to show filtered data
    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', filteredData);
    }
  }
  
  /**
   * Reset filters to default values
   */
  resetFilters(): void {
    this.filterForm.reset({
      startDate: null,
      endDate: null,
      department: ''
    });
    
    // Reset grid to original data
    this.rowData = [...this.originalRowData];
    if (this.gridApi) {
      this.gridApi.setGridOption('rowData', this.originalRowData);
    }
  }
  //Search Filter Logic
  onFilterChange(value: string): void {
    if (value.length >= 3) {
      this.applyFilter(value);
    } else {
      this.clearFilter();
    }
  }

  applyFilter(value: string): void {
    if (this.gridApi) {
      this.gridApi.setGridOption('quickFilterText', value);

    }
  }

  clearFilter(): void {
    if (this.gridApi) {
      this.gridApi.setGridOption('quickFilterText', '');
    }
  }

  onGridReady(params: { api: GridApi }): void {
    this.gridApi = params.api;
  }
  
  // Cell renderer for status column to highlight present and halfpresent status
  statusCellRenderer(params: any): string {
    const status = params.value;
    
    // Check if status is halfpresent
    if (this.isHalfPresentStatus(status)) {
      // Light orange background for halfpresent
      return `<span style="background-color: #ffd699; padding: 2px 5px; border-radius: 3px; display: block; text-align: center;">${status}</span>`;
    } 
    // Check if status is present (1, 2, or 'present')
    else if (this.isPresentStatus(status)) {
      // Light green background for present
      return `<span style="background-color: #c8fac8; padding: 2px 5px; border-radius: 3px; display: block; text-align: center;">${status}</span>`;
    }
    
    return status;
  }
  
  // Helper method to check if a status value indicates 'present' or '½Present'
  private isPresentStatus(status: any): boolean {
    if (typeof status === 'string') {
      const statusStr = String(status).trim();
      // Check for various forms of present status
      return statusStr === '1' || statusStr === '2' || 
             statusStr.toLowerCase() === 'present' || 
             statusStr.includes('½Present') || statusStr.includes('1/2Present') || 
             statusStr.toLowerCase().includes('halfpresent');
    } else if (typeof status === 'number') {
      return status === 1 || status === 2;
    }
    return false;
  }
  
  // Helper method to determine if status is specifically half present
  private isHalfPresentStatus(status: any): boolean {
    if (typeof status === 'string') {
      const statusStr = String(status).trim();
      // Check for various forms of half present status
      return statusStr.includes('½Present') || statusStr.includes('1/2Present') || 
             statusStr.toLowerCase().includes('halfpresent');
    }
    return false;
  }
  downloadPDF(): void {
    let filteredData: any[] = [];
    this.gridApi.forEachNodeAfterFilterAndSort((node) => {
      filteredData.push(node.data);
    });

    const doc = new jsPDF({
      orientation: 'landscape', // Landscape mode for more columns
      format: 'a4'              // A4 paper size
    });

    doc.text('Daily Attendance Report', 14, 10);

    // Build headers and rows based on colDefs
    const headers = this.colDefs.map(col => col.headerName);
    const rows = filteredData.map(row =>
      this.colDefs.map(col => row[col.field] || 'N/A')
    );
    
    // Get the index of the Status column for highlighting
    const statusColumnIndex = this.colDefs.findIndex(col => col.field === 'Status');
    
    // Process rows to add highlighting information directly
    const processedRows = rows.map(row => {
      // Get the status value from the row (at statusColumnIndex)
      const statusValue = row[statusColumnIndex];
      
      // Log for debugging
      console.log('Processing row with status:', statusValue);
      
      // Return the row with its data and style information
      return row;
    });
    
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 20,
      styles: {
        fontSize: 8, // Reduce font size to fit more data
        cellPadding: 2
      },
      columnStyles: {
        0: { cellWidth: 20 },  // EmployeeCode
        1: { cellWidth: 20 },  // EmployeeName
        2: { cellWidth: 20 },  // AttendanceDate
        3: { cellWidth: 20 },  // EmployeeId
        4: { cellWidth: 20 },  // InTime
        5: { cellWidth: 20 },  // OutTime
        6: { cellWidth: 20 },  // Duration
        7: { cellWidth: 10 },  // LateBy
        8: { cellWidth: 10 },  // EarlyBy
        9: { cellWidth: 60 },  // PunchRecords (Increased Width)
        10: { cellWidth: 10 }, // ShiftId
        11: { cellWidth: 20 }  // Status
      },
      didParseCell: function(data) {
        // Increase width and reduce font size for PunchRecords column
        if (data.column.index === 9) { 
          data.cell.styles.cellWidth = 60;
          data.cell.styles.fontSize = 7;
        }
        
        // Highlight entire row if Status is ½Present or Present
        if (data.section === 'body') {
          // Safely access the row data
          if (data.row && data.row.raw) {
            // Get the status value from the array at the status column index
            const rowData = data.row.raw as string[];
            if (rowData && statusColumnIndex >= 0 && statusColumnIndex < rowData.length) {
              const statusValue = String(rowData[statusColumnIndex] || '');
              
              // Log the exact status value for debugging
              console.log('PDF row status value:', JSON.stringify(statusValue));
              
              // DIRECT STRING COMPARISON - Check for exact ½Present string
              if (statusValue.includes('½Present')) {
                console.log('MATCH FOUND: ½Present');
                // Highlight with light orange background
                data.cell.styles.fillColor = [255, 214, 153]; // Light orange color (#ffd699)
              } 
              // Check for other present statuses
              else if (
                statusValue === '1' || 
                statusValue === '2' || 
                statusValue.toLowerCase() === 'present'
              ) {
                // Highlight with light green background
                data.cell.styles.fillColor = [200, 250, 200]; // Light green color (#c8fac8)
              }
            }
          }
        }
      }
    });
    
    doc.save('Attendance_Report.pdf');
  }
  
  
}
