const express = require('express');
const prisma = require('../db');
const { authenticate, requireAdmin, allowSelfOrAdmin } = require('../middlewares/auth');
const { ApiError } = require('../errors/handler');

const router = express.Router();

// List customers (admin only)
router.get('/', authenticate, requireAdmin, async (req, res) => {
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.customers.findMany({ skip, take: limit, orderBy: { id: 'asc' }, select: { password: false, id: true, email: true, full_name: true, phone_number: true, address: true, city: true, postal_code: true, created_at: true, updated_at: true, is_active: true } }),
    prisma.customers.count(),
  ]);
  res.json({ success: true, data: items, page, limit, total });
});

// Get customer by id (admin or self)
router.get('/:id', authenticate, allowSelfOrAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const user = await prisma.customers.findUnique({ where: { id } });
  if (!user) throw new ApiError(404, 'Customer not found');
  const { password: _, ...safe } = user;
  res.json({ success: true, data: safe });
});

// Update customer (admin or self)
router.put('/:id', authenticate, allowSelfOrAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { full_name, phone_number, address, city, postal_code, is_active } = req.body;
  const existed = await prisma.customers.findUnique({ where: { id } });
  if (!existed) throw new ApiError(404, 'Customer not found');
  const updated = await prisma.customers.update({
    where: { id },
    data: { full_name, phone_number, address, city, postal_code, is_active },
  });
  const { password: _, ...safe } = updated;
  res.json({ success: true, data: safe });
});

// Customer's orders
router.get('/:id/orders', authenticate, allowSelfOrAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const skip = (page - 1) * limit;
  const status = req.query.status;

  const where = { customer_id: id };
  if (status) where.status = status;

  const [items, total] = await Promise.all([
    prisma.orders.findMany({
      where,
      skip,
      take: limit,
      orderBy: { id: 'desc' },
      include: { order_items: { include: { product: true } } },
    }),
    prisma.orders.count({ where }),
  ]);
  res.json({ success: true, data: items, page, limit, total });
});

module.exports = router;
