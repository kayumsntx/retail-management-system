const express = require('express');
const {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
} = require('../controllers/productController');
const { protect } = require('../middleware/auth');

const router = express.Router();


router.use(protect);

router.route('/')
  .post(createProduct)
  .get(getProducts);

router.get('/alerts/low-stock', getLowStockProducts);

router.route('/:id')
  .get(getProduct)
  .put(updateProduct)
  .delete(deleteProduct);

module.exports = router;