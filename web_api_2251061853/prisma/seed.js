require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding start...');

  // Clear existing
  await prisma.order_items.deleteMany();
  await prisma.orders.deleteMany();
  await prisma.products.deleteMany();
  await prisma.customers.deleteMany();

  const password = await bcrypt.hash('Password@123', 10);
  const adminPassword = await bcrypt.hash('Admin@123', 10);

  // 5 customers (1 admin email)
  const customers = await prisma.$transaction([
    prisma.customers.create({ data: { email: 'admin@example.com', password: adminPassword, full_name: 'Admin User', phone_number: '0123456789', address: '1 Admin St', city: 'Hanoi', postal_code: '10000' } }),
    prisma.customers.create({ data: { email: 'alice@example.com', password, full_name: 'Alice', phone_number: '0901111222', address: '12 A St', city: 'Hanoi', postal_code: '10001' } }),
    prisma.customers.create({ data: { email: 'bob@example.com', password, full_name: 'Bob', phone_number: '0901111333', address: '34 B St', city: 'HCM', postal_code: '70001' } }),
    prisma.customers.create({ data: { email: 'carol@example.com', password, full_name: 'Carol', phone_number: '0901111444', address: '56 C St', city: 'Da Nang', postal_code: '55000' } }),
    prisma.customers.create({ data: { email: 'dave@example.com', password, full_name: 'Dave', phone_number: '0901111555', address: '78 D St', city: 'Hai Phong', postal_code: '18000' } }),
  ]);

  // 15 products
  const productsData = Array.from({ length: 15 }).map((_, i) => ({
    name: `Product ${i + 1}`,
    description: `Description for product ${i + 1}`,
    price: 100000 + i * 5000,
    category: ['Electronics', 'Clothing', 'Food', 'Books', 'Toys'][i % 5],
    brand: ['Apple', 'Nike', 'Local', 'Penguin', 'Lego'][i % 5],
    stock: 50 + (i % 5) * 10,
    image_url: 'https://via.placeholder.com/300',
    rating: 4.0,
    review_count: 10 + i,
    is_available: true,
  }));
  const products = await prisma.products.createMany({ data: productsData });
  console.log(`Inserted products: ${products.count}`);

  const allProducts = await prisma.products.findMany();

  // 8 orders with items for different customers
  for (let i = 0; i < 8; i++) {
    const customer = customers[(i % customers.length)];
    const order_number = `ORD-20241227-${String(i + 1).padStart(3, '0')}`;
    const shipping_fee = 30000;
    const picked = [allProducts[i], allProducts[(i + 3) % allProducts.length]];

    await prisma.$transaction(async (tx) => {
      const order = await tx.orders.create({
        data: {
          customer_id: customer.id,
          order_number,
          subtotal: 0,
          shipping_fee,
          total: 0,
          shipping_address: `${i + 1} Seed St, City`,
          status: 'pending',
          payment_status: 'pending',
          payment_method: 'cash',
        },
      });
      let subtotal = 0;
      for (const p of picked) {
        const qty = (i % 3) + 1;
        await tx.order_items.create({ data: { order_id: order.id, product_id: p.id, quantity: qty, price: p.price } });
        await tx.products.update({ where: { id: p.id }, data: { stock: p.stock - qty } });
        subtotal += Number(p.price) * qty;
      }
      await tx.orders.update({ where: { id: order.id }, data: { subtotal, total: subtotal + shipping_fee } });
    });
  }

  console.log('Seeding done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
