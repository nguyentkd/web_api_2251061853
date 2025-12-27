# web_api_2251061853

Express + Prisma (SQLite) implementation of the exam Web API.

## Quick start

1) Create `.env` from `.env.example` and adjust secrets if needed.

2) Install deps and generate Prisma client, run migration and seed:

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run db:seed
```

3) Start server:

```bash
npm run dev
```

Server runs on http://localhost:3000

Admin email is `admin@example.com` (in `.env` `ADMIN_EMAILS`). Default password for all seeded users:
- Admin: `Admin@123`
- Others: `Password@123`

## Notes
- Database file name is `db_exam_2251061853.db` (meets naming rule).
- Login response includes `student_id` field as required.
- Uses global error handler and zod validations.
- Order create/cancel use DB transactions; stock is updated correctly.
