require('dotenv').config();
const app = require('./src/app');

const PORT = 3000;

async function test() {
  const server = app.listen(PORT, () => {
    console.log(`\n✓ Server on port ${PORT}`);
  });

  // Test using app.request (supertest style)
  const testRequest = (method, path, body = null) => {
    return new Promise((resolve) => {
      const req = app._router.stack.find(r => r.route)
        ? app.request(method.toUpperCase(), path)
        : null;
      
      if (!req) {
        // Fallback: use http
        const http = require('http');
        const opts = {
          hostname: 'localhost',
          port: PORT,
          path,
          method: method.toUpperCase(),
          headers: { 'Content-Type': 'application/json' }
        };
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
      }
    });
  };

  // Direct test
  console.log('\n=== DIRECT API TESTS ===\n');
  
  setTimeout(async () => {
    console.log('✓ TEST 1: GET /');
    const r1 = await testRequest('GET', '/');
    console.log(`  Response:`, r1.body || r1.error);
    
    console.log('\n✓ TEST 2: POST /api/auth/login');
    const r2 = await testRequest('POST', '/api/auth/login', {
      email: 'admin@example.com',
      password: 'Admin@123'
    });
    console.log(`  Response:`, r2.status, r2.body?.success ? 'OK' : r2.body?.message || r2.error);
    
    console.log('\n✓ TEST 3: GET /api/products');
    const r3 = await testRequest('GET', '/api/products?limit=2');
    console.log(`  Response:`, r3.body?.data?.length, 'products');
    
    console.log('\n✅ Tests complete!');
    server.close(() => process.exit(0));
  }, 500);
}

test().catch(e => {
  console.error('FATAL:', e.message);
  process.exit(1);
});
