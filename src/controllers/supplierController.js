const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');


// @route   POST /api/suppliers
exports.createSupplier = async (req, res) => {
  try {
    const { name, phone, email, address, company, openingBalance } = req.body;

    const supplier = await Supplier.create({
      name, phone, email, address, company, openingBalance,
      businessId: req.user.businessId,
    });

    res.status(201).json({ success: true, message: 'Supplier Created Successfully', supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   GET /api/suppliers
exports.getSuppliers = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = { businessId: req.user.businessId };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
      ];
    }

    const suppliers = await Supplier.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Supplier.countDocuments(query);

    res.status(200).json({ success: true, total, page: Number(page), suppliers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   GET /api/suppliers/:id
exports.getSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOne({
      _id: req.params.id,
      businessId: req.user.businessId,
    });

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier Not Found' });
    }


    const purchases = await Purchase.find({
      supplierId: supplier._id,
      businessId: req.user.businessId,
    }).sort({ createdAt: -1 });


    const totalPurchase = purchases.reduce((sum, p) => sum + p.grandTotal, 0);
    const totalPaid = purchases.reduce((sum, p) => sum + p.paidAmount, 0);
    const totalDue = purchases.reduce((sum, p) => sum + p.dueAmount, 0);

    res.status(200).json({
      success: true,
      supplier,
      summary: {
        totalPurchase,
        totalPaid,
        totalDue,
        purchaseCount: purchases.length,
      },
      purchases,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   PUT /api/suppliers/:id
exports.updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, businessId: req.user.businessId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });

    res.status(200).json({ success: true, supplier });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   DELETE /api/suppliers/:id
exports.deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user.businessId,
    });

    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' });

    res.status(200).json({ success: true, message: 'Supplier Deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};