const AttendanceLog = require('../attendance-logs/attendance-logs');
const db = require('../../sequelizeconn')
var Sequelize = require("sequelize");

 // Ensure this points to your database connection

exports.getAllAttendanceLogs = async (req, res) => {
  try {
    console.log("API Hit: /api/attendance-logs");
    
    const query = `
      SELECT 
      
        a.AttendanceLogId, 
        a.AttendanceDate, 
        a.EmployeeId, 
        a.InTime, 
        a.OutTime, 
        a.Duration, 
        a.PunchRecords,
        a.LateBy, 
        a.EarlyBy, 
        a.ShiftId,
        a.Status, 
        e.EmployeeCode, 
        e.EmployeeName,
        d.DepartmentFName AS Department
      FROM AttendanceLogs AS a
      INNER JOIN employees AS e ON a.EmployeeId = e.EmployeeId
      LEFT JOIN Departments AS d ON e.DepartmentId = d.DepartmentId 
    `;

    const attendanceLogs = await db.query(query, {
      type: Sequelize.QueryTypes.SELECT,
    });

    if (!attendanceLogs || attendanceLogs.length === 0) {
      console.log("No Attendance Logs Found");
      return res.status(404).json({ message: "No attendance logs found" });
    }

    console.log("Fetched Attendance Logs:", attendanceLogs.length);
    res.json(attendanceLogs);
  } catch (error) {
    console.error("Error fetching logs:", error);
    res.status(500).json({ message: error.message });
  }
};



// Get a specific attendance log by ID
exports.getAttendanceLogById = async (req, res) => {
  try {
    const { empId } = req.params;
    const attendanceLog = await AttendanceLog.findAll({ where: { EmployeeId: empId } });

    if (attendanceLog) {
      res.json(attendanceLog);
    } else {
      res.status(404).json({ message: 'AttendanceLog not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get a specific attendance log joining two tables
exports.getAttendanceLogByEmployeeCode = async (req, res) => {
  console.log('Fetching attendance logs for employee:', req.params);
  try {
    const { empId } = req.params;

    // Handle the case where empId might be invalid
    if (!empId) {
      console.warn('No employee ID provided in request');
      return res.status(200).json([]);
    }

    // First check if the employee exists
    const checkEmployeeQuery = `SELECT EmployeeId FROM employees WHERE EmployeeCode = :empId`;
    const employeeCheck = await db.query(checkEmployeeQuery, {
      replacements: { empId },
      type: Sequelize.QueryTypes.SELECT,
    }).catch(err => {
      console.error('Error checking employee existence:', err);
      return [];
    });

    // If employee doesn't exist, return empty array
    if (!employeeCheck || employeeCheck.length === 0) {
      console.log(`Employee with ID ${empId} not found in database`);
      return res.status(200).json([]);
    }

    // Get the employee ID from the result
    const employeeId = employeeCheck[0].EmployeeId;
    console.log(`Found employee with internal ID ${employeeId}`);
    
    // Modified query to get ALL attendance logs for this employee
    // Using a direct query to get attendance data by employee ID instead of code
    const query = `
      SELECT 
        al.Status, 
        al.AttendanceDate, 
        e.EmployeeCode, 
        e.EmployeeName
      FROM 
        AttendanceLogs al
      JOIN 
        employees e ON al.EmployeeId = e.EmployeeId
      WHERE 
        al.EmployeeId = :employeeId
      ORDER BY 
        al.AttendanceDate DESC
    `;
    
    console.log(`Executing attendance log query for employee ID ${employeeId}`);

    const attendanceLog = await db.query(query, {
      replacements: { employeeId },
      type: Sequelize.QueryTypes.SELECT,
    }).catch(err => {
      console.error('Error executing attendance log query:', err);
      return [];
    });
    
    // Log the found records for debugging
    console.log(`Found ${attendanceLog.length} attendance logs`);
    if (attendanceLog.length > 0) {
      console.log('Sample status values:', attendanceLog.slice(0, 5).map(log => log.Status));
    }

    // Filter out null entries and ensure we have valid data
    const validLogs = attendanceLog.filter(log => log && log.Status && log.AttendanceDate);
    console.log(`Found ${validLogs.length} valid attendance logs for employee ID: ${empId}`);
    
    // Always return 200 OK with either the logs array or an empty array
    return res.status(200).json(validLogs);
  } catch (error) {
    console.error('Error processing attendance logs request:', error);
    // Return empty array instead of 500 error to maintain calendar functionality
    return res.status(200).json([]);
  }
};

exports.createAttendanceLog = async (req, res) => {
  try {
    const newAttendanceLog = await AttendanceLog.create(req.body);
    res.status(201).json(newAttendanceLog);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.updateAttendanceLog = async (req, res) => {
  try {
    const { empId } = req.params;

    const query = `SELECT EmployeeId
          from Employees where EmployeeCode = :empId;`

    const EmpID = await db.query(query, {
      replacements: { empId },
      type: Sequelize.QueryTypes.SELECT,
    });

    const employeeId = EmpID[0].EmployeeId;

    let result = null

    const update_query = `update AttendanceLogs set Status = '${req.body.Status}' where EmployeeId = '${employeeId}' and 
          [AttendanceDate] =  '${req.body.AttendanceDate}';`
    result = await db.query(update_query);

    if (result[1] == 0) {
      const insert_query = `insert into AttendanceLogs(Status,EmployeeId,AttendanceDate,Duration,LateBy,EarlyBy,IsOnLeave,WeeklyOff,Holiday,PunchRecords,ShiftId,Present,Absent,StatusCode,IsonSpecialOff,OverTime,OverTimeE,MissedOutPunch) values
            ('${req.body.Status}','${employeeId}','${req.body.AttendanceDate}',540,0,0,0,0,0,'InOut',1,1,0,'P',0,0,0,0)`


      result = await db.query(insert_query);

    }

    const val = res.json(result);
    return val;

    // const [updated] = await AttendanceLog.update(req.body, {
    //   where: {
    //     EmployeeId: EmpID[0].EmployeeId,
    //     AttendanceDate: req.body.AttendanceDate
    //   }
    // });
    // if (updated) {
    //   const updatedAttendanceLog = await AttendanceLog.findOne({ where: { EmployeeId: EmpID[0].EmployeeId } });
    //   res.json(updatedAttendanceLog);
    // } else {
    //   res.status(404).json({ message: 'AttendanceLog not found' });
    // }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update an attendance log
exports.updateAttendanceLog_test = async (req, res) => {
  try {
    //const attendanceDate = new Date(req.body.AttendanceDatenceDateString);

    const { empId } = req.params;
    const query = `SELECT EmployeeId
          from Employees where EmployeeCode = :empId;`
    // const date = new Date(req.body.AttendanceDate);
    const EmpID = await db.query(query, {
      replacements: { empId },
      type: Sequelize.QueryTypes.SELECT,
    });

    const [updated] = await AttendanceLog.update(req.body, {
      where: {
        EmployeeId: EmpID[0].EmployeeId,
        AttendanceDate: req.body.AttendanceDate
      }
    });
    
    if (updated) {
      const updatedAttendanceLog = await AttendanceLog.findOne({ where: { EmployeeId: EmpID[0].EmployeeId } });
      res.json(updatedAttendanceLog);
    } else {
      res.status(404).json({ message: 'AttendanceLog not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
