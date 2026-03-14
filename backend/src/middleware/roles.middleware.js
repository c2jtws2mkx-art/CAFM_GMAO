// src/middleware/roles.middleware.js

const ROLE_HIERARCHY = {
  admin: 5,
  facility_manager: 4,
  technician: 3,
  cleaner: 2,
  guest: 1,
};

/**
 * Require specific roles. Usage:
 *   router.get('/route', auth, requireRoles('admin', 'facility_manager'), handler)
 */
const requireRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${roles.join(', ')}. Your role: ${req.user.role}`,
      });
    }
    next();
  };
};

/**
 * Require minimum role level. Usage:
 *   router.get('/route', auth, requireMinRole('technician'), handler)
 */
const requireMinRole = (minRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    const userLevel = ROLE_HIERARCHY[req.user.role] || 0;
    const minLevel = ROLE_HIERARCHY[minRole] || 0;
    if (userLevel < minLevel) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Minimum required role: ${minRole}`,
      });
    }
    next();
  };
};

module.exports = { requireRoles, requireMinRole, ROLE_HIERARCHY };
