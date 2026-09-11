const express = require('express');
const {
  createSale,
  getSales,
  getSale,
  addPayment,
  deleteSale,
  getSaleSummary,
  getProfitReport,
} = require('../controllers/saleController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/')
  .post(createSale)
  .get(getSales);

// Special routes (must come before /:id)
router.get('/summary', getSaleSummary);
router.get('/profit', getProfitReport);
router.put('/:id/payment', addPayment);

router.route('/:id')
  .get(getSale)
  .delete(deleteSale);

module.exports = router;