This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/pages/api-reference/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://deepak-login.com:3000](http://deepak-login.com:3000) with your browser to see the result.

You can start editing the page by modifying `pages/index.tsx`. The page auto-updates as you edit the file.

[API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) can be accessed on [http://deepak-login.com:3000/api/hello](http://deepak-login.com:3000/api/hello). This endpoint can be edited in `pages/api/hello.ts`.

The `pages/api` directory is mapped to `/api/*`. Files in this directory are treated as [API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) instead of React pages.

This project uses [`next/font`](https://nextjs.org/docs/pages/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn-pages-router) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/pages/building-your-application/deploying) for more details.




1. Session token
2. Middleware: validate session token
3. Typeorm (any ORM)




1. /etc/hosts (local domain.... eg... deepka-login.com:3000  deepka2.com:3001 (oauth2... ) -> )






---

## Running the Project

### Prerequisites
Make sure your `/etc/hosts` file has these entries:
```
127.0.0.1   deepak-1.com
127.0.0.1   deepak-2.com
```

### Terminal Commands

**Terminal 1 - Backend Server (Port 5000)**
```bash
cd /home/gogosoon/Project/Sign\ in\ app/my-signin-app/server && npm start
```

**Terminal 2 - Frontend deepak-1.com (Port 3000)**
```bash
cd /home/gogosoon/Project/Sign\ in\ app/my-signin-app && npm run dev
```

**Terminal 3 - Frontend deepak-2.com (Port 3001)**
```bash
cd /home/gogosoon/Project/Sign\ in\ app/my-signin-app && npm run dev:3001
```

### Server Addresses

| Server | URL | Description |
|--------|-----|-------------|
| Backend API | http://deepak-1.com:5000 | Express server with auth endpoints |
| Frontend 1 | http://deepak-1.com:3000 | Login/Signup page |
| Frontend 2 | http://deepak-2.com:3001 | Second domain (SSO enabled) |

### Pages

- **Login**: http://deepak-1.com:3000
- **Sign Up**: http://deepak-1.com:3000/signup
- **Profile (deepak-1)**: http://deepak-1.com:3000/profile
- **Profile (deepak-2)**: http://deepak-2.com:3001/profile

---



## Database Migrations

This project uses TypeORM migrations to manage database schema changes.

### Migration Commands

```bash
cd server

# Show migration status
npm run migration:show

# Generate new migration after entity changes
npm run migration:generate -- ./migrations/MigrationName

# Apply pending migrations
npm run migration:run

# Rollback last migration
npm run migration:revert
```



