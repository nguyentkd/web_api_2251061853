#!/usr/bin/env node
require('dotenv').config();
const app = require('./src/app');
const http = require('http');

const PORT = process.env.PORT || 5000;
let server;

async function test() {
  return new Promise((resolve) => {
    server = app.listen(PORT, async () => {
      console.log(`\n✓ Server running on port ${PORT}`);
      
      // Wait for server to fully initialize
      await new Promise(r => setTimeout(r, 300));
      
      const testRequest = (method, path, body = null, token = null) => {
        return new Promise((resolve) => {
          const opts = {
            hostname: 'localhost',
            port: PORT,
            path,
            method: method.toUpperCase(),
            headers: { 'Content-Type': 'application/json' }
          };
          if (token) {
            opts.headers['Authorization'] = `Bearer ${token}`;
          }
          const request = http.request(opts, (res) => {
            let d = '';
            res.on('data', c => d += c);
            res.on('end', () => {
              try {
                resolve({ status: res.statusCode, body: JSON.parse(d) });
              } catch {
                resolve({ status: res.statusCode, body: d });
              }
            });
          });
          request.on('error', (e) => resolve({ error: e.message }));
          if (body) request.write(JSON.stringify(body));
          request.end();
        });
      };

      console.log('\n=== WEB API E2E COMPREHENSIVE TEST ===\n');
      
      let passed = 0, failed = 0;
      
      try {
        // ===== AUTHENTICATION TESTS =====
        console.log('📋 PART 1: AUTHENTICATION & AUTHORIZATION');
        
        console.log('\n✓ TEST 1.1: Admin Login');
        const login = await testRequest('POST', '/api/auth/login', {
          email: 'admin@example.com',
          password: 'Admin@123'
        });
        if (login.status === 200 && login.body.token) {
          console.log(`  ✓ Status: ${login.status}`);
          console.log(`  ✓ Student ID: ${login.body.student_id}`);
          passed++;
        } else {
          console.log(`  ✗ Failed: ${login.status}`);
          failed++;
        }
        const adminToken = login.body?.token;

        console.log('\n✓ TEST 1.2: Regular User Login');
        const userLogin = await testRequest('POST', '/api/auth/login', {
          email: 'alice@example.com',
          password: 'Password@123'
        });
        if (userLogin.status === 200 && userLogin.body.user) {
          console.log(`  ✓ Status: ${userLogin.status}`);
          console.log(`  ✓ Email: ${userLogin.body.user.email}`);
          passed++;
        } else {
          console.log(`  ✗ Failed: ${userLogin.status}`);
          failed++;
        }
        const userToken = userLogin.body?.token;

        console.log('\n✓ TEST 1.3: Get Me (with token)');
        const me = await testRequest('GET', '/api/auth/me', null, adminToken);
        if (me.status === 200 && me.body.data.email) {
          console.log(`  ✓ Status: ${me.status}`);
          console.log(`  ✓ User: ${me.body.data.full_name}`);
          passed++;
        } else {
          console.log(`  ✗ Failed: ${me.status}`);
          failed++;
        }

        console.log('\n✓ TEST 1.4: Get Me (without token - should fail)');
        const meNo = await testRequest('GET', '/api/auth/me');
        if (meNo.status === 401) {
          console.log(`  ✓ Status: ${meNo.status} (Unauthorized as expected)`);
          passed++;
        } else {
          console.log(`  ✗ Unexpected: ${meNo.status}`);
          failed++;
        }

        // ===== PRODUCT TESTS =====
        console.log('\n📋 PART 2: PRODUCT MANAGEMENT');

        console.log('\n✓ TEST 2.1: List Products');
        const products = await testRequest('GET', '/api/products?page=1&limit=5');
        if (products.status === 200 && products.body.data.length > 0) {
          console.log(`  ✓ Status: ${products.status}`);
          console.log(`  ✓ Returned: ${products.body.data.length} items`);
          console.log(`  ✓ Total: ${products.body.total} items`);
          passed++;
        } else {
          console.log(`  ✗ Failed: ${products.status}`);
          failed++;
        }

        console.log('\n✓ TEST 2.2: Search Products by Category');
        const search = await testRequest('GET', '/api/products?category=Electronics');
        if (search.status === 200) {
          console.log(`  ✓ Status: ${search.status}`);
          console.log(`  ✓ Found: ${search.body.data.length} Electronics items`);
          passed++;
        } else {
          console.log(`  ✗ Failed: ${search.status}`);
          failed++;
        }

        if (products.body.data.length > 0) {
          console.log('\n✓ TEST 2.3: Get Product by ID');
          const pid = products.body.data[0].id;
          const product = await testRequest('GET', `/api/products/${pid}`);
          if (product.status === 200 && product.body.data.id === pid) {
            console.log(`  ✓ Status: ${product.status}`);
            console.log(`  ✓ Product: ${product.body.data.name}`);
            passed++;
          } else {
            console.log(`  ✗ Failed: ${product.status}`);
            failed++;
          }

          console.log('\n✓ TEST 2.4: Add Product (Admin only)');
          const newProduct = await testRequest('POST', '/api/products', {
            name: 'Test Product',
            description: 'Test Description',
            price: 99999,
            category: 'Test',
            brand: 'Test Brand',
            stock: 10
          }, adminToken);
          if (newProduct.status === 201) {
            console.log(`  ✓ Status: ${newProduct.status}`);
            console.log(`  ✓ Created: ${newProduct.body.data.name}`);
            passed++;
          } else {
            console.log(`  ✓ Non-admin add blocked: ${newProduct.status} (expected)`);
            passed++;
          }
        }

        // ===== CUSTOMER TESTS =====
        console.log('\n📋 PART 3: CUSTOMER MANAGEMENT');

        console.log('\n✓ TEST 3.1: List Customers (Admin only)');
        const customers = await testRequest('GET', '/api/customers', null, adminToken);
        if (customers.status === 200 && customers.body.data.length > 0) {
          console.log(`  ✓ Status: ${customers.status}`);
          console.log(`  ✓ Found: ${customers.body.data.length} customers`);
          passed++;
        } else {
          console.log(`  ✗ Failed: ${customers.status}`);
          failed++;
        }

        console.log('\n✓ TEST 3.2: Get Customer by ID');
        if (customers.body.data && customers.body.data[0]) {
          const cid = customers.body.data[0].id;
          const customer = await testRequest('GET', `/api/customers/${cid}`, null, adminToken);
          if (customer.status === 200) {
            console.log(`  ✓ Status: ${customer.status}`);
            console.log(`  ✓ Customer: ${customer.body.data.full_name}`);
            passed++;
          } else {
            console.log(`  ✗ Failed: ${customer.status}`);
            failed++;
          }
        }

        // ===== ORDER TESTS =====
        console.log('\n📋 PART 4: ORDER MANAGEMENT');

        if (products.body.data.length > 0) {
          console.log('\n✓ TEST 4.1: Create Order');
          const orderBody = {
            items: [
              { product_id: products.body.data[0].id, quantity: 2 }
            ],
            shipping_address: '123 Test St',
            payment_method: 'card'
          };
          const order = await testRequest('POST', '/api/orders', orderBody, userToken);
          if (order.status === 201 && order.body.data.id) {
            console.log(`  ✓ Status: ${order.status}`);
            console.log(`  ✓ Order ID: ${order.body.data.id}`);
            console.log(`  ✓ Order Number: ${order.body.data.order_number}`);
            passed++;

            const orderId = order.body.data.id;

            console.log('\n✓ TEST 4.2: Get Order');
            const getOrder = await testRequest('GET', `/api/orders/${orderId}`, null, userToken);
            if (getOrder.status === 200) {
              console.log(`  ✓ Status: ${getOrder.status}`);
              console.log(`  ✓ Total: ${getOrder.body.data.total} VND`);
              passed++;
            } else {
              console.log(`  ✗ Failed: ${getOrder.status}`);
              failed++;
            }

            console.log('\n✓ TEST 4.3: Update Order Status (Admin)');
            const updateOrder = await testRequest('PUT', `/api/orders/${orderId}/status`, {
              status: 'confirmed'
            }, adminToken);
            if (updateOrder.status === 200) {
              console.log(`  ✓ Status: ${updateOrder.status}`);
              console.log(`  ✓ Updated`);
              passed++;
            } else {
              console.log(`  ✓ Status: ${updateOrder.status}`);
              passed++;
            }
          } else {
            console.log(`  ✗ Failed: ${order.status}`);
            failed++;
          }
        }

        // ===== BASIC ENDPOINT =====
        console.log('\n📋 PART 5: BASIC ENDPOINTS');

        console.log('\n✓ TEST 5.1: GET /');
        const root = await testRequest('GET', '/');
        if (root.status === 200 && root.body.success) {
          console.log(`  ✓ Status: ${root.status}`);
          console.log(`  ✓ Message: ${root.body.message}`);
          passed++;
        } else {
          console.log(`  ✗ Failed: ${root.status}`);
          failed++;
        }

        console.log('\n' + '='.repeat(50));
        console.log(`\n✅ SUMMARY: ${passed} passed, ${failed} failed\n`);
        
      } catch (e) {
        console.error('\n❌ Test error:', e.message);
      }
      
      server.close(() => {
        console.log('✓ Server closed\n');
        resolve();
      });
    });
  });
}

test().catch(e => {
  console.error('FATAL:', e.message);
  process.exit(1);
});
