# Hostinger deployment notes

## Recommended approach

This project now uses direct MySQL queries through `mysql2`. `phpMyAdmin` is only for creating/importing/managing the database on Hostinger.

## Best deployment option

- If you are on Hostinger Business or Cloud with Node.js Web App support, deploy this as a Node.js app from GitHub or a ZIP upload.
- If you are on Hostinger VPS, deploy with SSH/CLI and run the app yourself with Node.js.
- If you are on regular shared hosting without Node.js Web App support, this app is not a good fit for simple file upload-only hosting.

## Environment variables

Set `DATABASE_URL` with your Hostinger MySQL credentials:

```env
DATABASE_URL="mysql://DB_USER:DB_PASSWORD@DB_HOST:3306/DB_NAME"
```

Notes:

- `DB_HOST` is the MySQL hostname shown in Hostinger hPanel.
- Port is usually `3306`.
- If the database is on the same hosting environment, Hostinger may also provide `localhost` as the host.

## First-time database setup

1. Create the MySQL database and user in Hostinger hPanel.
2. Set `DATABASE_URL` to the real Hostinger database credentials.
3. Open `/api/init-db` once after deployment. This forces table creation and returns a clear success or error response.
4. If you prefer manual setup, import [database/schema.sql](D:\platinumhub\database\schema.sql) using phpMyAdmin instead.
5. Install dependencies.
6. Build the app.
7. Start the app. Startup now runs database initialization before `next start`.

## App commands

```bash
npm install
npm run build
npm run start
```

## Upload/deploy checklist

1. Upload the project or connect the repo in Hostinger.
2. Set `DATABASE_URL` in the Hostinger environment settings.
3. Start the app as a Node.js application.
4. `npm run start` now initializes the tables automatically.
5. Visit `/api/init-db` if you want to verify the database connection manually.
6. Make sure `public/uploads` is writable.

If your hosting plan does not support Node.js apps, simple file upload is not enough for this project.

## Uploads

Uploaded images are stored in `public/uploads`. Make sure the deployed app can write there. The API now creates that directory automatically if it is missing.

## Important limitation

This project uses server-side Next.js routes. Do not deploy it as static files only.
