const express = require('express');
const router = express.Router();
const attendancePunchLogController = require('../attendance-punch-logs/attendance-punch-logs.controller');
const { authenticate, authorizeManagerAdmin, authorizeEmployeeDataAccess } = require('../../middleware/authMiddleware');

// Define the routes with authentication and authorization middleware
router.get('/attendancepunchlogs/:arg/:empID', authenticate, authorizeEmployeeDataAccess, attendancePunchLogController.getAttendancePunchLog)

module.exports = router;
