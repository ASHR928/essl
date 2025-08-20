import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { EmployeeUploadService } from '../_Services/employee-upload.service';
import { ToastrService } from 'ngx-toastr';
import { FileUploadComponent } from '../_Common/file-upload/file-upload.component';
import { MaterialModule } from '../_Material/material/material.module';
import { ServicesModule } from '../_Modules/services/services.module';
import { CommonGridComponent } from '../_Common/common-grid/common-grid.component';
import { NgxFileDropEntry } from 'ngx-file-drop';
import { Router } from '@angular/router';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'app-employee-upload',
  templateUrl: './employee-upload.component.html',
  styleUrls: ['./employee-upload.component.scss'],
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    HttpClientModule,
    FileUploadComponent,
    MaterialModule,
    ServicesModule,
    CommonGridComponent
  ]
})
export class EmployeeUploadComponent implements OnInit {
  selectedFile: File | null = null;
  isUploading: boolean = false;
  fileError: string | null = null;
  uploadResults: any = null;
  uploadError: string | null = null;
  fileDetails: NgxFileDropEntry[] = [];
  employeeData: any[] = [];

  // Define column definitions for the grid
  colDefs: any[] = [
    { field: 'EmployeeId', headerName: 'Employee ID', filter: 'text', width: 120 },
    { field: 'EmployeeName', headerName: 'Employee Name', filter: 'text', width: 200 },
    { field: 'Email', headerName: 'Email', filter: 'text', width: 200 },
    { field: 'ContactNo', headerName: 'Contact No', filter: 'text', width: 150 },
    { field: 'Team', headerName: 'Team', filter: 'text', width: 150 },
    { field: 'Location', headerName: 'Location', filter: 'text', width: 150 },
    { field: 'DOJ', headerName: 'Date of Joining', filter: 'date', width: 150 },
    { field: 'DOB', headerName: 'Date of Birth', filter: 'date', width: 150 },
    { field: 'AdhaarNumber', headerName: 'Adhaar Number', filter: 'text', width: 150 }
  ];

  // Empty row template for the grid
  allrows = {
    EmployeeId: '',
    EmployeeName: '',
    Email: '',
    ContactNo: '',
    Team: '',
    Location: '',
    DOJ: '',
    DOB: '',
    AdhaarNumber: ''
  };

  constructor(
    private employeeUploadService: EmployeeUploadService,
    private toastr: ToastrService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Check if token exists before loading data
    const token = localStorage.getItem('token') || localStorage.getItem('jwt_token');
    if (!token) {
      this.toastr.error('Session not found. Please log in.', 'Authentication Error');
      this.router.navigate(['/login']);
      return;
    }
    
    this.loadEmployeeData();
  }
  
  private loadEmployeeData(): void {
    this.employeeUploadService.getAllEmployees()
      .pipe(
        catchError((error) => {
          if (error.status === 401) {
            this.toastr.error('Your session has expired. Please log in again.', 'Session Expired');
            localStorage.clear();
            this.router.navigate(['/login']);
          } else {
            this.toastr.error('Failed to load employee data. Please try again later.', 'Error');
            console.error('Error fetching employee data:', error);
          }
          return of([]);
        })
      )
      .subscribe((data: any) => {
        if (data && Array.isArray(data)) {
          this.employeeData = data;
        }
      });
  }

  getData(data: NgxFileDropEntry[]): void {
    this.fileDetails = data;
    this.fileError = null;
    this.uploadResults = null;
    this.uploadError = null;
  }

  async uploadFile(): Promise<void> {
    if (this.fileDetails.length === 0) {
      this.toastr.error('Please select a file to upload', 'Error');
      return;
    }
    
    this.isUploading = true;
    this.uploadResults = null;
    this.uploadError = null;
    
    try {
      for (const fileEntry of this.fileDetails) {
        if (fileEntry.fileEntry.isFile) {
          const file = await this.getFileFromEntry(fileEntry.fileEntry as FileSystemFileEntry);
          const formData = new FormData();
          formData.append('employeeFile', file);
          
          this.employeeUploadService.uploadEmployeeData(formData)
            .subscribe({
              next: (response: any) => {
                this.uploadResults = response;
                this.isUploading = false;
                this.toastr.success('Employee data uploaded successfully', 'Success');
                this.loadEmployeeData(); // Reload employee data after successful upload
              },
              error: (error: any) => {
                console.error('Upload error:', error);
                this.uploadError = error.error?.error || 'An error occurred during the upload';
                this.isUploading = false;
                this.toastr.error(this.uploadError ?? 'An unknown error occurred', 'Error');
              }
            });
        }
      }
    } catch (error: any) {
      this.uploadError = 'Error processing file';
      this.isUploading = false;
      this.toastr.error(this.uploadError, 'Error');
      console.error('File processing error:', error);
    }
  }
  
  private getFileFromEntry(entry: FileSystemFileEntry): Promise<File> {
    return new Promise((resolve, reject) => {
      entry.file((file: File) => resolve(file), reject);
    });
  }

  downloadTemplate(): void {
    this.employeeUploadService.downloadEmployeeTemplate()
      .subscribe({
        next: (response: any) => {
          // Extract filename from content-disposition header or use default
          let filename = 'employee_upload_template.xlsx';
          const contentDisposition = response.headers?.get('content-disposition') || '';
          const matches = /filename=([^;]+)/ig.exec(contentDisposition);
          if (matches && matches[1]) {
            filename = matches[1].replace(/["']/g, '');
          }
          
          // Create a blob from the response data
          const blob = new Blob([response.body as BlobPart ?? new Uint8Array()], { 
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
          });
          
          // Create download link and trigger click
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          link.click();
          
          // Clean up
          window.URL.revokeObjectURL(url);
          this.toastr.success('Template downloaded successfully', 'Success');
        },
        error: (error: any) => {
          console.error('Download error:', error);
          this.toastr.error('Failed to download template', 'Error');
        }
      });
  }

  // Helper methods for result statistics
  getCreatedCount(): number {
    return this.uploadResults?.results?.filter((r: any) => r.status === 'created').length || 0;
  }
  
  getUpdatedCount(): number {
    return this.uploadResults?.results?.filter((r: any) => r.status === 'updated').length || 0;
  }
  
  getErrorCount(): number {
    return this.uploadResults?.errors?.length || 0;
  }
}
