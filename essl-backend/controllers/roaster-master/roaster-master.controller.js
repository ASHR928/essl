
const RosterMaster = require('../roaster-master/roaster-master');
const XLSX = require('xlsx');

// Bulk insert or update users from Excel data
exports.bulkInsertRoaster = async (req, res) => {
  try {
    // Use the authenticated user's ID from the JWT token instead of trusting the request body
    const employeeId = req.user.empId;
    // Ensure user is manager/admin (this is redundant with middleware but adds extra security)
    if (req.user.userType !== 1 && req.user.userType !== 2) {
      return res.status(403).json({ error: 'Only managers and admins can bulk insert rosters' });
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
      if (record.Emp_ID) {
        uniqueEmployees[record.Emp_ID] = record; // Overwrites duplicates
      }
    });
    
    const uniqueJsonData = Object.values(uniqueEmployees);
    console.log(`Removed ${jsonData.length - uniqueJsonData.length} duplicate records from import data`);

    // Track statistics
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const results = [];

    // First, clean up existing duplicates in database (if any)
    // Get all employee IDs from the import
    const employeeIds = uniqueJsonData.map(record => record.Emp_ID).filter(Boolean);
    
    // For each employee ID, find all records and keep only the most recent one
    for (const empId of employeeIds) {
      const duplicateRecords = await RosterMaster.findAll({ 
        where: { Emp_ID: empId },
        order: [['Updated_At', 'DESC']]
      });

      if (duplicateRecords.length > 1) {
        // Keep the most recent record, delete the rest
        const [mostRecent, ...duplicates] = duplicateRecords;
        for (const duplicate of duplicates) {
          await duplicate.destroy();
          console.log(`Deleted duplicate roster record for employee ${empId}, ID: ${duplicate.RM_ID}`);
        }
      }
    }

    // Now process each record
    for (const record of uniqueJsonData) {
      if (!record.Emp_ID) {
        skippedCount++;
        continue; // Skip records without employee ID
      }

      const userData = {
        Emp_ID: record.Emp_ID,
        Weekly_Off1: record.Weekly_Off1,
        Weekly_Off2: record.Weekly_Off2,
        Shift_ID: record.Shift_ID,
        Start_Date: record.Start_Date ? excelDateToJSDate(record.Start_Date) : null,
        End_Date: record.End_Date ? excelDateToJSDate(record.End_Date) : null,
        Updated_By_UserID: employeeId,
        Updated_At: new Date()
      };

      try {
        // Use upsert to create or update
        const [instance, created] = await RosterMaster.upsert(userData, {
          returning: true
        });

        if (created) {
          createdCount++;
        } else {
          updatedCount++;
        }

        results.push(instance);
      } catch (err) {
        console.error(`Error processing employee ${record.Emp_ID}:`, err.message);
        
        // Fallback to traditional update/create if upsert fails
        const existingRecord = await RosterMaster.findOne({
          where: { Emp_ID: record.Emp_ID }
        });

        if (existingRecord) {
          // Update existing record
          await RosterMaster.update(userData, {
            where: { Emp_ID: record.Emp_ID }
          });
          updatedCount++;
          results.push(await RosterMaster.findOne({ where: { Emp_ID: record.Emp_ID } }));
        } else {
          // Create new record
          const newRecord = await RosterMaster.create(userData);
          createdCount++;
          results.push(newRecord);
        }
      }
    }
    
    res.status(200).json({
      message: `Successfully processed roster data. Updated ${updatedCount} existing records, created ${createdCount} new records, and skipped ${skippedCount} invalid records.`,
      results
    });
  } catch (error) {
    console.error('Error processing roster data:', error);
    res.status(500).json({ error: error.message });
  }
}
function excelDateToJSDate(serial) {
  const excelBaseDate = new Date(Date.UTC(1899, 11, 30)); // Excel base date
  const jsDate = new Date(excelBaseDate.getTime() + serial * 86400000); // Convert serial to date
  
  // Manually adjust the timezone offset if needed (e.g., convert to UTC)
  const offset = jsDate.getTimezoneOffset();
  jsDate.setMinutes(jsDate.getMinutes() - offset);

  // Manually format the date to 'YYYY-MM-DDTHH:MM:SS.sss' without timezone offset
  const year = jsDate.getUTCFullYear();
  const month = String(jsDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(jsDate.getUTCDate()).padStart(2, '0');
  const hours = String(jsDate.getUTCHours()).padStart(2, '0');
  const minutes = String(jsDate.getUTCMinutes()).padStart(2, '0');
  const seconds = String(jsDate.getUTCSeconds()).padStart(2, '0');
  const milliseconds = String(jsDate.getUTCMilliseconds()).padStart(3, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}Z`; // Ensure 'Z' for UTC
}



// Get all roster entries
exports.getAllRosters = async (req, res) => {
  try {
    const rosters = await RosterMaster.findAll();
    res.status(200).json(rosters);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get roster entries by Emp_ID
exports.getRosterByEmpId = async (req, res) => {
  try {
    console.log('Requested roster for employee ID:', req.params);
    
    const { empId } = req.params;
    const rosters = await RosterMaster.findAll({ where: { Emp_ID: empId } });
    
    // Return the rosters even if empty - don't return 404 as it breaks the calendar
    // Frontend will handle empty data with default weekly offs
    if (!rosters || rosters.length === 0) {
      console.log(`No roster entries found for employee ID: ${empId}, returning empty array`);
      return res.status(200).json([]);
    }
    
    res.status(200).json(rosters);
  } catch (error) {
    console.error('Error in getRosterByEmpId:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
};

// Create a new roster entry
exports.createRoster = async (req, res) => {
  try {
    const newRoster = await RosterMaster.create(req.body);
    res.status(201).json(newRoster);
  } catch (error) {
    res.status(500).json({ error: error });
  }
};

// Update a roster entry by Emp_ID
exports.updateRoster = async (req, res) => {
  try {
    const { empId } = req.params;
    const [updated] = await RosterMaster.update(req.body, {
      where: { Emp_ID: empId }
    });
    if (!updated) {
      return res.status(404).json({ error: 'Roster entry not found' });
    }
    const updatedRoster = await RosterMaster.findOne({ where: { Emp_ID: empId } });
    res.status(200).json(updatedRoster);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete a roster entry by Emp_ID
exports.deleteRoster = async (req, res) => {
  try {
    const { empId } = req.params;
    const deleted = await RosterMaster.destroy({
      where: { Emp_ID: empId }
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Roster entry not found' });
    }
    res.status(204).json();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


// Method to swap rosters between two employees
exports.swapRosters = async (req, res) => {
  try {
    const { empId1, empId2 } = req.params;

    // Find both employees
    const employee1 = await RosterMaster.findOne({ where: { Emp_ID: empId1 } });
    const employee2 = await RosterMaster.findOne({ where: { Emp_ID: empId2 } });

    if (!employee1 || !employee2) {
      return res.status(404).json({ error: 'One or both employees not found' });
    }

    // Swap the Weekly_Off1 and Weekly_Off2 values
    const tempWeeklyOff1 = employee1.Weekly_Off1;
    const tempWeeklyOff2 = employee1.Weekly_Off2;

    employee1.Weekly_Off1 = employee2.Weekly_Off1;
    employee1.Weekly_Off2 = employee2.Weekly_Off2;

    employee2.Weekly_Off1 = tempWeeklyOff1;
    employee2.Weekly_Off2 = tempWeeklyOff2;

    // Save the updated records
    await employee1.save();
    await employee2.save();

    res.status(200).json({ message: 'Rosters swapped successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
exports.requestAddRoster = async (req, res) => {
  try {
    const { Weekly_Off1, Weekly_Off2, Shift_ID, Start_Date, End_Date } = req.body;
    
    // Always use the authenticated user's ID from the JWT token
    const Emp_ID = req.user.empId;
    const userType = req.user.userType;
    
    // Regular employees can only request roster changes for themselves
    // This is already guaranteed by using req.user.empId instead of req.body.Emp_ID

    const newRoster = await RosterMaster.create({
      Emp_ID,
      Weekly_Off1,
      Weekly_Off2,
      Shift_ID,
      Start_Date,
      End_Date,
      // Requested_By: userId, // TL's ID
      Status: 'Pending', // Default status
    });

    res.status(201).json({
      message: 'Roster request submitted successfully',
      roster: newRoster,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.approveorRejectRoster = async (req,res)=>{
  try {
    const {rosterId} = req.params;
    const {status,Role_ID} = req.body

    if(Role_ID !== 3){
      return res.status(403).json({ error: 'Only Admin can approve or reject roster requests' });
    }
    const roster = await RosterMaster.findOne({ where: { RM_ID: rosterId } });
    if (!roster) {
      return res.status(404).json({ error: 'Roster request not found' });
    }
    if (roster.Status !== 'Pending') {
      console.log('No roster found with RM_ID:', rosterId);
      return res.status(400).json({ error: 'Roster request is already processed' });
    }
    roster.Status = status;
    await roster.save();
    res.status(200).json({
      message: `Roster request created successfully`,
      roster,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}