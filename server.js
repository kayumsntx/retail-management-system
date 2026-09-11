require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');

// Middlewares
const { detectSubdomain } = require('./src/middleware/subdomain');

// Routes
const authRoutes = require('./src/routes/authRoutes');
const businessRoutes = require('./src/routes/businessRoutes');
const productRoutes = require('./src/routes/productRoutes');
const supplierRoutes = require('./src/routes/supplierRoutes');
const purchaseRoutes = require('./src/routes/purchaseRoutes');
const customerRoutes = require('./src/routes/customerRoutes');
const saleRoutes = require('./src/routes/saleRoutes');
const publicRoutes = require('./src/routes/publicRoutes');

// Connect to DB
connectDB();

const app = express();

// Global middlewares
app.use(cors());
app.use(express.json());

// 🔑 Subdomain detection (must come before routes)
app.use(detectSubdomain);

// Health check
app.get('/', (req, res) => {
  res.send('Retail Management System API is running');
});

// API Routes
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/products', productRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales', saleRoutes);

// Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running at: http://localhost:${PORT}`);
});