const express = require('express');
const { getBusinessInfo } = require('../controllers/publicController');

const router = express.Router();

// No auth needed — but requires a valid subdomain
router.get('/business-info', getBusinessInfo);

module.exports = router;