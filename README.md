# Sahulat — Everyday help, with care

A bilingual Pakistani everyday-services platform built with React, Vite, Tailwind CSS, Express and MongoDB.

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
Fill in `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and ImageKit values in `server/.env`.

### Frontend (second terminal)
```bash
cd client
copy .env.example .env
npm install
npm run dev
```
Set `VITE_API_URL=http://localhost:5000` in `client/.env` if your API is running on port 5000.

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
