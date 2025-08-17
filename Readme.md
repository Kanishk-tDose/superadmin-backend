// - Use Postgres 14+.
 - Create DB clinicdb (or change DATABASE_URL accordingly).
 - Prisma commands:
 * npx prisma generate
 * npx prisma migrate dev --name init
 * npx prisma studio (GUI)
 - Security:
   * Update JWT_SECRET.
   * Put the API behind an API Gateway if needed.
   * Add rate limiting (e.g., express-rate-limit) for /auth/login.
- Next Steps (optional):
   * Add fine-grained SuperAdmin roles (Global Manager/Viewer).
   * Add module templates for rapid clinic onboarding.
   * Introduce soft-delete for clinics and users.
   * Webhooks/events on clinic creation.