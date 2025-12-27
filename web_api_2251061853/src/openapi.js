// Minimal OpenAPI spec for Swagger UI
// Keep this lightweight and aligned with exam-required endpoints.

const PORT = process.env.PORT || 5000;

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'web_api_2251061853 API',
    version: '1.0.0',
    description: 'Swagger UI for the exam REST API (Express + Prisma).',
  },
  servers: [{ url: `http://localhost:${PORT}` }],
  tags: [
    { name: 'Auth' },
    { name: 'Customers' },
    { name: 'Products' },
    { name: 'Orders' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          details: { nullable: true },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['email', 'password', 'full_name'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', example: 'Password@123' },
          full_name: { type: 'string', example: 'Nguyễn Văn A' },
          phone_number: { type: 'string', nullable: true, example: '0123456789' },
          address: { type: 'string', nullable: true, example: '123 Đường ABC' },
          city: { type: 'string', nullable: true, example: 'Hà Nội' },
          postal_code: { type: 'string', nullable: true, example: '100000' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@example.com' },
          password: { type: 'string', example: 'Admin@123' },
        },
      },
      ProductCreateRequest: {
        type: 'object',
        required: ['name', 'price', 'category'],
        properties: {
          name: { type: 'string', example: 'iPhone 15' },
          description: { type: 'string', nullable: true, example: 'Latest iPhone model' },
          price: { type: 'number', example: 25000000 },
          category: { type: 'string', enum: ['Electronics', 'Clothing', 'Food', 'Books', 'Toys'], example: 'Electronics' },
          brand: { type: 'string', nullable: true, example: 'Apple' },
          stock: { type: 'integer', example: 50 },
          image_url: { type: 'string', nullable: true, example: 'https://example.com/iphone15.jpg' },
        },
      },
      OrderCreateRequest: {
        type: 'object',
        required: ['items', 'shipping_address'],
        properties: {
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['product_id', 'quantity'],
              properties: {
                product_id: { type: 'integer', example: 1 },
                quantity: { type: 'integer', example: 2 },
              },
            },
          },
          shipping_address: { type: 'string', example: '123 Đường ABC, Hà Nội' },
          payment_method: { type: 'string', enum: ['cash', 'card', 'bank_transfer'], example: 'card' },
        },
      },
      OrderStatusRequest: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'], example: 'cancelled' },
        },
      },
      OrderPayRequest: {
        type: 'object',
        required: ['payment_method'],
        properties: {
          payment_method: { type: 'string', enum: ['cash', 'card', 'bank_transfer'], example: 'card' },
        },
      },
    },
  },
  paths: {
    '/': {
      get: {
        summary: 'Health check',
        responses: {
          200: { description: 'OK' },
        },
      },
    },

    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register customer',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } },
          },
        },
        responses: {
          201: { description: 'Created' },
          400: { description: 'Bad request', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          422: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },

    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: {
          200: { description: 'OK' },
          400: { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          422: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },

    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },

    '/api/customers': {
      get: {
        tags: ['Customers'],
        summary: 'List customers (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
        },
      },
    },

    '/api/customers/{id}': {
      get: {
        tags: ['Customers'],
        summary: 'Get customer by id (self or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
          404: { description: 'Not found' },
        },
      },
      put: {
        tags: ['Customers'],
        summary: 'Update customer (self or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  full_name: { type: 'string' },
                  phone_number: { type: 'string', nullable: true },
                  address: { type: 'string', nullable: true },
                  city: { type: 'string', nullable: true },
                  postal_code: { type: 'string', nullable: true },
                  is_active: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
          404: { description: 'Not found' },
        },
      },
    },

    '/api/customers/{id}/orders': {
      get: {
        tags: ['Customers'],
        summary: 'List customer orders (self or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
        },
      },
    },

    '/api/products': {
      get: {
        tags: ['Products'],
        summary: 'List products',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'min_price', in: 'query', schema: { type: 'number' } },
          { name: 'max_price', in: 'query', schema: { type: 'number' } },
          { name: 'available_only', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
        ],
        responses: {
          200: { description: 'OK' },
        },
      },
      post: {
        tags: ['Products'],
        summary: 'Create product (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProductCreateRequest' } },
          },
        },
        responses: {
          201: { description: 'Created' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
          422: { description: 'Validation error' },
        },
      },
    },

    '/api/products/search': {
      get: {
        tags: ['Products'],
        summary: 'Advanced search products',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'min_price', in: 'query', schema: { type: 'number' } },
          { name: 'max_price', in: 'query', schema: { type: 'number' } },
          { name: 'available_only', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
        ],
        responses: {
          200: { description: 'OK' },
        },
      },
    },

    '/api/products/{id}': {
      get: {
        tags: ['Products'],
        summary: 'Get product by id',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'OK' },
          404: { description: 'Not found' },
        },
      },
      put: {
        tags: ['Products'],
        summary: 'Update product (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProductCreateRequest' } },
          },
        },
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
          422: { description: 'Validation error' },
        },
      },
      delete: {
        tags: ['Products'],
        summary: 'Delete product (admin only; blocked if referenced by non-delivered orders)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'OK' },
          400: { description: 'Blocked by constraint' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
        },
      },
    },

    '/api/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List orders by status (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
        },
      },
      post: {
        tags: ['Orders'],
        summary: 'Create order',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OrderCreateRequest' } },
          },
        },
        responses: {
          201: { description: 'Created' },
          401: { description: 'Unauthorized' },
          422: { description: 'Validation error' },
        },
      },
    },

    '/api/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Get order by id (owner or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
          404: { description: 'Not found' },
        },
      },
    },

    '/api/orders/{id}/status': {
      put: {
        tags: ['Orders'],
        summary: 'Update order status (admin; or owner only when cancelling)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OrderStatusRequest' } },
          },
        },
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
          422: { description: 'Validation error' },
        },
      },
    },

    '/api/orders/{id}/pay': {
      post: {
        tags: ['Orders'],
        summary: 'Pay order (owner or admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/OrderPayRequest' } },
          },
        },
        responses: {
          200: { description: 'OK' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden' },
          422: { description: 'Validation error' },
        },
      },
    },
  },
};
