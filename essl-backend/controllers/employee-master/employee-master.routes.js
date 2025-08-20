const { authenticate, authorizeManagerAdmin, authorizeEmployeeDataAccess } = require('../../middleware/authMiddleware');
const express = require('express');

const upload = require('../upload/upload');


const router = express.Router();
const Employees = require('../../controllers/employee-master/employee-master.controller');

router.get('/totalteams', authenticate, authorizeManagerAdmin, Employees.getTotalUniqueTeamNames);
router.get('/totalDept', authenticate, authorizeManagerAdmin, Employees.getTotalDepartments);
router.get('/team/:teamName/shift/:shiftID', authenticate, authorizeManagerAdmin, Employees.getEmployeesByTeamNameShiftID);
router.get('/', authenticate, authorizeManagerAdmin, Employees.getAllEmployees);
router.get('/:empId', authenticate, authorizeEmployeeDataAccess, Employees.getEmployeeById);
router.post('/', authenticate, authorizeManagerAdmin, Employees.createEmployee);
router.put('/:empId', authenticate, authorizeManagerAdmin, Employees.updateEmployee);
router.delete('/:empId', authenticate, authorizeManagerAdmin, Employees.deleteEmployee);
router.post('/bulk-insert', authenticate, authorizeManagerAdmin, upload.single('file'), Employees.bulkInsertEmployees);
router.put('/disableemployee/:empId', authenticate, authorizeManagerAdmin, Employees.disableEmployee);
router.put('/reactiveemployee/:empId', authenticate, authorizeManagerAdmin, Employees.reactivateEmployee);
// router.get('/totalteams',Employees.getTotalUniqueTeamNames)

// router.get('/totalDept',Employees.getTotalDepartments)

// // Route to get employees by team name
// router.get('/team/:teamName/shift/:shiftID', Employees.getEmployeesByTeamNameShiftID);


// // Route to get all roster entries
// router.get('/', Employees.getAllEmployees);

// // Route to get a roster entry by Emp_ID
// router.get('/:empId', Employees.getEmployeeById);

// // Route to create a new roster entry
// router.post('/', Employees.createEmployee);

// // Route to update a roster entry by Emp_ID
// router.put('/:empId', Employees.updateEmployee);

// // Route to delete a roster entry by Emp_ID
// router.delete('/:empId', Employees.deleteEmployee);

// router.post('/bulk-insert', upload.single('file'), Employees.bulkInsertEmployees);
// router.put("/disableemployee/:empId",Employees.disableEmployee)
// router.put("/reactiveemployee/:empId",Employees.reactivateEmployee)


module.exports = router