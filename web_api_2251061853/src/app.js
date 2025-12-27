require('express-async-errors');
const express = require('express');
const cors = require('cors');
const { errorHandler, notFound } = require('./errors/handler');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
// Uncomment for debugging: const morgan = require('morgan');
// app.use(morgan('dev'));

// Health check
app.get('/', (req, res) => {
  res.json({ success: true, message: 'web_api_2251061853 OK' });
});

// Routes
try {
  const authRoutes = require('./routes/auth');
  const customerRoutes = require('./routes/customers');
  const productRoutes = require('./routes/products');
  const orderRoutes = require('./routes/orders');

  app.use('/api/auth', authRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
} catch (err) {
  console.error('Error loading routes:', err.message);
  throw err;
}

// 404 handler
app.use(notFound);

// Error handler (must be last)
app.use(errorHandler);

module.exports = app;
