# API Documentation - web_api_2251061853

Base URL: http://localhost:<PORT> (default in this repo is 5000 via .env)

## Auth
- POST /api/auth/register
  - Body: { email, password, full_name, phone_number, address, city, postal_code? }
  - 201 → { success, data: customer }
- POST /api/auth/login
  - Body: { email, password }
  - 200 → { success, token, student_id, user }
- GET /api/auth/me (Auth)
  - 200 → current customer

## Customers
- GET /api/customers (Admin)
  - Query: page, limit
- GET /api/customers/:id (Auth: admin or self)
- PUT /api/customers/:id (Auth: admin or self)
- GET /api/customers/:id/orders (Auth: admin or self)
  - Query: page, limit, status

## Products
- GET /api/products
  - Query: page, limit, search, category, min_price, max_price, available_only=true|false
- GET /api/products/search
  - Advanced search (sort by rating then review_count)
- GET /api/products/:id
- POST /api/products (Admin)
  - Body: { name, description, price, category, brand, stock, image_url? }
- PUT /api/products/:id (Admin)
- DELETE /api/products/:id (Admin) – blocked if referenced by non-delivered orders

## Orders
- POST /api/orders (Auth)
  - Body: { items: [{ product_id, quantity }...], shipping_address, payment_method }
  - Creates order_number `ORD-YYYYMMDD-###`, validates stock, stores price snapshot, updates stock, computes totals. Uses transaction.
- GET /api/orders/:id (Auth: owner or admin)
- PUT /api/orders/:id/status (Auth: admin or owner only when setting `cancelled`)
  - Body: { status }
  - If cancelled: restock products (transaction)
- POST /api/orders/:id/pay (Auth: owner or admin)
  - Body: { payment_method }
  - Sets `payment_status = paid`
- GET /api/orders?status=... (Admin)

## Error & Response Format
- All responses: { success: boolean, data?, message?, details? }
- Validation errors → 422; Not found → 404; Unauthorized → 401
