# AXMIR PAY — Single-Domain React + Vite + Firebase

Both the **Main Domain** (Landing, Blogs, Developer Docs, Auth, Merchant Dashboard, Admin Panel) and the **Sub Domain Checkout** (`Viewsuddok` payment pages) have been merged and converted into **one single React + Vite + Firebase application** running on **a single domain**.

## Features Converted
- **Same Exact Design & Assets**: Original FlexStart landing CSS/images, original Blithe Dashboard CSS/colors/cards (`l-bg-style1..4`), original Developer Docs theme, original Viewsuddok checkout CSS/SVGs, and **all 32 original payment gateway logos** copied straight from the PHP archives.
- **Single-Domain Routes**:
  - `/` — Landing Page (Hero, We Offer, Counts, Features, Services, Pricing, Platforms, FAQ, Gateways, Contact)
  - `/blogs`, `/blog/:slug` — Blog Listing & Article Page
  - `/developers`, `/developers/docs` — API Documentation (single-domain endpoints)
  - `/invoice/:id` — Public Invoice Payment Link
  - `/terms-condition`, `/privacy-policy` — Legal Pages
  - `/sign-in`, `/sign-up`, `/password-reset` — User Authentication (Email/Password + Google)
  - `/admin/sign-in` — Admin Authentication
  - `/pay/:tmpId` — Live Payment Checkout Method Selection (Mobile Banking, Bank Transfer, International)
  - `/pay/:tmpId/:method` — Branded Payment Instruction & TrxID Verification Page (with Bank Slip Upload)
  - `/pay/:tmpId/status/:status` — Success / Pending / Cancelled Status Page
  - `/user/*` — Complete Merchant Dashboard (KPIs, Add Funds, Transactions, Bank Transactions, Invoices, Stored SMS Data, Brands & API Keys, Devices, 32-Wallet Settings, Plans, Affiliates, Support Tickets, Addons, Profile)
  - `/admin/*` — Complete Admin Panel (KPIs, Transactions, Users, User Plans, Staffs, Devices, Brands, Plans/FAQs/Blogs/Coupons/Addons CRUD, 32 Payment Methods Toggle, Tickets, Settings, Logo/Icon Upload, Cache Clean, **1-Click Firestore Seeder**)

## Interactive Demo Mode (Works Out of the Box!)
While `.env` contains placeholder Firebase keys, the app runs automatically in **Local Demo Mode** using `localStorage` so every feature works immediately:
- **Demo Merchant Login**: click `Demo User Panel` on `/sign-in`
- **Demo Admin Login**: click `Demo Admin Panel` on `/admin/sign-in`
- **Demo Checkout**: open `/pay/demo` (use TrxID `DEMO12345` to test instant auto-verification against stored SMS data!)

## Connected Firebase Project (`ai--server`)
Your `.env` is already configured for project **`ai--server`** using:
- **Realtime Database** (active): data is stored safely under `/axmir_pay/...` so existing RTDB nodes in `ai--server` are never overwritten.
- **Firebase Auth** (Email/Password & Google)
- **Firebase Storage** (bank slips, avatars, brand logos)
- **Firestore** (optional fallback if enabled later in Firebase Console)

## Connecting Another Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Enable:
   - **Authentication** → Email/Password & Google
   - **Realtime Database** (or **Firestore Database**)
   - **Storage** → Get started
3. Copy your Firebase Web App config into `.env` (see `.env.example`):
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_DATABASE_URL=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_FIREBASE_MEASUREMENT_ID=...
   ```
4. Log in to your app as Admin and go to **Admin → Settings → Firebase Setup & Seed** and click **Seed Initial Data** to populate all 32 payment gateways, plans, FAQs, blogs, coupons, and settings!
6. (Optional for server-side REST API `/api/payment/create`, `/api/payment/verify`, `/api/add-data`):
   ```bash
   cd functions && pnpm install
   cd .. && pnpm run build && firebase deploy
   ```
   `firebase.json` already routes `/api/**` to Cloud Functions and everything else to the React SPA on **the exact same domain**.

## Local Development
```bash
pnpm install
pnpm dev
```
Production build:
```bash
pnpm build
pnpm preview
```
