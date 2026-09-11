const express = require('express');
const {
  createSupplier, getSuppliers, getSupplier, updateSupplier, deleteSupplier,
} = require('../controllers/supplierController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.route('/').post(createSupplier).get(getSuppliers);
router.route('/:id').get(getSupplier).put(updateSupplier).delete(deleteSupplier);

module.exports = router;