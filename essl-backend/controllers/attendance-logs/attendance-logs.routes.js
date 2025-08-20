const express = require('express');
const router = express.Router();
const attendanceLogController = require('../attendance-logs/attendance-logs.controller');
const { authenticate, authorizeManagerAdmin, authorizeEmployeeDataAccess } = require('../../middleware/authMiddleware');

// Define the routes with authentication and authorization middleware
router.get('/attendanceLogs', authenticate, authorizeManagerAdmin, attendanceLogController.getAllAttendanceLogs);
router.get('/attendanceLogs/:empId', authenticate, authorizeEmployeeDataAccess, attendanceLogController.getAttendanceLogByEmployeeCode);
router.post('/attendanceLogs', authenticate, authorizeManagerAdmin, attendanceLogController.createAttendanceLog);
router.put('/attendanceLogs/:empId', authenticate, authorizeManagerAdmin, attendanceLogController.updateAttendanceLog);

module.exports = router;
