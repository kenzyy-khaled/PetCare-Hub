# PetCare Hub

Smart Pet Healthcare, Services Booking, Adoption & Marketplace Management System.

## Project structure
- `frontend/`: Next.js + TypeScript UI.
- `backend/`: Express + TypeScript API foundation.
- `docs/`: requirements, use cases, CRC cards and UML diagrams.

## Kenzy's frontend scope
Home, Login/Register, Pet Owner Dashboard, Healthcare, Veterinarian Dashboard, Services, Adoption, Shelter Staff Dashboard, Marketplace, and Pet Shop Owner Dashboard.

## Run locally
Requirements: Node.js 20+ and npm 10+.

```bash
npm install
npm run dev
```
Open http://localhost:3000.

Run the API foundation separately with `npm run dev:backend` (http://localhost:4000).

The UI currently uses demo content and local interactions. Connect `frontend/src/services/api.ts` to the backend contracts after Nour and Nourz publish the agreed endpoints. Demo data is not persisted production data.
