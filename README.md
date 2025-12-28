# Vehicle Marketplace Admin Dashboard

A professional React admin dashboard for managing the Vehicle Marketplace platform.

## Features

- **Role-Based Access Control (RBAC)**
  - SuperAdmin: Full access including user management
  - Admin: Listing approval, KYC verification, reports
- **Dashboard Overview** with key metrics
- **Listing Management** - Approve/reject vehicle listings
- **User Management** (SuperAdmin only)
- **KYC Verification** - Approve/reject seller KYC
- **Master Data Management** - Categories, brands, models, cities
- **Reports & Analytics**

## Tech Stack

- React 18
- Vite
- Material-UI v5
- React Query
- Zustand
- React Router v6
- Axios

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The dashboard will run on `http://localhost:3000`

### Build

```bash
npm run build
```

## Environment Setup

The dashboard connects to the backend API. Configure the proxy in `vite.config.js`:

```javascript
server: {
  port: 3000,
  proxy: {
    '/api': {
      target: 'http://localhost:5002',
      changeOrigin: true
    }
  }
}
```

## Login

Use the admin test token for authentication:

- Email: `admin@example.com`
- Password: `ADMIN_TEST_TOKEN`

The backend determines the role (admin/superadmin) based on the user account.

## Project Structure

```
src/
├── api/              # API clients and endpoints
├── components/       # Reusable components
├── hooks/            # Custom hooks (usePermissions)
├── layouts/          # Layout components
├── pages/            # Page components
├── store/            # Zustand state management
├── utils/            # Utility functions
└── constants/        # Constants and enums
```

## Features by Role

### SuperAdmin
- ✅ All Admin features
- ✅ User management (suspend/ban)
- ✅ Create new admins
- ✅ Delete master data

### Admin
- ✅ Dashboard overview
- ✅ Approve/reject listings
- ✅ Approve/reject KYC
- ✅ Manage master data (create/update)
- ✅ View reports

## License

Private - All rights reserved
