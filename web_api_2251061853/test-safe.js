#!/usr/bin/env node
require('dotenv').config();
const http = require('http');

const PORT = process.env.PORT || 5000;

console.log(`\nConnecting to API on localhost:${PORT}...`);

function makeRequest(method, path, body, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Node-Test',
        'Connection': 'close'
      }
    };
    
    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }
    
    let data = '';
    const req = http.request(options, (res) => {
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: data ? JSON.parse(data) : { raw: data } });
        } catch (e) {
          resolve({ status: res.statusCode, body: { raw: data, error: e.message } });
        }
      });
    });
    
    req.on('error', (err) => {
      reject(new Error(`Request error: ${err.code} - ${err.message}`));
    });
    
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout after 10s'));
    });
    
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function main() {
  console.log('\n=== WEB API E2E TESTS ===\n');
  
  try {
    // Test 1: Login
    console.log('✓ TEST 1: Admin Login');
    const login = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@example.com',
      password: 'Admin@123'
    });
    if (login.status !== 200) throw new Error(`Login failed: ${login.status} ${JSON.stringify(login.body)}`);
    console.log(`  Status: ${login.status}`);
    console.log(`  Student ID: ${login.body.student_id}`);
    console.log(`  Token: ${login.body.token.slice(0, 30)}...`);
    const adminToken = login.body.token;

    // Test 2: Regular User Login  
    console.log('\n✓ TEST 2: User Login');
    const userLogin = await makeRequest('POST', '/api/auth/login', {
      email: 'alice@example.com',
      password: 'Password@123'
    });
    if (userLogin.status !== 200) throw new Error(`User login failed: ${userLogin.status}`);
    console.log(`  Status: ${userLogin.status}`);
    console.log(`  Email: ${userLogin.body.user.email}`);
    const userToken = userLogin.body.token;

    // Test 3: Get Me
    console.log('\n✓ TEST 3: Get Current User (/me)');
    const me = await makeRequest('GET', '/api/auth/me', null, adminToken);
    if (me.status !== 200) throw new Error(`Get me failed: ${me.status}`);
    console.log(`  Status: ${me.status}`);
    console.log(`  User: ${me.body.data.full_name} (${me.body.data.email})`);

    // Test 4: List Products
    console.log('\n✓ TEST 4: List Products');
    const products = await makeRequest('GET', '/api/products?page=1&limit=5');
    if (products.status !== 200) throw new Error(`List products failed: ${products.status}`);
    console.log(`  Status: ${products.status}`);
    console.log(`  Returned: ${products.body.data.length} items`);
    console.log(`  Total in DB: ${products.body.total}`);
    if (products.body.data.length > 0) {
      console.log(`  Sample: ${products.body.data[0].name} - ${products.body.data[0].price} VND`);
    }

    // Test 5: Search Products
    console.log('\n✓ TEST 5: Search Products');
    const search = await makeRequest('GET', '/api/products?category=Electronics&limit=5');
    if (search.status !== 200) throw new Error(`Search failed: ${search.status}`);
    console.log(`  Status: ${search.status}`);
    console.log(`  Found: ${search.body.data.length} Electronics items`);

    // Test 6: Get Product by ID
    if (products.body.data.length > 0) {
      console.log('\n✓ TEST 6: Get Product by ID');
      const pid = products.body.data[0].id;
      const product = await makeRequest('GET', `/api/products/${pid}`);
      if (product.status !== 200) throw new Error(`Get product failed: ${product.status}`);
      console.log(`  Status: ${product.status}`);
      console.log(`  Product: ${product.body.data.name}`);
    }

    // Test 7: List Customers (Admin)
    console.log('\n✓ TEST 7: List Customers (Admin Only)');
    const customers = await makeRequest('GET', '/api/customers', null, adminToken);
    if (customers.status !== 200) throw new Error(`List customers failed: ${customers.status}`);
    console.log(`  Status: ${customers.status}`);
    console.log(`  Found: ${customers.body.data.length} customers`);

    // Test 8: Get Me as User
    console.log('\n✓ TEST 8: Get Current User (User Token)');
    const userMe = await makeRequest('GET', '/api/auth/me', null, userToken);
    if (userMe.status !== 200) throw new Error(`Get user me failed: ${userMe.status}`);
    console.log(`  Status: ${userMe.status}`);
    console.log(`  User: ${userMe.body.data.full_name}`);

    // Test 9: Create Order
    console.log('\n✓ TEST 9: Create Order');
    const orderBody = {
      items: [
        { product_id: products.body.data[0].id, quantity: 2 }
      ],
      shipping_address: '123 Main St, City',
      payment_method: 'card'
    };
    const order = await makeRequest('POST', '/api/orders', orderBody, userToken);
    if (order.status !== 201) throw new Error(`Create order failed: ${order.status} ${JSON.stringify(order.body)}`);
    console.log(`  Status: ${order.status}`);
    console.log(`  Order ID: ${order.body.data.id}`);
    console.log(`  Order Number: ${order.body.data.order_number}`);
    const orderId = order.body.data.id;

    // Test 10: Get Order
    console.log('\n✓ TEST 10: Get Order by ID');
    const getOrder = await makeRequest('GET', `/api/orders/${orderId}`, null, userToken);
    if (getOrder.status !== 200) throw new Error(`Get order failed: ${getOrder.status}`);
    console.log(`  Status: ${getOrder.status}`);
    console.log(`  Order: ${getOrder.body.data.order_number}`);
    console.log(`  Total: ${getOrder.body.data.total} VND`);

    // Test 11: List Orders
    console.log('\n✓ TEST 11: List User Orders');
    const orders = await makeRequest('GET', '/api/customers/1/orders', null, userToken);
    if (orders.status !== 200) throw new Error(`List orders failed: ${orders.status}`);
    console.log(`  Status: ${orders.status}`);
    console.log(`  Found: ${orders.body.data.length} orders`);

    console.log('\n✅ All E2E tests passed!\n');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ TEST FAILED:', err.message);
    process.exit(1);
  }
}

main();
