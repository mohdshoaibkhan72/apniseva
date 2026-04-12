# ApniSeva (KroEasy)

A full-stack local services platform connecting users with skilled labourers, car rentals, and service providers. Built with **React + Vite** on the frontend and **Express + MongoDB** on the backend.

---

## 📁 Project Structure

```
apniseva/
├── backend/           # Express REST API
│   ├── config/        # DB, Cloudinary & Firebase config
│   ├── middleware/     # Auth & other middleware
│   ├── models/        # Mongoose schemas
│   ├── routes/        # API route handlers
│   ├── utils/         # Helper utilities
│   ├── server.js      # Entry point
│   └── seed.js        # Database seeder
│
├── frontend/          # React (Vite) PWA
│   ├── public/        # Static assets & SEO pages
│   ├── src/
│   │   ├── api/       # Axios API client
│   │   ├── assets/    # Images & SVGs
│   │   ├── components/# Reusable UI components
│   │   ├── context/   # React context providers
│   │   ├── pages/     # Page-level components
│   │   └── utils/     # Client-side helpers
│   └── index.html     # HTML entry point
│
├── .gitignore
└── README.md
```

## ✨ Features

- 🔐 **Authentication** — Firebase phone/email auth with JWT tokens
- 👷 **Labour Directory** — Browse & hire skilled workers by category
- 🚗 **Car Rentals** — List and book vehicles
- 📱 **PWA** — Installable progressive web app with push notifications
- 🎬 **Reels/Videos** — Short video feed for service providers
- 📊 **Admin Dashboard** — Manage users, bookings, and content
- 🏙️ **City Partner Portal** — Regional partner management
- ☁️ **Cloudinary** — Image/video uploads & optimization

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB** (Atlas or local)
- **Cloudinary** account
- **Firebase** project (for auth & push notifications)

### 1. Clone the repo

```bash
git clone https://github.com/mohdshoaibkhan72/apniseva.git
cd apniseva
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env   # Fill in your real credentials
npm run dev             # Starts on http://localhost:5000
```

### 3. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env   # Fill in your real credentials
npm run dev             # Starts on http://localhost:5173
```

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable                 | Description                      |
| ------------------------ | -------------------------------- |
| `PORT`                   | Server port (default: 5000)      |
| `MONGO_URI`              | MongoDB connection string        |
| `JWT_SECRET`             | Secret for signing JWT tokens    |
| `CLOUDINARY_CLOUD_NAME`  | Cloudinary cloud name            |
| `CLOUDINARY_API_KEY`     | Cloudinary API key               |
| `CLOUDINARY_API_SECRET`  | Cloudinary API secret            |
| `FIREBASE_SERVICE_ACCOUNT` | Firebase Admin SDK JSON        |
| `RENDER_EXTERNAL_URL`    | Render deploy URL (keep-alive)   |

### Frontend (`frontend/.env`)

| Variable                          | Description                     |
| --------------------------------- | ------------------------------- |
| `VITE_API_URL`                    | Backend API base URL            |
| `VITE_ADMIN_WHATSAPP`             | Admin WhatsApp number           |
| `VITE_FIREBASE_API_KEY`           | Firebase web API key            |
| `VITE_FIREBASE_AUTH_DOMAIN`       | Firebase auth domain            |
| `VITE_FIREBASE_PROJECT_ID`        | Firebase project ID             |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | FCM sender ID                |
| `VITE_FIREBASE_APP_ID`            | Firebase app ID                 |
| `VITE_FIREBASE_VAPID_KEY`         | FCM VAPID key                   |

## 📜 Available Scripts

### Backend

| Command          | Description                |
| ---------------- | -------------------------- |
| `npm run dev`    | Start with hot-reload      |
| `npm start`      | Production start           |
| `npm run seed`   | Seed the database          |

### Frontend

| Command          | Description                |
| ---------------- | -------------------------- |
| `npm run dev`    | Vite dev server            |
| `npm run build`  | Production build           |
| `npm run preview`| Preview production build   |
| `npm run lint`   | Run ESLint                 |

## 🛠️ Tech Stack

| Layer      | Technology                              |
| ---------- | --------------------------------------- |
| Frontend   | React 19, Vite 7, TailwindCSS 4, Recharts |
| Backend    | Express 5, Mongoose 9, JWT             |
| Database   | MongoDB Atlas                           |
| Auth       | Firebase Auth + Admin SDK               |
| Storage    | Cloudinary                              |
| Hosting    | Vercel (frontend), Render (backend)     |

## 📄 License

ISC
