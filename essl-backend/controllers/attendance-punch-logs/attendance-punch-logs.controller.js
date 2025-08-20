const AttendanceLog = require("../attendance-logs/attendance-logs");
const db = require("../../sequelizeconn");
var Sequelize = require("sequelize");

exports.getAttendancePunchLog = async (req, res) => {
  try {
    const { arg, empID } = req.params;
    let whereClause = '';
    
    console.log('Request params:', req.params);
    console.log('Role ID:', arg, 'Employee ID:', empID);
    
    // Special handling for the 'all' empID case from frontend
    if (empID === 'all' && arg === 'all') {
      // Return all records - no where clause needed
      whereClause = '';
    } else {
      // Validate and sanitize empID to prevent SQL injection
      const sanitizedEmpID = empID ? empID.replace(/[^a-zA-Z0-9]/g, '') : '';
      
      // Filter by employee ID if role is employee (3) or specific employee is requested
      if (arg === '3') {
        // For employees (role 3), only show their own records
        whereClause = `WHERE emp.EmployeeCode = '${sanitizedEmpID}'`;
      } else if (arg !== 'all' && sanitizedEmpID) {
        // For managers/admins looking up a specific employee
        whereClause = `WHERE emp.EmployeeCode = '${sanitizedEmpID}'`;
      } else if (sanitizedEmpID && sanitizedEmpID !== 'all') {
        // If a specific employee ID is provided regardless of role
        whereClause = `WHERE emp.EmployeeCode = '${sanitizedEmpID}'`;
      }
      // For 'all' arg with no empID, no where clause needed - returns all records
    }
    
    // Query to get punch records with employee details
    const query = `
      SELECT 
        emp.EmployeeCode, 
        emp.EmployeeName, 
        emp.EmployementType, 
        emp.ContactNo, 
        emp.Team, 
        d.DepartmentFName AS Department, 
        ptd.date, 
        ptd.hh_mm
      FROM 
        Employees AS emp 
      INNER JOIN 
        PunchTimeDetails AS ptd 
      ON 
        SUBSTRING(ptd.tktno, 2, 6) = emp.EmployeeCode
      LEFT JOIN 
        Departments AS d 
      ON 
        emp.DepartmentId = d.DepartmentId
      ${whereClause}
      ORDER BY 
        emp.EmployeeCode, 
        ptd.date DESC
    `;
    
    console.log('Executing query:', query);
    
    const attendanceLog = await db.query(query, {
      type: Sequelize.QueryTypes.SELECT,
    });
    
    console.log('Query results count:', attendanceLog.length);
    if (attendanceLog.length > 0) {
      console.log('First record sample:', attendanceLog[0]);
    }
    
    // Always return an array (empty if no records found) instead of 404 error
    // This makes it easier for the frontend to handle
    res.json(attendanceLog);
    
    // Log if no records were found but don't treat it as an error condition
    if (attendanceLog.length === 0) {
      console.log('No attendance logs found - returning empty array');
    }
  } catch (error) {
    console.error('Error fetching attendance punch logs:', error);
    res.status(500).json({ message: error.message });
  }
};

