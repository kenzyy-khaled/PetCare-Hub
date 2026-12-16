# PetCare Hub — Frontend Demo

A frontend-only React application for the PetCare Hub university project. It includes a responsive collapsible sidebar, Egyptian demo accounts, Arabic/Egyptian sample content, and role-based demo workspaces.

## Tech stack
- React 18 + Vite
- React Router
- JavaScript / JSX
- CSS
- Lucide icons

## Run locally
From the repository root:

```bash
cd frontend
npm install
npm run dev
```

## Demo accounts
Choose the matching role on the Login page. All demo accounts use this password:

**Password: `PetCare123`**

| Role | Demo name | Demo email |
|---|---|---|
| Pet Owner | أحمد محمد | owner@petcarehub.demo |
| Veterinarian | د. مريم أحمد | vet@petcarehub.demo |
| Shelter Staff | سارة محمود | shelter@petcarehub.demo |
| Pet Shop Owner | عمر حسن | shop@petcarehub.demo |
| Service Provider | نور علي | provider@petcarehub.demo |
| Administrator | يوسف خالد | admin@petcarehub.demo |

The Login page's demo account cards auto-fill the email, password, and role.

## Frontend routes
| Page | Route | Access |
|---|---|---|
| Home | / | Public |
| Login | /auth/login | Public |
| Member Portals | /portals | Public |
| Registration | /auth/register | Public |
| Adoption | /adoption | Browse public; Pet Owner login required to apply |
| Adoption checkout | /adoption/checkout | Pet Owner |
| Services | /services | Browse public; Pet Owner login required to book |
| Marketplace | /marketplace | Browse public; Pet Owner login required to buy |
| Shop checkout | /marketplace/checkout | Pet Owner |
| Pet Owner Dashboard | /owner/dashboard | Pet Owner |
| Pet Healthcare | /owner/healthcare | Pet Owner |
| Veterinarian Dashboard | /veterinarian/dashboard | Veterinarian |
| Shelter Staff Dashboard | /shelter/dashboard | Shelter Staff |
| Pet Shop Owner Dashboard | /shop/dashboard | Pet Shop Owner |
| Service Provider Dashboard | /provider/dashboard | Service Provider |
| Admin Dashboard | /admin/dashboard | Administrator |

## Demo behavior and limitations
- Authentication and registration are frontend-only. Demo sessions and accounts are stored in browser localStorage.
- Dashboard routes are guarded by role. Guests are redirected to login, and users with a different role are redirected to their own workspace.
- Adoption, checkout, cart, service booking, and sample order history are local demonstrations only.
- Prices are displayed in Egyptian pounds (EGP).
- No backend, API, database, real payment gateway, or real delivery integration is connected. Do not use real payment or personal data.

## Folder structure
```text
frontend/
├── public/
├── src/
│   ├── components/layout/  # Navbar, Sidebar, SiteShell, DashboardLayout, ProtectedRoute
│   ├── components/ui/      # Reusable UI components
│   ├── context/            # Frontend demo authentication
│   ├── pages/              # Route-level pages and dashboards
│   └── styles/              # Global theme and responsive styles
├── index.html
├── package.json
└── vite.config.js
```
