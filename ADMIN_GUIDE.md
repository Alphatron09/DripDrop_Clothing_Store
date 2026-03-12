  DRIPDROP Admin Guide

## Access
1. Start the app: `npm run dev`
2. Open the admin panel: `/admin`
3. Log in with the admin email/password from `.env.local`
4. If you change `ADMIN_EMAIL` or `ADMIN_PASSWORD`, restart the dev server so the update is picked up.

## Products (Add / Edit)
1. Go to the **Products** tab.
2. Fill Name, Price, Brand, Category, and optional Slug.
3. Upload images (Cloudinary is used). The first image becomes the primary image.
4. Add variants (Size/Color/Stock/Price) if needed.
5. Click **Save Product**.

### Tags and Badges
- **Badge**: `new`, `sale`, `exclusive` (shows on cards).
- **Flags (Tags)**:
  - `new` → shows in **New Arrivals** on homepage.
  - `latest` → forces the item into the **Latest** page.
  - `trending` → shows in **Trending Pieces**.
  - `streetwear`, `luxury` → collection filters.

**Latest logic**: The Latest page shows products from the last **120 days** automatically. Add the `latest` or `new` tag to force inclusion.

## Ticker Text (Brand Marquee)
1. Go to **Content** tab.
2. In **Ticker Text**, add/edit items.
3. Save to update the moving brand ticker on the homepage.

## Lookbook Entries
1. Go to **Content** tab.
2. In **Lookbook Entries**, add Title + Subtitle.
3. Save to update the homepage Lookbook and the `/lookbook` page.

## Categories
1. Go to **Categories** tab.
2. Add categories or sub‑categories (Parent Category).
3. Save to make them available in filters and menus.

## Brands
1. Go to **Brands** tab.
2. Add brand name and optional logo URL.
3. Save to make brands available for products and filters.

## Checkout
Orders are stored in the database when a customer checks out.
Razorpay payment verification updates the order status to **confirmed** and payment status to **paid**.

## Environment Variables
Set these in `.env.local`:
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- `DATABASE_URL`
- `DATABASE_SSL` (set `false` for local/docker Postgres without SSL, `true` for hosted SSL-only DBs)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

## Admin Login Troubleshooting
- If login shows a database connection error, verify `DATABASE_URL` first.
- In Docker setup for this repo, Postgres user is `dripdrop` (not `postgres`), so the URL format is typically `postgresql://dripdrop:<DB_PASSWORD>@localhost:5432/dripdrop_db`.
- After editing `.env.local`, restart the dev server.
- To sync/reset admin credentials in DB, run: `node scripts/reset-admin.mjs`
