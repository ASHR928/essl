const express = require('express');
const upload = require('../upload/upload');
const { authenticate, authorizeManagerAdmin, authorizeEmployeeDataAccess } = require('../../middleware/authMiddleware');

const router = express.Router();
const { getAllRosters, getRosterByEmpId, createRoster, updateRoster, deleteRoster, bulkInsertRoaster, swapRosters, approveorRejectRoster, requestAddRoster } = require('../roaster-master/roaster-master.controller');

// SECURED ROUTES
// All roster operations require authentication

// Route to get all roster entries - only managers/admins can see all rosters
router.get('/', authenticate, authorizeManagerAdmin, getAllRosters);

// Route to get a roster entry by Emp_ID - users can see their own, managers/admins can see any
router.get('/:empId', authenticate, authorizeEmployeeDataAccess, getRosterByEmpId);

// Route to create a new roster entry - only managers/admins
router.post('/', authenticate, authorizeManagerAdmin, createRoster);

// Route to update a roster entry by Emp_ID - only managers/admins
router.put('/:empId', authenticate, authorizeManagerAdmin, updateRoster);

// Route to delete a roster entry by Emp_ID - only managers/admins
router.delete('/:empId', authenticate, authorizeManagerAdmin, deleteRoster);

// Bulk insert roster entries - only managers/admins
router.post('/bulk-insert', authenticate, authorizeManagerAdmin, upload.single('file'), bulkInsertRoaster);

// Route to swap rosters between two employees - only managers/admins
router.put('/swap/:empId1/:empId2', authenticate, authorizeManagerAdmin, swapRosters);

// Routes for roster request workflow
router.post('/request', authenticate, requestAddRoster); // Any authenticated user can request
router.put('/request/:rosterId', authenticate, authorizeManagerAdmin, approveorRejectRoster); // Only managers/admins can approve/reject

module.exports = router