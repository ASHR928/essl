import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmployeeSwapDialogComponent } from './employee-swap-dialog.component';

describe('EmployeeSwapDialogComponent', () => {
  let component: EmployeeSwapDialogComponent;
  let fixture: ComponentFixture<EmployeeSwapDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeSwapDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EmployeeSwapDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
