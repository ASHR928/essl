const jwt = require('jsonwebtoken');

/**
 * Authentication middleware to verify JWT tokens and extract user information
 */
const authenticate = (req, res, next) => {
  console.log('\n==== AUTHENTICATE MIDDLEWARE ====');
  console.log('Request URL:', req.originalUrl);
  console.log('Request method:', req.method);
  console.log('Request headers:', JSON.stringify(req.headers));
  
  try {
    // Extract the token from Authorization header
    const authHeader = req.headers['authorization'];
    console.log('[authenticate] Auth header:', authHeader);
    
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN format
    console.log('[authenticate] Token extracted:', token ? `${token.substring(0, 15)}...` : 'NULL');
    
    if (!token) {
      console.log('[authenticate] No token found in request');
      return res.status(401).json({ 
        status: 'error', 
        message: 'Access denied. No token provided.' 
      });
    }
    
    // Verify the token
    console.log('[authenticate] Attempting to verify token...');
    jwt.verify(token, 'token', (err, decoded) => {
      if (err) {
        console.error('[authenticate] Token verification failed:', err.message);
        return res.status(403).json({ 
          status: 'error', 
          message: 'Invalid or expired token.' 
        });
      }
      
      // Attach the user information to the request object
      console.log('[authenticate] Token verified successfully!', decoded ? `User ID: ${decoded.empId || 'unknown'}, Role: ${decoded.userType || 'unknown'}, Name: ${decoded.name || 'unknown'}` : 'Decoded data unavailable');
      
      // Store user info in standardized format
      req.user = {
        employee_id: decoded.empId,
        userType: decoded.userType,
        name: decoded.name
      };
      
      console.log('[authenticate] User info attached to request:', req.user);
      next();
    });
  } catch (error) {
    console.error('Authentication error:', error.message);
    return res.status(500).json({ 
      status: 'error', 
      message: 'Internal server error during authentication' 
    });
  }
};

/**
 * Authorization middleware to check if user has manager/admin role
 * Requires the authenticate middleware to run first
 */
console.log('[authorizeManagerAdmin] Middleware called');

const authorizeManagerAdmin = (req, res, next) => {
  try {
    // Check if user object exists (should be set by authenticate middleware)
    if (!req.user) {
      return res.status(401).json({ 
        status: 'error', 
        message: 'Authentication required' 
      });
    }
    
    // Extract user role from the decoded token
    const userType = req.user.userType;
    console.log('[Debug] Token Decoded:', req.user);
    
    // Check if user is manager (userType 1) or admin (userType 2)
    if (userType === '1' || userType === '2' || userType === 1 || userType === 2) {
      // User is authorized, proceed to the next middleware/controller
      next();
    } else {
      // User doesn't have manager/admin permissions
      console.warn(`Unauthorized roster access attempt by user ID: ${req.user.username || req.user.employee_id || 'unknown'}, role: ${userType}`);
      return res.status(403).json({ 
        status: 'error', 
        message: 'Access denied. Only managers and administrators can perform roster operations.' 
      });
    }
  } catch (error) {
    console.error('Authorization error:', error.message);
    return res.status(500).json({ 
      status: 'error', 
      message: 'Internal server error during authorization' 
    });
  }
};

/**
 * Middleware to validate user access to specific employee data
 * Allows access if:
 * 1. User is accessing their own data (employee_id matches)
 * 2. User is a manager or admin (userType 1 or 2)
 */
const authorizeEmployeeDataAccess = (req, res, next) => {
  try {
    // Check if user object exists (should be set by authenticate middleware)
    if (!req.user) {
      return res.status(401).json({ 
        status: 'error', 
        message: 'Authentication required' 
      });
    }
    
    const requestedEmpId = req.params.empId;
    const currentUserEmpId = req.user.employee_id;
    const userType = req.user.userType;
    
    // Allow access if:
    // 1. User is accessing their own data OR
    // 2. User is a manager/admin
    if (currentUserEmpId === requestedEmpId || ['1', '2', 1, 2].includes(userType)) {
      next();
    } else {
      console.warn(`Unauthorized data access attempt: User ${currentUserEmpId} tried to access employee ${requestedEmpId}'s data`);
      return res.status(403).json({ 
        status: 'error',
        message: 'Access denied. You can only access your own data unless you are a manager or administrator.' 
      });
    }
  } catch (error) {
    console.error('Authorization error:', error.message);
    return res.status(500).json({ 
      status: 'error', 
      message: 'Internal server error during authorization' 
    });
  }
};

/**
 * Authorization middleware to check if user has admin role only (userType 3)
 * Requires the authenticate middleware to run first
 */
const requireAdminRole = (req, res, next) => {
  try {
    // Check if user object exists (should be set by authenticate middleware)
    if (!req.user) {
      return res.status(401).json({ 
        status: 'error', 
        message: 'Authentication required' 
      });
    }
    
    // Extract user role from the decoded token
    const userType = req.user.userType;
    
    // Check if user is admin (userType 3)
    if (userType === '3' || userType === 3) {
      // User is authorized, proceed to the next middleware/controller
      next();
    } else {
      // User doesn't have admin permissions
      console.warn(`Unauthorized admin access attempt by user ID: ${req.user.employee_id || 'unknown'}, role: ${userType}`);
      return res.status(403).json({ 
        status: 'error', 
        message: 'Access denied. Only administrators can perform this operation.' 
      });
    }
  } catch (error) {
    console.error('Authorization error:', error.message);
    return res.status(500).json({ 
      status: 'error', 
      message: 'Internal server error during authorization' 
    });
  }
};

module.exports = {
  authenticate,
  authorizeManagerAdmin,
  requireAdminRole,
  authorizeEmployeeDataAccess
};
