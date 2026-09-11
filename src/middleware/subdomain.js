const Business = require('../models/Business');

/**
 * Detects the subdomain from the incoming request and attaches
 * the matching Business document to req.business.
 *
 * In development, you can simulate subdomains by sending the
 * header:  X-Subdomain: itzone
 */
const detectSubdomain = async (req, res, next) => {
  try {
    let subdomain = null;

    // 1️⃣ Development / API testing: check custom header first
    if (req.headers['x-subdomain']) {
      subdomain = String(req.headers['x-subdomain']).toLowerCase().trim();
    }
    // 2️⃣ Production: extract from hostname
    else {
      const host = (req.hostname || '').toLowerCase(); // e.g. itzone.domain.com
      const parts = host.split('.');

      // Only treat it as a business subdomain if there are more than 2 parts
      // and it is not a reserved subdomain.
      const reserved = ['www', 'api', 'admin', 'app', 'dashboard', 'localhost'];

      if (parts.length > 2 && !reserved.includes(parts[0])) {
        subdomain = parts[0];
      }
    }

    // If no subdomain detected, just continue (main domain)
    if (!subdomain) {
      req.subdomain = null;
      req.business = null;
      return next();
    }

    // Lookup the business
    const business = await Business.findOne({ subdomain, status: 'active' }).select('-__v');

    if (!business) {
      // Attach the raw subdomain so routes can decide what to do
      req.subdomain = subdomain;
      req.business = null;
      return next();
    }

    // Attach to request
    req.subdomain = subdomain;
    req.business = business;

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional guard: rejects the request if no business was found for the subdomain.
 * Use this on routes that MUST have a valid business context.
 */
const requireBusiness = (req, res, next) => {
  if (!req.business) {
    return res.status(404).json({
      success: false,
      message: `Business not found for subdomain: ${req.subdomain || '(none)'}`,
    });
  }
  next();
};

module.exports = { detectSubdomain, requireBusiness };