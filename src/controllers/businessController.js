const Business = require('../models/Business');
const User = require('../models/User');


// @route   POST /api/business
exports.createBusiness = async (req, res) => {
  try {
    const { name, subdomain, address, phone, email } = req.body;
    const ownerId = req.user.id; 

   
    const existingBusiness = await Business.findOne({ subdomain });
    if (existingBusiness) {
      return res.status(400).json({ success: false, message: 'এই সাব-ডোমেইনটি ইতিমধ্যেই ব্যবহৃত হচ্ছে' });
    }

    
    const business = await Business.create({
      name,
      subdomain,
      address,
      phone,
      email,
      owner: ownerId,
    });

   
    await User.findByIdAndUpdate(ownerId, { businessId: business._id });

    res.status(201).json({
      success: true,
      message: 'Business created successfully',
      business,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   GET /api/business/my
exports.getMyBusiness = async (req, res) => {
  try {
    const business = await Business.findOne({ owner: req.user.id });
    if (!business) {
      return res.status(404).json({ success: false, message: 'কোন ব্যবসা পাওয়া যায়নি' });
    }
    res.status(200).json({ success: true, business });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   PUT /api/business/:id
exports.updateBusiness = async (req, res) => {
  try {
    const { name, logo, themeColor, address, phone, email } = req.body;

    const business = await Business.findByIdAndUpdate(
      req.params.id,
      { name, logo, themeColor, address, phone, email },
      { new: true, runValidators: true }
    );

    if (!business) {
      return res.status(404).json({ success: false, message: 'ব্যবসা পাওয়া যায়নি' });
    }

    res.status(200).json({ success: true, business });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};