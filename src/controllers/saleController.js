const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const mongoose = require('mongoose');

// @desc    Create a new sale
// @route   POST /api/sales
exports.createSale = async (req, res) => {
  try {
    const {
      invoiceNo, customerId, items, discount = 0, tax = 0, shipping = 0,
      paidAmount = 0, paymentMethod = 'cash', saleDate, note,
    } = req.body;

    const businessId = req.user.businessId;

    if (!businessId) {
      return res.status(400).json({ success: false, message: 'No business linked to your account' });
    }

    const existing = await Sale.findOne({ invoiceNo, businessId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Invoice number already exists' });
    }

    const customer = await Customer.findOne({ _id: customerId, businessId });
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    let subtotal = 0;
    const processedItems = [];

    for (const item of items) {
      const product = await Product.findOne({ _id: item.productId, businessId });
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.productId}` });
      }

      // Stock check
      if (product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}`,
        });
      }

      const itemSubtotal = item.quantity * item.unitPrice;
      subtotal += itemSubtotal;

      processedItems.push({
        productId: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        purchasePrice: product.purchasePrice, // snapshot for profit
        subtotal: itemSubtotal,
      });
    }

    const grandTotal = subtotal - discount + tax + shipping;
    const dueAmount = grandTotal - paidAmount;
    const changeAmount = dueAmount < 0 ? Math.abs(dueAmount) : 0;

    let paymentStatus = 'due';
    if (paidAmount >= grandTotal) paymentStatus = 'paid';
    else if (paidAmount > 0) paymentStatus = 'partial';

    const sale = await Sale.create({
      invoiceNo,
      customerId,
      items: processedItems,
      subtotal,
      discount,
      tax,
      shipping,
      grandTotal,
      paidAmount,
      dueAmount: dueAmount > 0 ? dueAmount : 0,
      changeAmount,
      paymentMethod,
      paymentStatus,
      saleDate: saleDate || Date.now(),
      note,
      businessId,
      createdBy: req.user.id,
    });

    // Stock decrement
    for (const item of processedItems) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -item.quantity },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Sale recorded and stock updated successfully',
      sale,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all sales
// @route   GET /api/sales
exports.getSales = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { search, paymentStatus, from, to, page = 1, limit = 20 } = req.query;

    const query = { businessId };

    if (search) {
      query.$or = [{ invoiceNo: { $regex: search, $options: 'i' } }];
    }
    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (from || to) {
      query.saleDate = {};
      if (from) query.saleDate.$gte = new Date(from);
      if (to) query.saleDate.$lte = new Date(to);
    }

    const sales = await Sale.find(query)
      .populate('customerId', 'name phone')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Sale.countDocuments(query);

    res.status(200).json({
      success: true,
      count: sales.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      sales,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get a single sale
// @route   GET /api/sales/:id
exports.getSale = async (req, res) => {
  try {
    const sale = await Sale.findOne({
      _id: req.params.id,
      businessId: req.user.businessId,
    })
      .populate('customerId', 'name phone email address')
      .populate('items.productId', 'name sku unit');

    if (!sale) return res.status(404).json({ success: false, message: 'Sale not found' });

    res.status(200).json({ success: true, sale });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add payment to a sale
// @route   PUT /api/sales/:id/payment
exports.addPayment = async (req, res) => {
  try {
    const { amount, paymentMethod } = req.body;
    const businessId = req.user.businessId;

    const sale = await Sale.findOne({ _id: req.params.id, businessId });
    if (!sale) return res.status(404).json({ success: false, message: 'Sale not found' });

    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than 0' });
    }
    if (amount > sale.dueAmount) {
      return res.status(400).json({ success: false, message: 'Amount exceeds due balance' });
    }

    sale.paidAmount += Number(amount);
    sale.dueAmount = sale.grandTotal - sale.paidAmount;

    if (sale.dueAmount <= 0) sale.paymentStatus = 'paid';
    else if (sale.paidAmount > 0) sale.paymentStatus = 'partial';

    if (paymentMethod) sale.paymentMethod = paymentMethod;

    await sale.save();

    res.status(200).json({ success: true, message: 'Payment added successfully', sale });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a sale (restore stock)
// @route   DELETE /api/sales/:id
exports.deleteSale = async (req, res) => {
  try {
    const sale = await Sale.findOne({
      _id: req.params.id,
      businessId: req.user.businessId,
    });

    if (!sale) return res.status(404).json({ success: false, message: 'Sale not found' });

    // Restore stock
    for (const item of sale.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }

    await sale.deleteOne();

    res.status(200).json({ success: true, message: 'Sale deleted and stock restored' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Sales summary (Total Sales, Due, Profit)
// @route   GET /api/sales/summary
exports.getSaleSummary = async (req, res) => {
  try {
    const businessId = mongoose.Types.ObjectId.createFromHexString(
      req.user.businessId.toString()
    );

    const result = await Sale.aggregate([
      { $match: { businessId } },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$grandTotal' },
          totalPaid: { $sum: '$paidAmount' },
          totalDue: { $sum: '$dueAmount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = result[0] || { totalSales: 0, totalPaid: 0, totalDue: 0, count: 0 };
    delete summary._id;

    res.status(200).json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Profit report (last 30 days optional)
// @route   GET /api/sales/profit
exports.getProfitReport = async (req, res) => {
  try {
    const businessId = mongoose.Types.ObjectId.createFromHexString(
      req.user.businessId.toString()
    );

    const result = await Sale.aggregate([
      { $match: { businessId } },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$items.subtotal' },
          totalCost: { $sum: { $multiply: ['$items.purchasePrice', '$items.quantity'] } },
          totalItemsSold: { $sum: '$items.quantity' },
        },
      },
    ]);

    const data = result[0] || { totalRevenue: 0, totalCost: 0, totalItemsSold: 0 };
    data.profit = data.totalRevenue - data.totalCost;
    delete data._id;

    res.status(200).json({ success: true, profit: data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};