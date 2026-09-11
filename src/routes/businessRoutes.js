const express = require('express');
const { createBusiness, getMyBusiness, updateBusiness } = require('../controllers/businessController');
const { protect } = require('../middleware/auth');

const router = express.Router();


router.post('/', protect, createBusiness);
router.get('/my', protect, getMyBusiness);
router.put('/:id', protect, updateBusiness);

module.exports = router;