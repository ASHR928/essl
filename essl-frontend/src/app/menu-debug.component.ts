import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardMenuService } from './_Services/dashboard-menu.service';
import { MaterialModule } from './_Material/material/material.module';

@Component({
  selector: 'app-menu-debug',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  template: `
    <div class="debug-container">
      <h3>Menu Debug Information</h3>
      
      <div class="section">
        <h4>Current User Type: {{userType}}</h4>
      </div>
      
      <div class="section">
        <h4>Menu Items JSON:</h4>
        <pre>{{menuJson}}</pre>
      </div>

      <div class="section">
        <h4>Filtered Menu Items (Admin Type 3):</h4>
        <div *ngFor="let item of filteredItems" class="menu-item">
          <strong>{{item.name}}</strong> (ID: {{item.id}}, Type: {{item.loginType}})
        </div>
      </div>
    </div>
  `,
  styles: [`
    .debug-container {
      padding: 20px;
      background-color: #f5f5f5;
      border: 1px solid #ddd;
      margin: 20px;
    }
    .section {
      margin-bottom: 20px;
    }
    pre {
      background-color: #eee;
      padding: 10px;
      overflow: auto;
      max-height: 200px;
    }
    .menu-item {
      padding: 5px;
      margin: 5px 0;
      background-color: #e0e0e0;
    }
  `]
})
export class MenuDebugComponent implements OnInit {
  userType: string = 'Unknown';
  menuJson: string = 'Loading...';
  filteredItems: any[] = [];

  constructor(private dashboardMenuService: DashboardMenuService) {}

  ngOnInit() {
    // Get current user type from localStorage
    const userType = localStorage.getItem('userType');
    this.userType = userType || 'Not set';

    // Load menu items
    this.dashboardMenuService.getDashboardMenuList().subscribe({
      next: (data: any) => {
        // Format JSON for display
        this.menuJson = JSON.stringify(data, null, 2).substring(0, 500) + '...';
        
        // Filter items for admin (type 3)
        this.filteredItems = data.filter((item: any) => String(item.loginType) === String('3'));
        
        console.log('Debug - User Type:', this.userType);
        console.log('Debug - All Menu Items:', data);
        console.log('Debug - Filtered Items (Type 3):', this.filteredItems);
      },
      error: (error) => {
        console.error('Error loading menu:', error);
        this.menuJson = 'Error: ' + JSON.stringify(error);
      }
    });
  }
}
