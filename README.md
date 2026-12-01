# ThreadCart

**A full-stack clothing e-commerce application built with the MERN stack.**

ThreadCart includes a customer storefront, a separate administrator dashboard, and an Express API backed by MongoDB. Product images use Cloudinary, and checkout supports Cash on Delivery (COD) and Razorpay.

[Customer storefront demo](https://e-commerce-frontend-ten-rust.vercel.app/)

## Contents

- [Features](#features)
- [Technology](#technology)
- [Project structure](#project-structure)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [API overview](#api-overview)
- [Payments and known limitations](#payments-and-known-limitations)
- [Deployment notes](#deployment-notes)
- [Scripts and checks](#scripts-and-checks)

## Features

### Customer storefront

- Browse products and open product detail pages.
- Filter collections by Men, Women, or Kids and by product type; search and sort the catalog.
- Select product sizes and manage cart quantities.
- Register, log in, update a profile, and log out. Passwords are hashed with bcrypt; customer JWTs expire after seven days.
- Keep authenticated cart data in MongoDB and view order history and order status.
- Place COD orders or start a Razorpay checkout.
- Refresh product and order data when returning to the relevant browser tab.

### Administrator dashboard

- Log in using the configured administrator credentials.
- Add, edit, list, and delete products.
- Upload product images through Multer and Cloudinary.
- View orders and update their status: **Order Placed**, **Packing**, **Shipped**, **Out for Delivery**, or **Delivered**.
- Generate a PDF invoice and email it as an attachment when an order is marked Delivered. This requires valid email service credentials.

### Backend

- Express API with MongoDB/Mongoose models for users, products, and orders.
- JWT-protected customer and administrator routes.
- Razorpay order creation and server-side payment-signature verification.
- PDF invoice generation with PDFKit and email delivery with Nodemailer.

## Technology

| Area | Technologies |
|---|---|
| Customer storefront | React 18, Vite, Tailwind CSS, React Router, Context API, Axios |
| Admin dashboard | React 19, Vite, Tailwind CSS, React Router, Axios |
| API | Node.js, Express 4 |
| Data | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Product images | Multer, Cloudinary |
| Payments | Razorpay |
| Invoices and email | PDFKit, Nodemailer |

## Project structure

```text
.
├── admin/       # Administrator React application
├── backend/     # Express API, MongoDB models, and integrations
├── frontend/    # Customer-facing React application
└── README.md
```

## Run locally

Use three terminals from the repository root.

Before starting, create the environment files described below. Use three terminals from the repository root.

### 1. Start the backend

```bash
cd backend
npm ci
npm run server
```

The backend uses port `4000` unless `PORT` is set. It connects to MongoDB and Cloudinary before accepting requests.

### 2. Start the customer storefront

```bash
cd frontend
npm ci
npm run dev
```

Vite prints the local URL when the development server starts.

### 3. Start the admin dashboard

```bash
cd admin
npm ci
npm run dev
```

The admin app also uses Vite. If its default port is already in use, Vite selects another available port.

## Environment variables

Create local `.env` files in the relevant project folders. Never commit real credentials. The repository's `.gitignore` excludes `.env` files.

### `backend/.env`

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Signs customer and administrator tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Administrator login credentials |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY` | Cloudinary image storage |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay server integration |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail/Nodemailer credentials for order and invoice email |
| `PORT` | Optional API port; defaults to `4000` |

Example template (replace every placeholder locally; do not commit real values):

```dotenv
MONGODB_URI=<mongodb-connection-string>
JWT_SECRET=<long-random-secret>
ADMIN_EMAIL=<admin-email>
ADMIN_PASSWORD=<admin-password>
CLOUDINARY_CLOUD_NAME=<cloud-name>
CLOUDINARY_API_KEY=<cloudinary-api-key>
CLOUDINARY_SECRET_KEY=<cloudinary-api-secret>
RAZORPAY_KEY_ID=rzp_test_<key-id>
RAZORPAY_KEY_SECRET=<razorpay-test-secret>
EMAIL_USER=<test-mailbox>
EMAIL_PASS=<mail-provider-app-password>
PORT=4000
```

### `frontend/.env`

```dotenv
VITE_BACKEND_URL=http://localhost:4000
```

### `admin/.env`

```dotenv
VITE_BACKEND_URL=http://localhost:4000
```

Configure Razorpay with a matching key ID and secret in the backend environment. The backend returns only the public key ID alongside the created payment order; the secret stays on the server.

## API overview

All paths below are relative to the backend origin, typically `http://localhost:4000`.

| Area | Routes | Access |
|---|---|---|
| Customer accounts | `POST /api/user/register`, `POST /api/user/login` | Public |
| Administrator login | `POST /api/user/admin` | Public login endpoint |
| Profile | `GET /api/user/profile`, `PUT /api/user/profile` | Customer JWT |
| Products | `GET /api/product/list`, `POST /api/product/single` | Public |
| Product management | `POST /api/product/add`, `PUT /api/product/update`, `POST /api/product/remove` | Admin JWT |
| Cart | `POST /api/cart/get`, `/api/cart/add`, `/api/cart/update` | Customer JWT |
| COD checkout and orders | `POST /api/order/place`, `POST /api/order/userorders` | Customer JWT |
| Razorpay | `POST /api/order/razorpay`, `POST /api/order/verifyRazorpay` | Customer JWT |
| Admin order management | `POST /api/order/list`, `POST /api/order/status` | Admin JWT |

## Payments and known limitations

- Use Razorpay test-mode credentials for local demonstrations. The hosted Vercel/Render environment determines the deployed mode and must be checked separately.
- The backend verifies Razorpay payment signatures and confirms the provider reports the order as paid. A local demo does not require a live payment.
- **Checkout totals are currently calculated by the storefront and trusted by the COD and Razorpay order-creation endpoints.** The backend does not independently reload product prices and recompute item totals and quantities. A modified client request could therefore submit a changed order amount. Do not treat checkout pricing as server-authoritative until backend price recalculation is implemented.
- Product and order ratings/reviews, wishlist, coupons, and a Stripe checkout flow are not implemented in the active application routes.
- Invoice/order email delivery depends on valid Gmail/Nodemailer credentials; a successful build does not verify delivery.

## Deployment notes

- The customer app and admin app have separate Vercel SPA rewrite configuration in their respective `vercel.json` files.
- The backend contains a Vercel configuration and can also run as a Node service. Set its environment variables in the hosting provider rather than committing them.
- Set each frontend's `VITE_BACKEND_URL` to the deployed API origin. The backend CORS allow-list in `backend/server.js` must include the deployed frontend origins.
- Configure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the backend host using matching credentials (test mode for test payments). The frontend receives the public key ID from the authenticated backend order response; no Razorpay key variable is needed in Vercel's frontend project.
- The existing demo link above is the URL recorded in the original README; confirm it is still active before sharing.

## Scripts and checks

Frontend and admin each provide:

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

Backend provides:

```bash
npm start       # Start with Node
npm run server  # Start with Nodemon
npm run seed    # Run the product seed script
```

**Warning:** `npm run seed` deletes all existing product records before inserting its sample catalog. Do not run it against a database whose products must be preserved.

There is currently no automated test script defined in the package manifests.
