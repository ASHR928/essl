const EmployeeMaster = require('../employee-master/employee-master');
const XLSX = require('xlsx');
const { sql, pool, poolConnect } = require('../../config/connection');
const db = require('../../sequelizeconn')
var Sequelize = require("sequelize");
const RosterMaster = require("../roaster-master/roaster-master")
const ShiftMaster = require("../shift-master/shift-master")


exports.getTotalUniqueTeamNames = async (req, res) => {
  try {
    const totalUniqueTeams = await EmployeeMaster.count({
      distinct: true,
      col: 'Team',
    });

    res.status(200).json({
      message: 'Total number of unique employee team names retrieved successfully',
      totalUniqueTeams,
    });
  } catch (error) {
    console.error('Error fetching total unique team names:', error);
    res.status(500).json({ error: 'An error occurred while fetching team names' });
  }
};

// Get total number of employee departments
exports.getTotalDepartments = async (req, res) => {
  try {
    // Note: Department field was removed from the model
    // Using temporary workaround - will need to create Department model later
    const totalDepartments = 0;


    res.status(200).json({
      message: 'Total number of employee departments retrieved successfully',
      totalDepartments,
    });
  } catch (error) {
    console.error('Error fetching total departments:', error);
    res.status(500).json({ error: 'An error occurred while fetching departments' });
  }
};

// Get employees by team name
exports.getEmployeesByTeamNameShiftID = async (req, res) => {

  const { teamName, shiftID } = req.params;
  console.log(req.params);
  console.log(teamName);

  try {

    const query = `SELECT a.EmployeeCode
      FROM Employees as a INNER JOIN ROSTER_MASTER as b ON a.EmployeeCode = b.Emp_ID
      and a.Emp_Team_Name = :teamName and b.SHIFT_ID= :shiftID
      `

    const emp = await db.query(query, {
      replacements: { teamName, shiftID },
      type: Sequelize.QueryTypes.SELECT,
    });

    if (emp.length >= 1) {
      res.json(emp);
    } else {
      res.status(404).json({ message: 'Emp roster not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Get all employees
exports.getAllEmployees = async (req, res) => {
  try {
    // Define the SQL query to get employees with shift information
    const query = `
      SELECT 
        EM.EmployeeId,
        EM.EmployeeCode,
        EM.EmployeeName,
        EM.EmployementType,
        EM.ContactNo,
        EM.Email,
        EM.Team,
        EM.Location,
        EM.DOJ,
        EM.DOB,
        EM.AadhaarNumber,
         EM.Is_Active,
        SM.Shift_StartTime,
        SM.Shift_EndTime
      FROM 
        EMPLOYEES EM
      LEFT JOIN 
        ROSTER_MASTER RM ON EM.EmployeeCode = RM.Emp_ID
      LEFT JOIN 
        SHIFT_MASTER SM ON RM.Shift_ID = SM.Shift_ID
    `;

    // Execute the query using SQL pool for consistent connection handling
    const poolInstance = await poolConnect;
    const result = await poolInstance.request().query(query);
    const employees = result.recordset;

    // Log the first employee to check the structure
    if (employees.length > 0) {
      console.log('First employee data sample:', employees[0]);
    }

    res.status(200).json(employees);
  } catch (error) {
    console.error("❌ Failed to fetch employees:", error);
    res.status(500).json({ error: error.message });
  }
};

// Get an employee by ID
// exports.getEmployeeById = async (req, res) => {
//   try {
//     const { empId } = req.params;
//     const employee = await EmployeeMaster.findOne({ where: { EmployeeCode: empId } });

//     if (!employee) {
//       return res.status(404).json({ error: 'Employee not found' });
//     }

//     res.status(200).json(employee);
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// };
exports.getEmployeeById = async (req, res) => {
  try {
    const { empId } = req.params;

    // First get the employee basic information
    const query = `
      SELECT 
        EM.EmployeeId,
        EM.EmployeeCode,
        EM.EmployeeName,
        EM.EmployementType,
        EM.ContactNo,
        EM.Email,
        EM.Team,
        EM.Location,
        EM.DOJ,
        EM.DOB,
        EM.AadhaarNumber,
        EM.Is_Active,
        SM.Shift_StartTime,
        SM.Shift_EndTime
      FROM 
        Employees EM
      LEFT JOIN 
        ROSTER_MASTER RM ON EM.EmployeeCode = RM.Emp_ID
      LEFT JOIN 
        SHIFT_MASTER SM ON RM.Shift_ID = SM.Shift_ID
      WHERE 
        EM.EmployeeCode = @empId
    `;

    // Execute the query using SQL pool for consistent connection handling
    const poolInstance = await poolConnect;
    const result = await poolInstance.request()
      .input('empId', sql.VarChar, empId)
      .query(query);

    // Check if employee data was found
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    
    const employee = result.recordset[0];

    // Format the response to match what the frontend expects
    // The frontend expects an array with one employee object
    const response = [{
      Emp_ID: employee.Emp_ID,
      EmployeeCode: employee.EmployeeCode,
      Emp_Name: employee.Emp_Name,
      Emp_Alias_Name: employee.Emp_Alias_Name,
      Emp_Company: employee.Emp_Company,
      Emp_Designation: employee.Emp_Designation,
      Emp_Contact_No: employee.Emp_Contact_No,
      Emp_email: employee.Emp_email,
      Emp_Team_Name: employee.Emp_Team_Name,
      Emp_Location: employee.Emp_Location,
      Emp_Department_Name: employee.Emp_Department_Name,
      Is_Active: employee.Is_Active === 1 || employee.Is_Active === true,
      Shift_StartTime: employee.Shift_StartTime,
      Shift_EndTime: employee.Shift_EndTime,
      Shift_Timings: [{
        Shift_StartTime: employee.Shift_StartTime,
        Shift_EndTime: employee.Shift_EndTime
      }]
    }];

    console.log('Employee data response:', response);
    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching employee by ID:', error);
    res.status(500).json({ error: error.message });
  }
};
// Create a new employee
exports.createEmployee = async (req, res) => {
  console.log(req.body);

  try {
    const {
      EmployeeCode,
      Emp_Name,
      Emp_Alias_Name,
      Emp_Designation,
      Emp_Contact_No,
      Emp_email,
      Emp_Location,
      doj,
      dob,
      Emp_Department_Name,
      PAN_Number,
      AADHAR_Number,
      Is_Active
    } = req.body;

    const insertSql = `
      INSERT INTO Employees (
        EmployeeCode,
        Emp_Name,
        Emp_Alias_Name,
        Emp_Designation,
        Emp_Contact_No,
        Emp_email,
        Emp_Location,
        Emp_DOJ,
        Emp_DOB,
        Emp_Department_Name,
        PAN_Number,
        Aadhar_no,
        Is_Active,
        Created_At,
        Updated_At
      )
      VALUES (
        @EmployeeCode,
        @Emp_Name,
        @Emp_Alias_Name,
        @Emp_Designation,
        @Emp_Contact_No,
        @Emp_email,
        @Emp_Location,
        @Emp_DOJ,
        @Emp_DOB,
        @Emp_Department_Name,
        @PAN_Number,
        @AADHAR_Number,
        @Is_Active,
        @Created_At,
        @Updated_At
      )
    `;

    // Wait for the pool connection to be established
    const poolInstance = await poolConnect;
    const request = poolInstance.request();
    request.input('EmployeeCode', sql.VarChar, EmployeeCode);
    request.input('Emp_Name', sql.VarChar, Emp_Name);
    request.input('Emp_Alias_Name', sql.VarChar, Emp_Alias_Name);
    request.input('Emp_Designation', sql.VarChar, Emp_Designation);
    request.input('Emp_Contact_No', sql.VarChar, Emp_Contact_No);
    request.input('Emp_email', sql.VarChar, Emp_email);
    request.input('Emp_Location', sql.VarChar, Emp_Location);
    request.input('Emp_DOJ', sql.DateTime, new Date(doj));
    request.input('Emp_DOB', sql.DateTime, new Date(dob));
    request.input('Emp_Department_Name', sql.VarChar, Emp_Department_Name);
    request.input('PAN_Number', sql.VarChar, PAN_Number);
    request.input('AADHAR_Number', sql.VarChar, AADHAR_Number);
    request.input('Is_Active', sql.Bit, Is_Active !== undefined ? Is_Active : true);
    request.input('Created_At', sql.DateTime, new Date());
    request.input('Updated_At', sql.DateTime, new Date());

    // const res = new Promise(request.query(insertSql));

    await request.query(insertSql).then(async (response) => {
      console.log('run second')
      const selectSql = `
      SELECT TOP 1 * FROM Employees
      WHERE Aadhar_no = @AADHAR_Number AND Emp_Name = @Emp_Name
      ORDER BY Created_At DESC
    `;
      const result = await request.query(selectSql);
      console.log(result);
      res.status(201).json({
        message: 'Employee created successfully',
        employee: result.recordset[0].EmployeeCode
      });
    });
    // Fetch the newly inserted record
    

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: 'Error creating employee',
      error: error.message
    });
  }
};


// Bulk insert employees from Excel data
exports.bulkInsertEmployees = async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    // Validate and transform data if necessary
    const transformedEmployees = jsonData.map(employee => ({
      Emp_Name: employee.Emp_Name,
      Emp_Alias_Name: employee.Emp_Alias_Name,
      Emp_Company: employee.Emp_Company,
      Emp_Designation: employee.Emp_Designation,
      Emp_Contact_No: employee.Emp_Contact_No,
      Emp_email: employee.Emp_email,
      Emp_Team_Name: employee.Emp_Team_Name,
      Emp_Location: employee.Emp_Location,
      Emp_DOJ: employee.Emp_DOJ ? new Date(employee.Emp_DOJ) : null,
      Emp_Department_Name: employee.Emp_Department_Name,
      PAN_Number: employee.PAN_Number,
      UAN_Number: employee.UAN_Number,
      ESIC_Number: employee.ESIC_Number,
      Is_Active: employee.Is_Active === 'true' || employee.Is_Active === '1',
    }));

    const newEmployees = await EmployeeMaster.bulkCreate(transformedEmployees);
    res.status(201).json(newEmployees);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// // Update an employee by ID
// exports.updateEmployee = async (req, res) => {
//   try {
//     const { empId } = req.params;
//     console.log(empId);
//     console.log(req.body);


//     const [updated] = await EmployeeMaster.update(req.body, {
//       where: { EmployeeCode: empId }
//     });

//     if (!updated) {
//       return res.status(404).json({ error: 'Employee not found' });
//     }

//     const updatedEmployee = await EmployeeMaster.findAll({ where: { EmployeeCode: empId } });
//     res.status(200).json(updatedEmployee);
//   } catch (error) {
//     console.log(error);

//     res.status(500).json({ error: error.message });
//   }
// };

// Update an existing employee
exports.updateEmployee = async (req, res) => {
  try {
    const {
      EmployeeCode,
      Emp_Name,
      Emp_Alias_Name,
      Emp_Designation,
      Emp_Contact_No,
      Emp_email,
      Emp_Location,
      Emp_Team_Name,
      Emp_DOJ,
      Emp_DOB,
      Emp_Department_Name,
      PAN_Number,
      Aadhar_no,
      Is_Active
    } = req.body;

    const updateSql = `
      UPDATE Employees
      SET
        Emp_Name = @Emp_Name,
        Emp_Alias_Name = @Emp_Alias_Name,
        Emp_Designation = @Emp_Designation,
        Emp_Contact_No = @Emp_Contact_No,
        Emp_email = @Emp_email,
        Emp_Team_Name = @Emp_Team_Name,
        Emp_Location = @Emp_Location,
        Emp_DOJ = @Emp_DOJ,
        Emp_DOB = @Emp_DOB,
        Emp_Department_Name = @Emp_Department_Name,
        PAN_Number = @PAN_Number,
        Aadhar_no = @Aadhar_no,
        Is_Active = @Is_Active,
        Updated_At = @Updated_At
      WHERE EmployeeCode = @EmployeeCode
    `;

    // Wait for the pool connection to be established
    const poolInstance = await poolConnect;
    const request = poolInstance.request();
    request.input('EmployeeCode', sql.VarChar, EmployeeCode);
    request.input('Emp_Name', sql.VarChar, Emp_Name);
    request.input('Emp_Alias_Name', sql.VarChar, Emp_Alias_Name);
    request.input('Emp_Designation', sql.VarChar, Emp_Designation);
    request.input('Emp_Contact_No', sql.VarChar, Emp_Contact_No);
    request.input('Emp_email', sql.VarChar, Emp_email);
    request.input('Emp_Team_Name', sql.VarChar, Emp_Team_Name);
    request.input('Emp_Location', sql.VarChar, Emp_Location);
    request.input('Emp_DOJ', sql.DateTime, new Date(Emp_DOJ));
    request.input('Emp_DOB', sql.DateTime, new Date(Emp_DOB));
    request.input('Emp_Department_Name', sql.VarChar, Emp_Department_Name);
    request.input('PAN_Number', sql.VarChar, PAN_Number);
    request.input('Aadhar_no', sql.VarChar, Aadhar_no);
    request.input('PAN_Number', sql.VarChar, PAN_Number);
    request.input('Aadhar_no', sql.VarChar, Aadhar_no);
    request.input('Is_Active', sql.Bit, Is_Active !== undefined ? Is_Active : true);
    request.input('Updated_At', sql.DateTime, new Date());

    await request.query(updateSql);

    // Fetch the updated record
    const selectSql = `
      SELECT * FROM Employees
      WHERE EmployeeCode = @EmployeeCode
    `;

    const result = await request.query(selectSql);
    res.status(200).json({
      message: 'Employee updated successfully',
      employee: result.recordset[0]
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: 'Error updating employee',
      error: error.message
    });
  }
};


// Delete an employee by ID
exports.deleteEmployee = async (req, res) => {
  try {
    const { empId } = req.params;
    const deleted = await EmployeeMaster.destroy({
      where: { Emp_ID: empId }
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    res.status(204).json({ message: 'Employee deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
// disable the employee
exports.disableEmployee = async (req,res) =>{
  try {
    const { empId } = req.params;

    const updateSql = `
    UPDATE Employees 
    SET Is_Active = @Is_Active, Updated_At = @Updated_At
    WHERE EmployeeCode = @EmployeeCode
  `;
    // Wait for the pool connection to be established
    const poolInstance = await poolConnect;
    const request = poolInstance.request();
    request.input('EmployeeCode', sql.NChar, empId);
    request.input('Is_Active', sql.Bit, false);
    request.input('Updated_At', sql.DateTime, new Date());

    await request.query(updateSql);

    res.status(200).json({
      message: 'Employee disabled successfully',
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: error.message });
  }
}
// activate a employee
exports.reactivateEmployee = async (req, res) => {
  try {
    const { empId } = req.params;

    const updateSql = `
    UPDATE Employees 
    SET Is_Active = @Is_Active, Updated_At = @Updated_At
    WHERE EmployeeCode = @EmployeeCode
  `;
    // Wait for the pool connection to be established
    const poolInstance = await poolConnect;
    const request = poolInstance.request();
    request.input('EmployeeCode', sql.NChar, empId);
    request.input('Is_Active', sql.Bit, true);
    request.input('Updated_At', sql.DateTime, new Date());

    await request.query(updateSql);

    res.status(200).json({
      message: 'Employee reactivated successfully',
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: error.message });
  }
};
