# PetCare Hub — PetCare Hub Frontend

A frontend-only React application for the PetCare Hub university project. The colorful PetCare Hub design is preserved, with a responsive fixed sidebar and role-based demo workspaces.

## Tech stack
- React 18 + Vite
- React Router
- JavaScript / JSX
- CSS
- Lucide icons

## Run locally
From the repository root:

```bash
npm install
npm run dev
```

## Demo accounts
All demo accounts use the password `PetCare Hub123`. Choose the matching account type on the Login page.

| Role | Demo email |
|---|---|
| Pet Owner | owner@PetCare Hub.demo |
| Veterinarian | vet@PetCare Hub.demo |
| Shelter Staff | shelter@PetCare Hub.demo |
| Pet Shop Owner | shop@PetCare Hub.demo |
| Service Provider | provider@PetCare Hub.demo |
| Administrator | admin@PetCare Hub.demo |

## Frontend routes
| Page | Route | Access |
|---|---|---|
| Home | / | Public |
| Login | /auth/login | Public |
| Member Portals | /portals | Public |
| Registration | /auth/register | Public |
| Adoption | /adoption | Public browse; Pet Owner login required to apply |
| Services | /services | Public browse; Pet Owner login required to book |
| Marketplace | /marketplace | Public browse; Pet Owner login required to buy |
| Pet Owner Dashboard | /owner/dashboard | Pet Owner |
| Pet Healthcare | /owner/healthcare | Pet Owner |
| Veterinarian Dashboard | /veterinarian/dashboard | Veterinarian |
| Shelter Staff Dashboard | /shelter/dashboard | Shelter Staff |
| Pet Shop Owner Dashboard | /shop/dashboard | Pet Shop Owner |
| Service Provider Dashboard | /provider/dashboard | Service Provider |
| Admin Dashboard | /admin/dashboard | Administrator |

## Authentication and demo behavior
- The app has a frontend-only demo authentication context.
- A successful demo login stores the current demo user in browser localStorage so refreshes keep the demo session.
- Each dashboard route is guarded by its matching role. Guests are redirected to Login; users with a different role are redirected to their own workspace.
- Logout clears the demo session.
- Registration stores a demo account in browser localStorage so it can be used again after logout; it does not create a real server account.
- Demo cart, booking and adoption actions are visual/local previews only.

## Folder structure
```text
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── layout/       # Navbar, Sidebar, SiteShell, DashboardLayout, ProtectedRoute
│   │   └── ui/           # Reusable UI components
│   ├── context/          # Frontend demo authentication context
│   ├── data/             # Reserved for static demo content
│   ├── features/         # Reserved feature modules
│   ├── hooks/            # Reserved reusable hooks
│   ├── pages/            # Route-level pages and role dashboards
│   ├── styles/           # Global theme and responsive styles
│   └── types/            # Reserved for future team contracts
├── index.html
├── package.json
└── vite.config.js
```

## Backend integration boundary
This branch is frontend-only. No backend server, API client, database, ORM, payment integration or external account authentication is included. The local demo session and sample data are placeholders for the teammates who will implement the backend and connect real services.
