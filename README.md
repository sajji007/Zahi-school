# Zahi School — school management system

Web app for schools: admin, teachers and parents, each with their own login.
Runs on Cloudflare Workers with a D1 database.

## Parts
- `src/worker.js` — server (API, login, roles, every school's data kept separate)
- `schema.sql` — database tables (created automatically on the first request)
- `public/` — the app pages (`index.html`, `app.js`, `style.css`)

## Roles
- **admin**: students, classes, teachers, fees, announcements, dashboard
- **teacher**: attendance, homework, marks, announcements (read)
- **parent**: logs in with phone + PIN; sees their children's attendance, homework, results, fees, announcements

## Deploy (Cloudflare dashboard)
1. Workers & Pages → D1 → Create database named `zahi_school`; copy its ID into `wrangler.toml` (`database_id`).
2. Workers & Pages → Create → Import a repository → choose this repo. Deploy.
3. Worker → Settings → Variables and Secrets → add secret `SETUP_KEY` (any long private word).
4. Open the worker URL → "نیا اسکول رجسٹر کریں" → enter SETUP_KEY, school name and admin login.

## Local test
```
echo 'SETUP_KEY="test"' > .dev.vars
npx wrangler dev --local
```
