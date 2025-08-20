import { Component, OnInit, ViewChild } from '@angular/core';
import { FullCalendarComponent, FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventClickArg, EventApi, CalendarApi, DatesSetArg } from '@fullcalendar/core';
import interactionPlugin from '@fullcalendar/interaction';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import { EventInput } from '@fullcalendar/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { CalendarComponent } from '../../_Popup/calendar/calendar.component';
import { CommonService } from '../../_Resolver/common.service';
import { EmployeeService } from '../../_Services/employee.service';
import { CommonModule, DatePipe } from '@angular/common';
import { Day } from '../../enum/dayEnum';
import { ActivatedRoute, Router } from '@angular/router';
import { MaterialModule } from '../../_Material/material/material.module';


@Component({
    selector: 'fullscreen',
    imports: [
        FullCalendarModule,
        CommonModule,
        MaterialModule,
        DatePipe
    ],
    providers: [DatePipe],
    templateUrl: './fullscreen.component.html',
    styleUrl: './fullscreen.component.scss'
})
export class FullscreenComponent implements OnInit {
  @ViewChild('fullCalendar') calendarComponent!: FullCalendarComponent;
  showCalendar = false;
  working_days: number = 0;
  param = '';
  eventGuid = 0;
  globalEventId = '0';
  leave: any[] = [];
  TODAY_STR = new Date().toISOString().replace(/T.*$/, ''); // YYYY-MM-DD of today

  INITIAL_EVENTS: EventInput[] = [
  ];
  calendarVisible = true;
  calendarApi?: CalendarApi;
  previousAttendanceType: any;
  previousAttendance: number = 0;
  attendanceCalculation: any = {
    'WO': 1,
    '½Present': 0.5,
    'Present': 1,
    'Absent': 0,
    'SW': -2,
    'NCNS': -4,
    'Casual Leave': -1,
    'Sick Leave': -1,
    'OT': 2
  }
  dialogRef: any;
  calendarOptions: CalendarOptions = {
    plugins: [
      interactionPlugin,
      dayGridPlugin,
      timeGridPlugin,
      listPlugin,
    ],
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
    },
    initialView: 'dayGridMonth',
    initialEvents: this.INITIAL_EVENTS,
    weekends: true,
    editable: true,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: true,
    datesSet: this.handleDatesSet.bind(this),
    // select: this.handleDateSelect.bind(this),
    eventClick: this.handleEventClick.bind(this),
    eventsSet: this.handleEvents.bind(this)
  };
  heightWidth = { height: 'auto', width: 'auto' };

  constructor(public dialog: MatDialog, private commonService: CommonService, private employeeSerive: EmployeeService,
    private datePipe: DatePipe, private route: ActivatedRoute, private router: Router
  ) {

  }
  ngOnInit(): void {
    console.log(this.commonService.isEdit)
    if (this.commonService.isEdit != 'true') {
      console.log(this.commonService.commonData)
      let empId = this.commonService.commonData.EmployeeCode;
      let attendanceLogs: any = [];
      // Fetch attendance logs by employee ID
      this.employeeSerive.getAttendanceLogsByEmpId(empId).subscribe((data: any) => {
        console.log('Raw attendance data received:', data);
        
        // Fix how we process the attendance logs data - ensure we're handling the API response correctly
        if (!data) {
          attendanceLogs = [];
          console.log('No attendance data received, using empty array');
        } else {
          // The backend returns an array of attendance logs directly
          attendanceLogs = data;
          console.log(`Processed ${attendanceLogs.length} attendance logs:`, attendanceLogs);
        }

        // Process each attendance log entry and add to calendar events
        if (attendanceLogs && attendanceLogs.length > 0) {
          console.log(`Processing ${attendanceLogs.length} attendance log entries`);
          
          // Create a map to track dates we've already processed
          const processedDates = new Map();
          
          // Process all attendance logs
          attendanceLogs.forEach((row: any) => {
            // Make sure the row has the required fields
            if (row && row.Status && row.AttendanceDate) {
              // Extract date part (without time) for comparison
              const datePart = row.AttendanceDate.split('T')[0];
              
              // Log each attendance record for debugging
              console.log(`Processing attendance log: ${datePart} - Status: ${row.Status}`);
              
              // Add to calendar events if we haven't processed this date yet
              if (!processedDates.has(datePart)) {
                processedDates.set(datePart, true);
                this.INITIAL_EVENTS.push(this.transformAttendanceLog(row));
                
                // Handle attendance calculation
                const status = row.Status.trim();
                const calculation = this.attendanceCalculation[status] !== undefined ? 
                  this.attendanceCalculation[status] : 0;
                
                this.working_days += Number(calculation);
                console.log(`Added event for date ${datePart} with status ${status}, calculation: ${calculation}`);
              }
            }
          });
          
          console.log(`Added ${this.INITIAL_EVENTS.length} events to calendar`);
        } else {
          console.log('No valid attendance logs to process');
        }

        // Call getEmpDetailsById only after processing attendance logs
        this.employeeSerive.getEmpDetailsById(empId).subscribe((empData: any) => {
          console.log('Employee data received:', empData);
          
          // Define variables outside the if block to be accessible throughout the function
          let weekOff1 = 'Sunday';
          let weekOff2 = '';
          const year = this.TODAY_STR.substring(0, 4);
          const month = this.TODAY_STR.substring(5, 7);
          
          // Check if empData exists and has at least one item
          if (empData && Array.isArray(empData) && empData.length > 0) {
            weekOff1 = empData[0].Weekly_Off1 || 'Sunday';
            weekOff2 = empData[0].Weekly_Off2 || '';
            console.log('Using employee weekly offs:', weekOff1, weekOff2);
          } else {
            console.warn('No roster data found for employee ID:', empId);
            console.log('Using default weekly offs: Sunday');
          }

          // Calculate weekly offs for the given month and year
          const weeklyOffs = this.getWeekOff(year, month, weekOff1, weekOff2);
          
          // Ensure attendanceLogs is always treated as an array
          const logsArray = Array.isArray(attendanceLogs) ? attendanceLogs : [];
          
          // Iterate through each calculated weekly off
          weeklyOffs.forEach((day) => {
            // Safely check if this day already exists in the attendance logs
            const existingLog = logsArray.find(
              (log: any) => log && log.AttendanceDate && log.AttendanceDate.split('T')[0] === day
            );

            if (!existingLog) {
              this.working_days += 1;
              this.INITIAL_EVENTS.push(this.transformAttendanceLog({
                Status: 'WO',
                AttendanceDate: day
              }));
            }
          });

          // Update calendar options to include initial events
          this.calendarOptions = {
            ...this.calendarOptions,
            initialEvents: [...this.INITIAL_EVENTS]
          };

          this.showCalendar = true;
        });

      }, (error) => {
        // Handle error if getAttendanceLogsByEmpId fails
        console.error('Error fetching attendance logs:', error);
      });
    }
  }

  // Method to handle date range changes
  handleDatesSet(dateInfo: DatesSetArg) {
    console.log('Visible dates changed:');
    console.log('Start:', dateInfo.view.currentStart.toISOString());
    console.log('End:', dateInfo.view.currentEnd.toISOString());
  }

  getWeekOff(
    year: any,
    month: any,
    weekoff1: string,
    weekoff2: string
  ) {
    // Convert day names to numeric values using the enum if they match enum keys
    // Otherwise default to Sunday (0) for weekoff1 and -1 (no weekoff2) for weekoff2
    const weekoffDay1 = Object.keys(Day).includes(weekoff1) ? Day[weekoff1 as keyof typeof Day] : Day.Sunday;
    const weekoffDay2 = Object.keys(Day).includes(weekoff2) ? Day[weekoff2 as keyof typeof Day] : -1;

    const dates: string[] = [];

    const startDate = new Date(year, month - 1, 1); // First day of the month
    const endDate = new Date(year, month, 0); // Last day of the month

      // Iterate through each day of the month
    for (let date = startDate; date <= endDate; date = new Date(date.getTime() + 24 * 60 * 60 * 1000)) {
      const day = date.getUTCDay(); // Use UTC day to avoid time zone issues
      // console.log(`Checking date: ${date.toISOString().split('T')[0]}, Day: ${day}`); // Debugging output
      
      // Check if the current day matches weekoffDay1 or a valid weekoffDay2
      if (day === weekoffDay1 || (weekoffDay2 !== -1 && day === weekoffDay2)) {
        // Format the date as YYYY-MM-DD
        const formattedDate = date.toISOString().split('T')[0];
        dates.push(formattedDate);
      }
    }

    return dates;
  }


  transformAttendanceLog(attendanceLog: any) {
    return {
      id: this.createEventId(),
      title: attendanceLog.Status,
      backgroundColor: this.backgroundColorChange(attendanceLog.Status.trim()),
      start: attendanceLog.AttendanceDate.split('T')[0] // Extracting the date part
    };
  }

  createEventId() {
    return String(this.eventGuid++);
  }

  handleCalendarToggle() {
    this.calendarVisible = !this.calendarVisible;
  }

  handleWeekendsToggle() {
    const { calendarOptions } = this;
    calendarOptions.weekends = !calendarOptions.weekends;
  }

  // handleDateSelect(selectInfo: DateSelectArg) {
  //   this.openPopup();
  // }
  // handleDateSelect(selectInfo: DateSelectArg) {
  //   const title = prompt('Please enter a new title for your event');
  //   this.calendarApi = selectInfo.view.calendar;
  //   console.log(this.calendarApi);
  //   this.calendarApi.unselect(); // clear date selection

  //   if (title) {
  //     this.calendarApi.addEvent({
  //       id: this.createEventId(),
  //       title,
  //       start: selectInfo.startStr,
  //       end: selectInfo.endStr,
  //       allDay: selectInfo.allDay,
  //       mydate: null
  //     });
  //   }
  // }

  handleEventClick(clickInfo: EventClickArg) {

    const selectedEventId = clickInfo.event.id;
    this.calendarApi = clickInfo.view.calendar;
    this.globalEventId = selectedEventId;
    this.previousAttendanceType = clickInfo.event.title.trim();
    this.previousAttendance = Number(this.attendanceCalculation[clickInfo.event.title.trim()])

    if (Number(localStorage.getItem('userType')) !== 3) {
      this.openPopup(clickInfo.event.start);
    }

    // if (confirm(`Are you sure you want to delete the event '${clickInfo.event.title}'`)) {
    //   clickInfo.event.remove();
    // } else {
    //   const selectedEventId = clickInfo.event.id;
    //   this.globalEventId = selectedEventId;
    //   this.openPopup();

    //   if (this.calendarApi) {
    //     const event = this.calendarApi.getEventById(selectedEventId);

    //     if (event) {
    //       if (localStorage.getItem('leave')) {
    //         const leaveData = localStorage.getItem('leave');

    //         if (leaveData) {
    //           if (this.leave.length <= 0) {
    //             this.leave = JSON.parse(leaveData);
    //             event.setProp('title', this.leave[0].title);
    //           }
    //           this.openPopup();
    //         }
    //       }
    //     }
    //   }
    // }
  }

  handleEvents(events: EventApi[]) {
  }

  openPopup(startDate: any) {
    this.dialogRef = this.dialog.open(CalendarComponent, {
      height: this.heightWidth.height,
      width: this.heightWidth.width
    });

    this.dialogRef.afterClosed().subscribe((data: any) => {
      if (this.calendarApi) {
        let event = this.calendarApi.getEventById(this.globalEventId);

        if (event) {
          if (data != undefined) {
            event.setProp('title', data[0].title);

            this.working_days += Number(this.attendanceCalculation[data[0].title.trim()]);
            this.working_days -= this.previousAttendance;
            this.previousAttendance = this.attendanceCalculation[data[0].title.trim()]
            event.setStart(startDate);
            event.setProp('backgroundColor', this.backgroundColorChange(data[0].title));
            const formattedDate = this.datePipe.transform(startDate, 'yyyy-MM-ddTHH:mm:ss.SSS');

            let body = {
              Status: data[0].title,
              AttendanceDate: formattedDate //startDate.toISOString().split('T')[0]
            }

            let logBody = {
              employee_id: localStorage.getItem('employee_id'),
              action_screen: 'Calendar Component',
              description: 'Updated attendance type from ' + this.previousAttendanceType + ' to ' + data[0].title.trim()
            }
            this.previousAttendanceType = data[0].title.trim();

            this.employeeSerive.updateLeaveInAttendanceLog(this.commonService.commonData.Emp_ID, body).subscribe((data) => {
              this.employeeSerive.insertApplicationLog(logBody).subscribe((data) => {
              })
            });
          }
        }
      }
    });
  }

  backgroundColorChange(Status: any): string {
    // Clean up status string and handle null/undefined
    const cleanStatus = Status ? Status.trim() : '';
    
    // Log the status for debugging
    console.log(`Setting color for status: '${cleanStatus}'`);
    
    // Provide specific colors for each status type
    switch(cleanStatus) {
      case 'WO':
        return '#808080'; // Grey
      case 'Present':
        return '#4CAF50'; // Green
      case 'Absent':
        return '#F44336'; // Red
      case 'NCNS':
        return '#9C27B0'; // Purple
      case '½Present':
        return '#8BC34A'; // Light Green
      case 'SW':
        return '#FFC107'; // Amber
      case 'Casual Leave':
        return '#2196F3'; // Blue
      case 'Sick Leave':
        return '#03A9F4'; // Light Blue
      case 'OT':
        return '#FF9800'; // Orange
      default:
        return '#607D8B'; // Blue Grey
    }
  }

  Back() {
    this.route.queryParams.subscribe((params: any) => {
      this.router.navigate(['/', 'dashboard', 'emplist'], { queryParams: { type: params.type, unique: params.unique } });
    });
  }
}
