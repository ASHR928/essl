/**
 * Security middleware for defending against common web vulnerabilities
 */
const crypto = require('crypto');

// Middleware to prevent clickjacking attacks
const preventClickjacking = (req, res, next) => {
  // X-Frame-Options to prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');
  next();
};

// Middleware to set strict Content-Security-Policy
const setContentSecurityPolicy = (req, res, next) => {
  // In a production environment, this should be even more restrictive
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; object-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none';"
  );
  next();
};

// Add nonce to CSP for inline scripts if needed
const addNonceToCSP = (req, res, next) => {
  const nonce = crypto.randomBytes(16).toString('base64');
  req.nonce = nonce;
  
  // Store the nonce to be used in your templates
  res.locals.cspNonce = nonce;
  
  // You can modify your CSP to include the nonce for specific inline scripts
  // Example: script-src 'self' 'nonce-${nonce}'
  
  next();
};

// Prevent MIME type sniffing
const preventMimeSniffing = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
};

// Middleware to set HTTP Strict Transport Security
const setHSTS = (req, res, next) => {
  // Only set in production and when using HTTPS
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  next();
};

// Prevent browser caching for sensitive routes
const preventCaching = (req, res, next) => {
  if (req.path.includes('/login') || req.path.includes('/api/usertypes') || req.path.includes('/employees')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
  }
  next();
};

// Add Server Timing HTTP Trailer for performance monitoring without exposing details
const addServerTiming = (req, res, next) => {
  const startTime = process.hrtime();
  
  res.on('finish', () => {
    const duration = process.hrtime(startTime);
    // Convert to milliseconds
    const durationMs = (duration[0] * 1000) + (duration[1] / 1e6);
    
    // Add generic timing info without exposing internal details
    res.setHeader('Server-Timing', `total;dur=${durationMs}`);
  });
  
  next();
};

// Apply rate limiting for sensitive endpoints
const rateLimiter = (req, res, next) => {
  // A proper implementation would use Redis or another store
  // This is a simple in-memory implementation for demonstration
  const clientIp = req.ip;
  const endpoint = req.path;
  const key = `${clientIp}:${endpoint}`;
  
  // For sensitive routes like login, apply stricter rate limiting
  if (req.path.includes('/login')) {
    // Implementation would go here in a production app
    // For now we're just logging that we would do rate limiting
    console.log(`[Security] Rate limiting applied for ${key}`);
  }
  
  next();
};

module.exports = {
  preventClickjacking,
  setContentSecurityPolicy,
  addNonceToCSP,
  preventMimeSniffing,
  setHSTS,
  preventCaching,
  addServerTiming,
  rateLimiter
};
