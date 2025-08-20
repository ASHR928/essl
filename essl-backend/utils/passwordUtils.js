/**
 * Password utilities for secure password handling
 */
const bcrypt = require('bcrypt');

// Configuration
const SALT_ROUNDS = 10;

/**
 * Hash a password using bcrypt
 * @param {string} plainPassword - Plain text password
 * @returns {Promise<string>} - Hashed password
 */
const hashPassword = async (plainPassword) => {
  return await bcrypt.hash(plainPassword, SALT_ROUNDS);
};

/**
 * Compare a plain text password against a hashed password
 * @param {string} plainPassword - Plain text password to check
 * @param {string} hashedPassword - Stored hashed password
 * @returns {Promise<boolean>} - True if password matches
 */
const comparePassword = async (plainPassword, hashedPassword) => {
  // Check if the stored password is not hashed (legacy plain text)
  if (hashedPassword.length < 40) { // Simple heuristic to detect non-hashed passwords
    return plainPassword === hashedPassword;
  }
  
  // Compare with bcrypt
  return await bcrypt.compare(plainPassword, hashedPassword);
};

/**
 * Validate password strength according to policy
 * @param {string} password - Password to validate
 * @returns {Object} - Validation result with valid flag and message
 */
function validatePasswordStrength(password) {
  // Check minimum length of 12 characters
  if (!password || password.length < 12) {
    return { valid: false, message: 'Password must be at least 12 characters long' };
  }
  
  // Check for lowercase letters
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  
  // Check for uppercase letters
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  
  // Check for numbers
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  
  // Check for special characters
  if (!/[!@#$%^&*()_+\[\]{}|:;<>?,./]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character' };
  }
  
  return { valid: true };
}

/**
 * Generate a secure random password that meets our policy requirements
 * @returns {string} - A secure random password
 */
function generateSecurePassword() {
  const uppercaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercaseChars = 'abcdefghijklmnopqrstuvwxyz';
  const numberChars = '0123456789';
  const specialChars = '!@#$%^&*()_+{}[]|:;<>?,./'

  let password = '';

  // Ensure password has at least one of each required character type
  password += lowercaseChars[Math.floor(Math.random() * lowercaseChars.length)];
  password += uppercaseChars[Math.floor(Math.random() * uppercaseChars.length)];
  password += numberChars[Math.floor(Math.random() * numberChars.length)];
  password += specialChars[Math.floor(Math.random() * specialChars.length)];

  // Add 8 more random characters to reach 12 character minimum
  const allChars = uppercaseChars + lowercaseChars + numberChars + specialChars;
  for (let i = 0; i < 8; i++) {
    const randomIndex = Math.floor(Math.random() * allChars.length);
    password += allChars[randomIndex];
  }

  // Shuffle the password to ensure the character types are not in a predictable order
  password = password.split('').sort(() => Math.random() - 0.5).join('');

  return password;
}

module.exports = {
  hashPassword,
  comparePassword,
  validatePasswordStrength,
  generateSecurePassword
};
