const { z } = require('zod');

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(1),
  phone_number: z.string().min(3),
  address: z.string().min(1),
  city: z.string().min(1),
  postal_code: z.string().min(1).optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const productCreateSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().positive(),
  category: z.enum(['Electronics', 'Clothing', 'Food', 'Books', 'Toys']),
  brand: z.string().min(1),
  stock: z.number().int().nonnegative().default(0),
  image_url: z.string().url().optional(),
});

const productUpdateSchema = productCreateSchema.partial();

const orderCreateSchema = z.object({
  items: z.array(z.object({
    product_id: z.number().int().positive(),
    quantity: z.number().int().positive(),
  })).min(1),
  shipping_address: z.string().min(1),
  payment_method: z.enum(['cash', 'card', 'bank_transfer']).default('cash'),
});

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
});

const orderPaySchema = z.object({
  payment_method: z.enum(['cash', 'card', 'bank_transfer']).default('cash'),
});

const validate = (schema, pick = 'body') => (req, res, next) => {
  try {
    const data = schema.parse(req[pick]);
    req[pick] = data;
    next();
  } catch (err) {
    const error = new Error('Validation error');
    error.status = 422;
    error.details = err.errors || err.message;
    next(error);
  }
};

module.exports = {
  registerSchema,
  loginSchema,
  productCreateSchema,
  productUpdateSchema,
  orderCreateSchema,
  orderStatusSchema,
  orderPaySchema,
  validate,
};
