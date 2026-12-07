# Sahulat — Everyday help, with care

A bilingual Pakistani everyday-services platform Built with Next.js, React, Tailwind CSS, Express and MongoDB.

## Included
- Premium responsive public landing page with Login at the top, About and Reviews pages
- GSAP entrance animations on the landing experience
- Sahulat Saathi floating assistant with typed prompts, browser speech input and read-aloud (browser support varies)
- TrustShield verification display, booking PIN/safety workflows where supported by booking data
- SmartMatch provider ranking and customer service discovery
- CommunityCare request flows and admin review
- Customer, provider and admin experiences
- MongoDB/Mongoose persistence, JWT authentication, Socket.IO and ImageKit media support
- Public reviews page showing actual published review records; empty state appears until customers submit reviews on completed bookings

## Requirements
- Node.js 20 LTS or 22 LTS
- MongoDB connection string
- ImageKit credentials for remote media uploads (local development storage is used when ImageKit is not configured)

## Run locally

### Backend
```bash
cd server
copy .env.example .env
npm install
npm run dev
```
Fill in `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and ImageKit values in `server/.env`.

### Frontend (second terminal)
```bash
cd client
copy .env.example .env
npm install
npm run dev
```
The Next.js frontend sends API requests through same-origin `/api` routes, which `client/next.config.js` rewrites to `NEXT_PUBLIC_API_URL` or, by default, `http://127.0.0.1:5000`. In production, set `NEXT_PUBLIC_API_URL` to the backend origin without a trailing slash or `/api` suffix.
Local development connects Socket.IO directly to `http://localhost:5000`. In production, set `NEXT_PUBLIC_SOCKET_URL` to your persistent backend's origin; Socket.IO is not supported by serverless-only hosting.

## Demo data
```bash
cd server
npm run seed
```
The seed script prints demo credentials in the terminal. Use those credentials on the Login page.

## Important notes
- Wallet payments are simulated; this project does not connect to banks or payment networks.
- Browser speech recognition is not available in every browser/device. Text chat remains available; text-to-speech depends on installed browser voices.
- The public Reviews page reads real records from `/api/reviews/public`. It does not invent testimonials.
- TrustShield SOS is a user-interface workflow and does not contact emergency services automatically.
- Never commit `.env` files or production secrets.
- MongoDB stores app data; ImageKit handles media; deploy the frontend to Vercel. Socket.IO requires a persistent backend host rather than a serverless-only function.
