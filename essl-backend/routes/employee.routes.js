const express = require('express');
const router = express.Router();
//const EmployeeController = require('../controllers/employee/employee.controller');
const EmployeeController = require('../controllers/employee-master/employee-master.controller');

router.get('/', EmployeeController.getAllEmployees);
router.get('/:empId', EmployeeController.getEmployeeById);
router.post('/', EmployeeController.createEmployee);
router.put('/:empId', EmployeeController.updateEmployee);
router.delete('/:empId', EmployeeController.deleteEmployee);
router.put('/disable/:empId', EmployeeController.disableEmployee);
router.put('/reactivate/:empId', EmployeeController.reactivateEmployee);
router.get('/team/:teamName/shift/:shiftID', EmployeeController.getEmployeesByTeamNameShiftID);
router.get('/total/teams', EmployeeController.getTotalUniqueTeamNames);
router.get('/total/departments', EmployeeController.getTotalDepartments);

module.exports = router;