#!/usr/bin/env node
const http = require('http');

function makeRequest(method, path, body, token = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: 3000,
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
    if (login.status !== 200) throw new Error(`Login failed: ${login.status}`);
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
    console.log('\n✓ TEST 5: Search Products by Category');
    const search = await makeRequest('GET', '/api/products?category=Electronics&limit=5');
    if (search.status !== 200) throw new Error(`Search failed: ${search.status}`);
    console.log(`  Status: ${search.status}`);
    console.log(`  Electronics found: ${search.body.data.length}`);

    // Test 6: Get Single Product
    console.log('\n✓ TEST 6: Get Product by ID');
    const product = await makeRequest('GET', '/api/products/1');
    if (product.status !== 200) throw new Error(`Get product failed: ${product.status}`);
    console.log(`  Status: ${product.status}`);
    console.log(`  Product: ${product.body.data.name}`);
    console.log(`  Stock: ${product.body.data.stock}, Price: ${product.body.data.price}`);

    // Test 7: List Customers (Admin)
    console.log('\n✓ TEST 7: Admin - List Customers');
    const customers = await makeRequest('GET', '/api/customers?limit=5', null, adminToken);
    if (customers.status !== 200) throw new Error(`List customers failed: ${customers.status}`);
    console.log(`  Status: ${customers.status}`);
    console.log(`  Returned: ${customers.body.data.length}`);
    console.log(`  Total: ${customers.body.total}`);

    // Test 8: Register New User
    console.log('\n✓ TEST 8: Register New Customer');
    const register = await makeRequest('POST', '/api/auth/register', {
      email: 'test@example.com',
      password: 'Test@1234',
      full_name: 'Test Customer',
      phone_number: '0999888777',
      address: '100 Test St',
      city: 'Test City',
      postal_code: '99999'
    });
    if (register.status !== 201) throw new Error(`Register failed: ${register.status}`);
    console.log(`  Status: ${register.status}`);
    console.log(`  Created: ${register.body.data.email}`);

    // Test 9: Create Order
    console.log('\n✓ TEST 9: Create Order');
    const order = await makeRequest('POST', '/api/orders', {
      items: [
        { product_id: 1, quantity: 2 },
        { product_id: 3, quantity: 1 }
      ],
      shipping_address: '50 Main St, Ha Noi',
      payment_method: 'cash'
    }, userToken);
    if (order.status !== 201) throw new Error(`Create order failed: ${order.status}`);
    console.log(`  Status: ${order.status}`);
    console.log(`  Order #: ${order.body.data.order_number}`);
    console.log(`  Subtotal: ${order.body.data.subtotal} VND`);
    console.log(`  Shipping: ${order.body.data.shipping_fee} VND`);
    console.log(`  Total: ${order.body.data.total} VND`);
    console.log(`  Items: ${order.body.data.order_items.length}`);
    const orderId = order.body.data.id;

    // Test 10: Get Order Details
    console.log('\n✓ TEST 10: Get Order Details');
    const orderDetail = await makeRequest('GET', `/api/orders/${orderId}`, null, userToken);
    if (orderDetail.status !== 200) throw new Error(`Get order failed: ${orderDetail.status}`);
    console.log(`  Status: ${orderDetail.status}`);
    console.log(`  Status: ${orderDetail.body.data.status}`);
    console.log(`  Items detail:`);
    orderDetail.body.data.order_items.forEach(item => {
      console.log(`    - ${item.product.name} x${item.quantity} @ ${item.price} VND`);
    });

    // Test 11: Pay Order
    console.log('\n✓ TEST 11: Pay Order');
    const pay = await makeRequest('POST', `/api/orders/${orderId}/pay`, {
      payment_method: 'card'
    }, userToken);
    if (pay.status !== 200) throw new Error(`Pay failed: ${pay.status}`);
    console.log(`  Status: ${pay.status}`);
    console.log(`  Payment Status: ${pay.body.data.payment_status}`);
    console.log(`  Payment Method: ${pay.body.data.payment_method}`);

    // Test 12: Update Order Status (Admin)
    console.log('\n✓ TEST 12: Admin - Update Order Status');
    const updateStatus = await makeRequest('PUT', `/api/orders/${orderId}/status`, {
      status: 'confirmed'
    }, adminToken);
    if (updateStatus.status !== 200) throw new Error(`Update status failed: ${updateStatus.status}`);
    console.log(`  Status: ${updateStatus.status}`);
    console.log(`  New Order Status: ${updateStatus.body.data.status}`);

    // Test 13: Customer's Orders List
    console.log('\n✓ TEST 13: Get Customer\'s Orders');
    const myOrders = await makeRequest('GET', '/api/customers/2/orders?limit=10', null, userToken);
    if (myOrders.status !== 200) throw new Error(`Get my orders failed: ${myOrders.status}`);
    console.log(`  Status: ${myOrders.status}`);
    console.log(`  My orders: ${myOrders.body.data.length}`);
    if (myOrders.body.data.length > 0) {
      console.log(`  Latest: ${myOrders.body.data[0].order_number} - ${myOrders.body.data[0].status}`);
    }

    console.log('\n✅ ALL TESTS PASSED!\n');
  } catch (err) {
    console.error(`\n❌ ERROR: ${err.message}\n`);
    process.exit(1);
  }
}

main();
