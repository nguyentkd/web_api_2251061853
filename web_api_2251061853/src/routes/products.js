const express = require('express');
const prisma = require('../db');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { validate, productCreateSchema, productUpdateSchema } = require('../utils/validators');
const { ApiError } = require('../errors/handler');

const router = express.Router();

function mapProductWhere(query) {
  const where = {};
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
      { brand: { contains: query.search, mode: 'insensitive' } },
    ];
  }
  if (query.category) where.category = query.category;
  if (query.available_only === 'true') where.is_available = true;
  if (query.min_price || query.max_price) {
    where.price = {};
    if (query.min_price) where.price.gte = query.min_price;
    if (query.max_price) where.price.lte = query.max_price;
  }
  return where;
}

// List products with filters
router.get('/', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const skip = (page - 1) * limit;
    const where = mapProductWhere(req.query);
    
    const [items, total] = await Promise.all([
      prisma.products.findMany({ where, skip, take: limit, orderBy: { id: 'asc' } }),
      prisma.products.count({ where }),
    ]);
    
    res.json({ success: true, data: items, page, limit, total });
  } catch (err) {
    console.error('Error in GET /products:', err);
    next(err);
  }
});

router.get('/search', async (req, res) => {
  const where = mapProductWhere(req.query);
  const items = await prisma.products.findMany({ where, orderBy: [{ rating: 'desc' }, { review_count: 'desc' }] });
  res.json({ success: true, data: items });
});

// Get product by id
router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const product = await prisma.products.findUnique({ where: { id } });
  if (!product) throw new ApiError(404, 'Product not found');
  res.json({ success: true, data: product });
});

// Create product (admin only)
router.post('/', authenticate, requireAdmin, validate(productCreateSchema), async (req, res) => {
  const created = await prisma.products.create({ data: req.body });
  res.status(201).json({ success: true, data: created });
});

// Update product (admin only)
router.put('/:id', authenticate, requireAdmin, validate(productUpdateSchema), async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const updated = await prisma.products.update({ where: { id }, data: req.body });
  res.json({ success: true, data: updated });
});

// Delete product (admin only) - only if no order_items where order not delivered
router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const conflict = await prisma.order_items.findFirst({
    where: { product_id: id, order: { NOT: { status: 'delivered' } } },
  });
  if (conflict) throw new ApiError(400, 'Cannot delete: product exists in non-delivered orders');
  await prisma.products.delete({ where: { id } });
  res.json({ success: true });
});

module.exports = router;
