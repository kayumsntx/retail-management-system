const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Please login to continue' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    // 🔒 Multi-tenant security check:
    // If a subdomain business was detected, the logged-in user MUST belong to it.
    // (Super admins are exempt from this rule.)
    if (
      req.business &&
      req.user.role !== 'super_admin' &&
      String(req.user.businessId) !== String(req.business._id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this business',
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};