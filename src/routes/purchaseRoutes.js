const express = require('express');
const {
  createPurchase, getPurchases, getPurchase, addPayment, deletePurchase, getPurchaseSummary,
} = require('../controllers/purchaseController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.route('/').post(createPurchase).get(getPurchases);

router.get('/summary', getPurchaseSummary);
router.put('/:id/payment', addPayment);
router.delete('/:id', deletePurchase);
router.get('/:id', getPurchase);

module.exports = router;