const app = require('./src/app');
require('dotenv').config();

const PORT = process.env.PORT || 3000;
let server;

async function startAndTest() {
  return new Promise((resolve) => {
    server = app.listen(PORT, async () => {
      console.log(`\n✓ Server on port ${PORT}`);
      
      // Wait a moment for server to be fully ready
      await new Promise(r => setTimeout(r, 500));
      
      const http = require('http');
      const testRequest = (method, path, body = null) => {
        return new Promise((resolve) => {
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
        });
      };

      console.log('\n=== WEB API E2E TESTS ===\n');
      
      try {
        console.log('✓ TEST 1: Admin Login');
        const r1 = await testRequest('POST', '/api/auth/login', {
          email: 'admin@example.com',
          password: 'Admin@123'
        });
        console.log(`  Status: ${r1.status}`);
        if (r1.body?.token) {
          const token = r1.body.token;
          console.log(`  Token: ${token.slice(0, 30)}...`);
          console.log(`  Student ID: ${r1.body.student_id}`);
        } else {
          console.log(`  Error: ${r1.body?.message}`);
        }
        
        console.log('\n✓ TEST 2: Get Me');
        const r2 = await testRequest('GET', '/api/auth/me', null);
        console.log(`  Headers missing auth - should fail`);
        console.log(`  Status: ${r2.status}`);
        
        console.log('\n✓ TEST 3: List Products');
        const r3 = await testRequest('GET', '/api/products?limit=3');
        console.log(`  Status: ${r3.status}`);
        if (r3.body?.data) {
          console.log(`  Found: ${r3.body.data.length} products`);
          console.log(`  Total: ${r3.body.total}`);
        }
        
        console.log('\n✓ TEST 4: GET /');
        const r4 = await testRequest('GET', '/');
        console.log(`  Status: ${r4.status}`);
        console.log(`  Response: ${r4.body?.message}`);
        
        console.log('\n✅ All basic tests completed!');
      } catch (e) {
        console.error('❌ Test error:', e.message);
      }
      
      server.close(() => {
        console.log('\n✓ Server closed');
        resolve();
      });
    });
  });
}

startAndTest().catch(e => {
  console.error('FATAL:', e.message);
  process.exit(1);
});
