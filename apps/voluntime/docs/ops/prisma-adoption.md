# Prisma Adoption and Backend Cutover

This runbook described the old Voluntime migration history. That history is gone, including the baseline, the Prisma 7 client, and the adoption scripts.

A new database starts empty from `packages/db`:

```bash
pnpm --filter @mc/db exec prisma db migrate
```

Do not replay the retired Voluntime migrations, and do not copy rows from an older database into this one.
