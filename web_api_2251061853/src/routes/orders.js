const express = require('express');
const prisma = require('../db');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { validate, orderCreateSchema, orderStatusSchema, orderPaySchema } = require('../utils/validators');
const { ApiError } = require('../errors/handler');

const router = express.Router();

// Helper: build new order number
async function buildOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStr = `${y}${m}${d}`;
  const todayCount = await prisma.orders.count({
    where: {
      order_date: {
        gte: new Date(`${y}-${m}-${d}T00:00:00.000Z`),
      },
    },
  });
  const seq = String(todayCount + 1).padStart(3, '0');
  return `ORD-${dateStr}-${seq}`;
}

// Create order (auth required)
router.post('/', authenticate, validate(orderCreateSchema), async (req, res) => {
  const { items, shipping_address, payment_method } = req.body;
  // Aggregate quantities per product_id (handles duplicates safely)
  const qtyByProductId = new Map();
  for (const item of items) {
    qtyByProductId.set(item.product_id, (qtyByProductId.get(item.product_id) || 0) + item.quantity);
  }

  // Check stock and get products
  const productIds = Array.from(qtyByProductId.keys());
  const products = await prisma.products.findMany({ where: { id: { in: productIds } } });
  const productMap = new Map(products.map(p => [p.id, p]));

  for (const [productId, qty] of qtyByProductId.entries()) {
    const p = productMap.get(productId);
    if (!p) throw new ApiError(400, `Product ${productId} not found`);
    if (p.stock < qty) throw new ApiError(400, `Insufficient stock for product ${p.name}`);
  }

  const order_number = await buildOrderNumber();

  const shipping_fee = 30000;

  const created = await prisma.$transaction(async (tx) => {
    let subtotal = 0;

    // Create order with placeholder costs first
    const order = await tx.orders.create({
      data: {
        customer_id: req.user.id,
        order_number,
        subtotal: 0,
        shipping_fee,
        total: 0,
        shipping_address,
        status: 'pending',
        payment_method,
        payment_status: 'pending',
      },
    });

    // Create items and adjust stock
    for (const item of items) {
      const p = productMap.get(item.product_id);
      const price = p.price; // snapshot at time of order

      await tx.order_items.create({
        data: { order_id: order.id, product_id: p.id, quantity: item.quantity, price },
      });

      await tx.products.update({
        where: { id: p.id },
        data: { stock: { decrement: item.quantity } },
      });

      subtotal += Number(price) * item.quantity;
    }

    const total = subtotal + shipping_fee;
    const updatedOrder = await tx.orders.update({ where: { id: order.id }, data: { subtotal, total } });
    return updatedOrder;
  });

  const full = await prisma.orders.findUnique({ where: { id: created.id }, include: { order_items: { include: { product: true } } } });
  res.status(201).json({ success: true, data: full });
});

// Get order by id (include items)
router.get('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const order = await prisma.orders.findUnique({ where: { id }, include: { order_items: { include: { product: true } } } });
  if (!order) throw new ApiError(404, 'Order not found');
  // Only owner or admin can view
  const isOwner = order.customer_id === req.user.id;
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const isAdmin = req.user.email && adminEmails.includes(req.user.email.toLowerCase());
  if (!isOwner && !isAdmin) throw new ApiError(403, 'Forbidden');
  res.json({ success: true, data: order });
});

// Update order status
router.put('/:id/status', authenticate, validate(orderStatusSchema), async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const order = await prisma.orders.findUnique({ where: { id }, include: { order_items: true } });
  if (!order) throw new ApiError(404, 'Order not found');

  const { status } = req.body;
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const isAdmin = req.user.email && adminEmails.includes(req.user.email.toLowerCase());
  const isOwner = order.customer_id === req.user.id;

  if (!(isAdmin || (isOwner && status === 'cancelled'))) {
    throw new ApiError(403, 'Only admin or the customer can cancel their order');
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (status === 'cancelled' && order.status !== 'cancelled') {
      // Restock
      for (const item of order.order_items) {
        await tx.products.update({
          where: { id: item.product_id },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
    return tx.orders.update({ where: { id }, data: { status } });
  });

  res.json({ success: true, data: updated });
});

// Pay order
router.post('/:id/pay', authenticate, validate(orderPaySchema), async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const order = await prisma.orders.findUnique({ where: { id } });
  if (!order) throw new ApiError(404, 'Order not found');
  // Owner only or admin
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const isAdmin = req.user.email && adminEmails.includes(req.user.email.toLowerCase());
  const isOwner = order.customer_id === req.user.id;
  if (!(isOwner || isAdmin)) throw new ApiError(403, 'Forbidden');

  // Fake card validation if card method
  if (req.body.payment_method === 'card') {
    // Simulate approval
  }

  const updated = await prisma.orders.update({ where: { id }, data: { payment_status: 'paid', payment_method: req.body.payment_method } });
  res.json({ success: true, data: updated });
});

// Admin: list by status
router.get('/', authenticate, requireAdmin, async (req, res) => {
  const status = req.query.status;
  const where = status ? { status } : {};
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.orders.findMany({ where, skip, take: limit, include: { customer: true }, orderBy: { id: 'desc' } }),
    prisma.orders.count({ where }),
  ]);
  res.json({ success: true, data: items, page, limit, total });
});

module.exports = router;
