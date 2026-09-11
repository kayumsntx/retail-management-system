const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');


// @route   POST /api/purchases
exports.createPurchase = async (req, res) => {
  try {
    const {
      invoiceNo, supplierId, items, discount = 0, tax = 0, shipping = 0,
      paidAmount = 0, paymentMethod = 'cash', purchaseDate, note,
    } = req.body;

    const businessId = req.user.businessId;

    if (!businessId) {
      return res.status(400).json({ success: false, message: 'business link not found' });
    }

    // invoiceNo আগে থেকে আছে কিনা
    const existing = await Purchase.findOne({ invoiceNo, businessId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Invoice number already exists' });
    }

    // Supplier যাচাই
    const supplier = await Supplier.findOne({ _id: supplierId, businessId });
    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' });
    }

    // প্রতিটি আইটেম প্রসেস করা ও সাবটোটাল হিসাব করা
    let subtotal = 0;
    const processedItems = [];

    for (const item of items) {
      const product = await Product.findOne({ _id: item.productId, businessId });
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.productId}` });
      }

      const itemSubtotal = item.quantity * item.unitPrice;
      subtotal += itemSubtotal;

      processedItems.push({
        productId: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: itemSubtotal,
      });
    }

 
    const grandTotal = subtotal - discount + tax + shipping;
    const dueAmount = grandTotal - paidAmount;

    let paymentStatus = 'due';
    if (paidAmount >= grandTotal) paymentStatus = 'paid';
    else if (paidAmount > 0) paymentStatus = 'partial';

 
    const purchase = await Purchase.create({
      invoiceNo,
      supplierId,
      items: processedItems,
      subtotal,
      discount,
      tax,
      shipping,
      grandTotal,
      paidAmount,
      dueAmount,
      paymentMethod,
      paymentStatus,
      purchaseDate: purchaseDate || Date.now(),
      note,
      businessId,
      createdBy: req.user.id,
    });

    
    for (const item of processedItems) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }

    res.status(201).json({
      success: true,
      message: 'purchase created successfully and stock updated',
      purchase,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   GET /api/purchases
exports.getPurchases = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { search, paymentStatus, from, to, page = 1, limit = 20 } = req.query;

    const query = { businessId };

    if (search) {
      query.$or = [
        { invoiceNo: { $regex: search, $options: 'i' } },
      ];
    }

    if (paymentStatus) query.paymentStatus = paymentStatus;

    if (from || to) {
      query.purchaseDate = {};
      if (from) query.purchaseDate.$gte = new Date(from);
      if (to) query.purchaseDate.$lte = new Date(to);
    }

    const purchases = await Purchase.find(query)
      .populate('supplierId', 'name phone')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Purchase.countDocuments(query);

    res.status(200).json({
      success: true,
      count: purchases.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      purchases,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   GET /api/purchases/:id
exports.getPurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findOne({
      _id: req.params.id,
      businessId: req.user.businessId,
    })
      .populate('supplierId', 'name phone email address')
      .populate('items.productId', 'name sku unit');

    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Purchase not found' });
    }

    res.status(200).json({ success: true, purchase });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   PUT /api/purchases/:id/payment
exports.addPayment = async (req, res) => {
  try {
    const { amount, paymentMethod } = req.body;
    const businessId = req.user.businessId;

    const purchase = await Purchase.findOne({ _id: req.params.id, businessId });
    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Purchase not found' });
    }

    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than 0' });
    }

    if (amount > purchase.dueAmount) {
      return res.status(400).json({ success: false, message: 'Amount exceeds due amount' });
    }

    purchase.paidAmount += Number(amount);
    purchase.dueAmount = purchase.grandTotal - purchase.paidAmount;

    if (purchase.dueAmount <= 0) purchase.paymentStatus = 'paid';
    else if (purchase.paidAmount > 0) purchase.paymentStatus = 'partial';

    if (paymentMethod) purchase.paymentMethod = paymentMethod;

    await purchase.save();

    res.status(200).json({ success: true, message: 'Payment added successfully', purchase });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    ক্রয় ডিলিট করা (স্টক ফিরিয়ে নেওয়া সহ)
// @route   DELETE /api/purchases/:id
exports.deletePurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findOne({
      _id: req.params.id,
      businessId: req.user.businessId,
    });

    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Purchase not found' });
    }

  
    for (const item of purchase.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -item.quantity },
      });
    }

    await purchase.deleteOne();

    res.status(200).json({ success: true, message: 'Purchase deleted successfully and stock updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// @route   GET /api/purchases/summary
exports.getPurchaseSummary = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const result = await Purchase.aggregate([
      { $match: { businessId: require('mongoose').Types.ObjectId.createFromHexString(businessId.toString()) } },
      {
        $group: {
          _id: null,
          totalPurchases: { $sum: '$grandTotal' },
          totalPaid: { $sum: '$paidAmount' },
          totalDue: { $sum: '$dueAmount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = result[0] || { totalPurchases: 0, totalPaid: 0, totalDue: 0, count: 0 };
    delete summary._id;

    res.status(200).json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};