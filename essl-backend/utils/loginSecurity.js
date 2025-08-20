/**
 * Login security utilities for brute force protection
 */

// In-memory store for failed login attempts
// In a production environment, this should use Redis or another persistent store
const loginAttempts = new Map();

// Configuration
const MAX_LOGIN_ATTEMPTS = 5;                // Maximum consecutive failed login attempts
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;  // 15 minutes lockout in milliseconds
const ATTEMPT_RESET_MS = 30 * 60 * 1000;     // Reset attempts counter after 30 minutes

/**
 * Record a failed login attempt for a user
 * @param {string} userId - User identifier (username/employee ID)
 * @param {string} ipAddress - IP address of the request
 */
const recordFailedAttempt = (userId, ipAddress) => {
  const key = `${userId}:${ipAddress}`;
  const now = Date.now();
  
  let record = loginAttempts.get(key) || {
    attempts: 0,
    firstAttempt: now,
    lastAttempt: now,
    lockedUntil: null
  };
  
  // Check if attempts should be reset due to time elapsed
  if (now - record.firstAttempt > ATTEMPT_RESET_MS) {
    record = {
      attempts: 1,
      firstAttempt: now,
      lastAttempt: now,
      lockedUntil: null
    };
  } else {
    // Increment attempts and update last attempt time
    record.attempts += 1;
    record.lastAttempt = now;
    
    // Lock account if max attempts exceeded
    if (record.attempts >= MAX_LOGIN_ATTEMPTS) {
      record.lockedUntil = now + LOCKOUT_DURATION_MS;
      console.log(`Account locked for user ${userId} from IP ${ipAddress} until ${new Date(record.lockedUntil)}`);
    }
  }
  
  loginAttempts.set(key, record);
  return record;
};

/**
 * Reset login attempts after successful login
 * @param {string} userId - User identifier
 * @param {string} ipAddress - IP address
 */
const resetAttempts = (userId, ipAddress) => {
  const key = `${userId}:${ipAddress}`;
  loginAttempts.delete(key);
};

/**
 * Check if a user is allowed to attempt login
 * @param {string} userId - User identifier
 * @param {string} ipAddress - IP address
 * @returns {Object} - Status object with isAllowed flag and optional message
 */
const checkLoginAllowed = (userId, ipAddress) => {
  const key = `${userId}:${ipAddress}`;
  const record = loginAttempts.get(key);
  
  if (!record) {
    return { isAllowed: true };
  }
  
  const now = Date.now();
  
  // Check if account is locked
  if (record.lockedUntil && now < record.lockedUntil) {
    const remainingMinutes = Math.ceil((record.lockedUntil - now) / 60000);
    return {
      isAllowed: false,
      message: `Too many failed login attempts. Please try again in ${remainingMinutes} minutes.`,
      remainingMs: record.lockedUntil - now
    };
  }
  
  // Account was locked but lockout period expired
  if (record.lockedUntil && now >= record.lockedUntil) {
    // Reset the record since lockout period is over
    loginAttempts.delete(key);
    return { isAllowed: true };
  }
  
  return {
    isAllowed: true,
    // Include warning about remaining attempts
    message: record.attempts > 0 ? `Warning: ${MAX_LOGIN_ATTEMPTS - record.attempts} attempts remaining before account lockout.` : null
  };
};

/**
 * Get login attempt statistics for a user
 * @param {string} userId - User identifier
 * @param {string} ipAddress - IP address
 */
const getLoginAttemptStats = (userId, ipAddress) => {
  const key = `${userId}:${ipAddress}`;
  return loginAttempts.get(key) || { attempts: 0 };
};

module.exports = {
  recordFailedAttempt,
  resetAttempts,
  checkLoginAllowed,
  getLoginAttemptStats,
  MAX_LOGIN_ATTEMPTS
};
