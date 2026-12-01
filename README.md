<div align="center">

# ThreadCart

### A full-stack fashion storefront built with the MERN stack

Browse collections, manage a cart, place orders, and maintain the catalog through a separate admin panel.

[Customer Store](https://threadcart-frontend.vercel.app/) ·
[Admin Panel](https://threadcart-admin.vercel.app/) ·
[Backend API](https://threadcart-mern-ecommerce.onrender.com/)

</div>

---

## Contents

- [Project overview](#project-overview)
- [Live deployments](#live-deployments)
- [Features](#features)
- [Technology](#technology)
- [Repository structure](#repository-structure)
- [Run locally](#run-locally)
- [Environment configuration](#environment-configuration)
- [Available scripts](#available-scripts)
- [Deployment notes](#deployment-notes)
- [API overview](#api-overview)
- [Important behavior](#important-behavior)
- [Troubleshooting](#troubleshooting)

## Project overview

ThreadCart is a training e-commerce project with three independently run applications:

1. **Customer storefront** — a responsive React app for discovering products and placing orders.
2. **Admin panel** — a separate React app for catalog and order management.
3. **Backend API** — an Express service backed by MongoDB, with Cloudinary image storage and optional Razorpay checkout.

The storefront and admin panel communicate with the backend over HTTP. The backend connects to MongoDB and Cloudinary before it starts listening for requests.

## Live deployments

| Application | URL |
| --- | --- |
| Customer website | [threadcart-frontend.vercel.app](https://threadcart-frontend.vercel.app/) |
| Admin panel | [threadcart-admin.vercel.app](https://threadcart-admin.vercel.app/) |
| Backend API | [threadcart-mern-ecommerce.onrender.com](https://threadcart-mern-ecommerce.onrender.com/) |

The backend root URL is a basic health check and should respond with `API working`.

## Features

### Customer storefront

- Browse, search, and filter clothing collections.
- View product photos, prices, sizes, and product-specific details.
- Add items to a guest or signed-in cart; guest cart items are merged after login.
- Register, sign in, and view a customer profile.
- Place orders using Cash on Delivery or Razorpay when configured.
- Review order history, payment state, and fulfillment status.
- Submit a contact message, which is stored in MongoDB.

### Admin panel

- Sign in with the configured admin credentials.
- Add, edit, and remove products.
- Upload product photos to Cloudinary and remove or replace existing photos.
- Review customer orders and update fulfillment status.
- Check payment state before fulfilling Razorpay orders.

## Technology

- **Frontend:** React, Vite, React Router, Tailwind CSS
- **Admin:** React, Vite, React Router
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens and bcrypt
- **Image storage:** Cloudinary
- **Online payment:** Razorpay

## Repository structure

```text
.
├── admin/       # Admin dashboard (React + Vite)
├── backend/     # Express API, MongoDB models, and controllers
├── frontend/    # Customer storefront (React + Vite)
└── README.md
```

## Run locally

Use Node.js 18 or newer. MongoDB is required to run the backend; Cloudinary credentials are required for product image uploads.

### 1. Configure the backend

Create `backend/.env` using the variables listed under [Environment configuration](#environment-configuration).

```powershell
cd backend
npm install
npm run server
```

The API listens on port `4000` by default. Set `PORT` to use another port.

### 2. Run the customer storefront

Create `frontend/.env` and set `VITE_BACKEND_URL` to the backend URL.

```dotenv
VITE_BACKEND_URL=http://localhost:4000
```

Then start the storefront:

```powershell
cd frontend
npm install
npm run dev
```

Vite prints the local URL when the development server starts (normally `http://localhost:5173`).

### 3. Run the admin panel

Create `admin/.env`:

```dotenv
VITE_BACKEND_URL=http://localhost:4000
```

Then start the admin app in a separate terminal:

```powershell
cd admin
npm install
npm run dev
```

Use the admin email and password configured in `backend/.env` to sign in.

## Environment configuration

Keep real credentials in local environment files or your hosting provider’s secret settings. **Never commit credentials to source control or paste them into public issues.**

### Backend: `backend/.env`

```dotenv
PORT=4000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=<long-random-secret>

ADMIN_EMAIL=<admin-login-email>
ADMIN_PASSWORD=<strong-admin-password>

CLOUDINARY_CLOUD_NAME=<cloudinary-cloud-name>
CLOUDINARY_API_KEY=<cloudinary-api-key>
CLOUDINARY_SECRET_KEY=<cloudinary-api-secret>

# Optional: enable Razorpay checkout
RAZORPAY_KEY_ID=<razorpay-key-id>
RAZORPAY_KEY_SECRET=<razorpay-key-secret>
```

MongoDB configuration is required for the backend to start. Cloudinary configuration is needed for product image operations. Razorpay settings are optional; without them, customers can still choose Cash on Delivery.

### Storefront: `frontend/.env`

```dotenv
VITE_BACKEND_URL=http://localhost:4000

# Optional; use a key that matches the backend Razorpay environment
VITE_RAZORPAY_KEY_ID=<razorpay-key-id>
```

### Admin: `admin/.env`

```dotenv
VITE_BACKEND_URL=http://localhost:4000
```

Vite environment variables are embedded at build time. Restart the Vite dev server after changing a `.env` file, and rebuild the app after changing production environment variables.

## Available scripts

Run each command from its application directory.

| Directory | Command | Purpose |
| --- | --- | --- |
| `backend` | `npm run server` | Start the API with Nodemon |
| `backend` | `npm start` | Start the API |
| `backend` | `npm run seed` | Replace the product collection with the sample catalog |
| `frontend` | `npm run dev` | Start the customer development server |
| `frontend` | `npm run build` | Create the storefront production build |
| `frontend` | `npm run lint` | Lint the storefront |
| `admin` | `npm run dev` | Start the admin development server |
| `admin` | `npm run build` | Create the admin production build |
| `admin` | `npm run lint` | Lint the admin app |

> **Warning:** `npm run seed` deletes all products in the configured database before inserting the sample catalog. Run it only against a disposable development database.

## Deployment notes

### Vercel

Deploy `frontend` and `admin` as separate Vercel projects. For each project:

- Set the project **Root Directory** to `frontend` or `admin`.
- Use `npm install` as the install command and `npm run build` as the build command.
- Set the output directory to `dist`.
- Set `VITE_BACKEND_URL` to `https://threadcart-mern-ecommerce.onrender.com`.
- For the storefront, set `VITE_RAZORPAY_KEY_ID` if online checkout is enabled.

### Render or another Node host

Deploy `backend` as a Node web service. Use:

- **Root directory:** `backend`
- **Build command:** `npm install`
- **Start command:** `npm start`

Configure the backend environment variables from the list above in the hosting dashboard. Use the same Razorpay environment (test or live) for both the backend secret and storefront key. The server’s CORS allowlist must include the exact origins of the deployed storefront and admin apps.

## API overview

| Prefix | Purpose |
| --- | --- |
| `/api/user` | Customer registration, sign-in, and profile operations |
| `/api/product` | Product listing and product administration |
| `/api/cart` | Authenticated cart operations and guest-cart merge |
| `/api/order` | COD checkout, Razorpay operations, order history, and admin status updates |
| `/api/contact` | Validate and store Contact Us submissions |

Most customer cart/order routes require a user token. Product administration and admin order operations require an admin token.

## Important behavior

- **Email notifications are disabled.** Orders and delivered-status updates do not send confirmation or invoice emails. Contact messages are stored in MongoDB without an email notification.
- **Contact Us details:** `threadcartsupport@gmail.com` is displayed on the Contact page. Messages entered in the form are persisted in the database; the app does not open an email client or send mail.
- **Razorpay:** Configure matching test keys during development. Do not expose `RAZORPAY_KEY_SECRET` in either frontend app.
- **Image storage:** Product images are uploaded to Cloudinary. Removed images are deleted from Cloudinary when no product still references them; the API reports cleanup failures.
- **Database seeding:** The seed script is destructive to the product collection; see the warning above.

## Troubleshooting

### Backend does not start

- Confirm `MONGODB_URI` is set and the database is reachable.
- Confirm the Cloudinary cloud name, API key, and secret are set.
- Check the backend terminal for the startup error.

### Storefront cannot reach the API

- Confirm the backend is running and its root health check returns `API working`.
- Confirm `VITE_BACKEND_URL` points to the correct backend origin.
- For deployments, ensure the storefront and admin origins are included in the backend CORS allowlist.
- Restart the Vite dev server after editing frontend environment variables.

### Razorpay is unavailable or payment setup fails

- Confirm both backend Razorpay keys are configured.
- Confirm `VITE_RAZORPAY_KEY_ID` matches the backend key pair and that both use the same test/live environment.
- Restart the backend and rebuild/restart the storefront after changing environment variables.

### Product image upload fails

- Confirm Cloudinary environment variables are configured.
- Check that the selected files are valid image files and that the backend can reach Cloudinary.

---

<div align="center">

Built as a learning project with the MERN stack.

</div>
