const EmployeeMaster = require('../employee-master/employee-master');
const XLSX = require('xlsx');
const moment = require('moment');

// Bulk insert or update employees from Excel data
exports.bulkInsertEmployees = async (req, res) => {
  try {
    // Use the authenticated user's ID from the JWT token
    const uploadedBy = req.user.empId;
    
    // Ensure user is admin (userType 3)
    if (req.user.userType !== 3) {
      return res.status(403).json({ error: 'Only administrators can upload employee data' });
    }
    
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);

    // Remove any duplicate employee records from the import data
    const uniqueEmployees = {};
    jsonData.forEach(record => {
      if (record.EmployeeCode) {
        uniqueEmployees[record.EmployeeCode] = record; // Overwrites duplicates
      }
    });
    
    const uniqueJsonData = Object.values(uniqueEmployees);
    console.log(`Removed ${jsonData.length - uniqueJsonData.length} duplicate records from import data`);

    // Track statistics
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    const results = [];
    const errors = [];

    // Now process each record
    for (const record of uniqueJsonData) {
      if (!record.EmployeeCode) {
        skippedCount++;
        continue; // Skip records without employee code
      }

      try {
        // Map Excel fields to Employee model fields
        const employeeData = {
          EmployeeCode: record.EmployeeCode,
          EmployeeName: record.EmployeeName,
          EmployementType: record.EmployementType,
          ContactNo: record.ContactNo,
          Email: record.Email,
          Team: record.Team,
          Location: record.Location,
          DOJ: record.DOJ ? parseDate(record.DOJ) : null,
          DOB: record.DOB ? parseDate(record.DOB) : null,
          AadhaarNumber: record.AadhaarNumber,
          Is_Active: record.Is_Active !== undefined ? record.Is_Active : true,
          Updated_At: new Date()
        };

        // Use upsert to create or update based on EmployeeCode
        const [instance, created] = await EmployeeMaster.upsert(employeeData, {
          returning: true,
          fields: Object.keys(employeeData)
        });

        if (created) {
          createdCount++;
          console.log(`Created new employee: ${record.EmployeeCode}`);
        } else {
          updatedCount++;
          console.log(`Updated existing employee: ${record.EmployeeCode}`);
        }

        results.push({
          EmployeeCode: record.EmployeeCode,
          EmployeeName: record.EmployeeName,
          status: created ? 'created' : 'updated'
        });
      } catch (err) {
        console.error(`Error processing employee ${record.EmployeeCode}:`, err.message);
        errorCount++;
        errors.push({
          EmployeeCode: record.EmployeeCode,
          error: err.message
        });
        
        // Continue with next record
        continue;
      }
    }
    
    res.status(200).json({
      message: `Successfully processed employee data. Updated ${updatedCount} existing records, created ${createdCount} new records, and skipped ${skippedCount} invalid records. Encountered ${errorCount} errors.`,
      results,
      errors
    });
  } catch (error) {
    console.error('Error processing employee data:', error);
    res.status(500).json({ error: error.message });
  }
};

// Helper function to parse dates
function parseDate(value) {
  // Check if value is already a date string
  if (typeof value === 'string' && value.match(/^\d{4}-\d{2}-\d{2}/)) {
    return value;
  }
  
  // Check if it's an Excel serial date
  if (typeof value === 'number') {
    return excelDateToJSDate(value);
  }
  
  // Try to parse with moment
  const date = moment(value, ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'], true);
  if (date.isValid()) {
    return date.format('YYYY-MM-DD');
  }
  
  return null;
}

// Convert Excel serial date to JS Date
function excelDateToJSDate(serial) {
  const excelBaseDate = new Date(Date.UTC(1899, 11, 30)); // Excel base date
  const jsDate = new Date(excelBaseDate.getTime() + serial * 86400000); // Convert serial to date
  
  // Format the date to 'YYYY-MM-DD'
  const year = jsDate.getUTCFullYear();
  const month = String(jsDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(jsDate.getUTCDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Get template for employee data upload
exports.getEmployeeTemplate = async (req, res) => {
  try {
    // Create a workbook
    const wb = XLSX.utils.book_new();
    
    // Create worksheet with headers
    const wsData = [
      [
        'EmployeeCode',
        'EmployeeName',
        'EmployementType',
        'ContactNo',
        'Email',
        'Team',
        'Location',
        'DOJ',
        'DOB',
        'AadhaarNumber',
        'Is_Active'
      ]
    ];
    
    // Add a sample row
    wsData.push([
      'EMP001',
      'John Doe',
      'Full-Time',
      '1234567890',
      'john.doe@example.com',
      'Development',
      'Bangalore',
      '2023-01-01',
      '1990-01-01',
      '123456789012',
      true
    ]);
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Employee Template');
    
    // Write to buffer
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    // Set response headers
    res.setHeader('Content-Disposition', 'attachment; filename=employee_upload_template.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    
    // Send the buffer
    res.send(buffer);
  } catch (error) {
    console.error('Error generating template:', error);
    res.status(500).json({ error: error.message });
  }
};
