# PetCare Hub — Frontend

A frontend-only React application for the PetCare Hub university project. The Pawpals visual design is intentionally preserved.

## Tech stack
- React 18
- Vite
- React Router
- Plain CSS
- Lucide icons

## Run locally
From the repository root:

```bash
npm install
npm run dev
```

Vite serves the app at http://localhost:5173.

## Frontend routes
| Page | Route |
|---|---|
| Home | / |
| Login | /auth/login |
| Registration | /auth/register |
| Adoption | /adoption |
| Services | /services |
| Marketplace | /marketplace |
| Pet Owner Dashboard | /owner/dashboard |
| Pet Healthcare | /owner/healthcare |
| Veterinarian Dashboard | /veterinarian/dashboard |
| Shelter Staff Dashboard | /shelter/dashboard |
| Pet Shop Owner Dashboard | /shop/dashboard |
| Admin Dashboard | /admin/dashboard |

## Folder structure
```text
frontend/
├── public/
│   ├── images/
│   └── icons/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── layout/       # Navbar, Footer, SiteShell, DashboardLayout
│   │   └── ui/           # Reusable UI components
│   ├── context/          # Shared React context
│   ├── data/             # Static demo content
│   ├── features/
│   │   ├── adoption/
│   │   ├── booking/
│   │   ├── healthcare/
│   │   ├── marketplace/
│   │   └── pets/
│   ├── hooks/            # Reusable React hooks
│   ├── pages/            # Route-level page components
│   ├── styles/           # Global styles and theme
│   └── types/            # Shared frontend types
├── index.html
├── package.json
└── vite.config.js
```

## Notes for the team
- This branch contains frontend code only. No API client, server, backend, database, ORM, or environment secrets are included.
- Forms, booking, cart and dashboard numbers are visual/demo interactions only; they do not save or transmit data.
- The empty feature folders are reserved for future frontend components and integration work.
- Backend/API/database implementation is intentionally left to the teammates responsible for those layers.
