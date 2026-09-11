const Business = require('../models/Business');

// @desc    Get public info of the business (by subdomain)
// @route   GET /api/public/business-info
exports.getBusinessInfo = async (req, res) => {
  try {
    if (!req.business) {
      return res.status(404).json({
        success: false,
        message: 'No business found for this subdomain',
      });
    }

    // Only expose non-sensitive fields
    res.status(200).json({
      success: true,
      business: {
        _id: req.business._id,
        name: req.business.name,
        subdomain: req.business.subdomain,
        logo: req.business.logo,
        themeColor: req.business.themeColor,
        currency: req.business.currency,
        address: req.business.address,
        phone: req.business.phone,
        email: req.business.email,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};