const express = require('express');
const router = express.Router();
const multer = require('multer');
const employeeUploadController = require('./employee-upload.controller');
const authMiddleware = require('../../middleware/authMiddleware');

// Set up multer storage for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Limit file size to 10MB
  fileFilter: (req, file, cb) => {
    // Accept only Excel files
    if (
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
      file.mimetype === 'application/vnd.ms-excel'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'), false);
    }
  }
});

// Route to upload employee data from Excel file
router.post(
  '/upload',
  authMiddleware.requireAdminRole, 
  upload.single('employeeFile'), 
  employeeUploadController.bulkInsertEmployees
);

// Route to download employee upload template
router.get(
  '/template',
  authMiddleware.requireAdminRole,
  employeeUploadController.getEmployeeTemplate
);

module.exports = router;
