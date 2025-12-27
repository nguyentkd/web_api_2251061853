const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../db');
const { validate, registerSchema, loginSchema } = require('../utils/validators');
const { ApiError } = require('../errors/handler');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.post('/register', validate(registerSchema), async (req, res) => {
  const { email, password, full_name, phone_number, address, city, postal_code } = req.body;

  const existed = await prisma.customers.findUnique({ where: { email } });
  if (existed) throw new ApiError(400, 'Email already exists');

  const hashed = await bcrypt.hash(password, 10);
  const created = await prisma.customers.create({
    data: {
      email,
      password: hashed,
      full_name,
      phone_number: phone_number ? phone_number : null,
      address: address ? address : null,
      city: city ? city : null,
      postal_code: postal_code ? postal_code : null,
    },
  });
  const { password: _, ...safe } = created;
  res.status(201).json({ success: true, data: safe });
});

router.post('/login', validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.customers.findUnique({ where: { email } });
  if (!user) throw new ApiError(400, 'Invalid email or password');
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) throw new ApiError(400, 'Invalid email or password');

  const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || 'secret', { expiresIn: '2h' });
  const student_id = process.env.STUDENT_ID || '2251061853';
  const { password: _, ...safe } = user;
  res.json({ success: true, token, student_id, user: safe });
});

router.get('/me', authenticate, async (req, res) => {
  const me = await prisma.customers.findUnique({ where: { id: req.user.id } });
  if (!me) throw new ApiError(404, 'User not found');
  const { password: _, ...safe } = me;
  res.json({ success: true, data: safe });
});

module.exports = router;
