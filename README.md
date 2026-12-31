# Buukkly

Buukkly is a multi-service booking marketplace project being developed for Rwanda. It is intended to help customers discover service providers, explore services and availability, and manage bookings, while giving providers tools to manage their businesses and reservations.

> **Project status:** Under active development. The repository contains a React/Vite frontend and an Express/MongoDB backend. Features, integrations, security controls, and deployment readiness must be verified before the platform is used with real customers or payments. This README does not claim that the application is production-ready.

## Vision

Buukkly aims to bring multiple service categories into one marketplace, including:

- Wedding service providers and venues
- Barbers and salons
- Photography and videography
- Beauty and event services
- Additional service categories as the marketplace grows

The long-term platform is intended to support three main user groups:

- **Customers** — discover services, make bookings, and manage their booking activity.
- **Service providers** — manage business profiles, services, availability, and bookings.
- **Administrators** — oversee the marketplace, provider verification, users, and platform activity.

The availability of individual capabilities depends on the current implementation and is being assessed as development continues.

## Repository structure

The current repository is organized into two application directories:

```text
buukkly/
├── backend/              # Express API and MongoDB/Mongoose application
│   ├── config/           # Backend configuration
│   ├── controllers/      # Request and business-logic handlers
│   ├── middleware/       # Authentication and request middleware
│   ├── models/           # Mongoose data models
│   ├── routes/           # API route definitions
│   ├── server.js         # Backend entry point
│   └── package.json
│
├── buukkly/              # React + Vite frontend application
│   ├── src/
│   │   ├── admin/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layout/
│   │   ├── pages/
│   │   ├── user/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## Technology stack

### Frontend

- React
- Vite
- React Router
- Tailwind CSS
- Axios
- Lucide React icons

### Backend

- Node.js
- Express
- MongoDB
- Mongoose
- JSON Web Tokens
- bcrypt
- Brevo SDK
- Google APIs
- Stripe SDK

The presence of a dependency does not necessarily mean its integration is fully configured or production-ready.

## Local development

### Requirements

Install a supported Node.js LTS release and npm. You will also need access to a MongoDB database and any external services required by the features you intend to run.

### 1. Clone the repository

```bash
git clone https://github.com/tambinezap/buukkly.git
cd buukkly
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure the backend

Configure backend settings and credentials through local environment variables. Never commit real credentials or production secrets.

**Security setup is currently required before running the backend:** the database configuration must be changed to read its connection string from an environment variable, and any previously exposed credentials must be rotated. Do not copy credentials from repository files into a new environment file. Use newly generated credentials stored securely in your local environment.

The exact required environment-variable names should be confirmed from the backend configuration and integration code as it is prepared for development.

### 4. Start the backend

After the database configuration and required environment variables have been secured:

```bash
npm start
```

The backend currently defaults to port `5000`, unless `PORT` is configured.

### 5. Install frontend dependencies

Open a second terminal from the repository root:

```bash
cd buukkly
npm install
```

### 6. Start the frontend development server

```bash
npm run dev
```

Vite will print the local development URL in the terminal.

### Other frontend commands

Run a production build:

```bash
npm run build
```

Run ESLint:

```bash
npm run lint
```

Preview a built frontend locally:

```bash
npm run preview
```

The backend package currently does not define a working automated test suite. Testing coverage is part of the planned engineering work.

## API overview

The backend currently mounts route groups under these prefixes:

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | Authentication |
| `/api/services` | Service management |
| `/api/integrations` | External integrations |
| `/api/payments` | Payment and wallet-related operations |
| `/api/admin` | Administrative operations |
| `/api/public` | Public service and booking operations |
| `/api` | Availability and booking operations |

The root endpoint `/` currently responds with a basic API status message. Consult the route files for the exact endpoints, request formats, and authorization requirements.

## Security

Security is a priority for Buukkly. Before using the platform with real customer information or transactions:

- Rotate credentials that may have been exposed.
- Keep secrets out of source control and Git history.
- Use environment variables or a managed secrets service.
- Restrict CORS to approved application origins.
- Enforce server-side authentication, authorization, and ownership checks.
- Apply rate limits to authentication and other sensitive endpoints.
- Validate and limit incoming requests and file uploads.
- Verify payment-provider webhooks on the backend.
- Configure HTTPS, logging, monitoring, and database backups.
- Test security controls before production deployment.

Do not submit real customer information or process live payments in an unverified development environment.

## Development roadmap

Buukkly is being developed in controlled phases:

1. **Technical audit** — inspect the repository, document existing functionality, and identify risks.
2. **Security and backend foundation** — secure credentials, authentication, authorization, API configuration, and database startup.
3. **Database and architecture** — strengthen models, relationships, validation, and data integrity.
4. **Customer experience** — improve discovery, profiles, booking, and customer account workflows.
5. **Provider experience** — improve provider onboarding, verification, services, availability, and booking management.
6. **Booking engine** — ensure reliable availability, booking lifecycle, and conflict prevention.
7. **Payments** — validate supported payment methods, transaction handling, and reconciliation.
8. **Notifications and communication** — improve email, in-app notifications, and calendar updates.
9. **Reviews and trust** — support verified reviews and moderation.
10. **Administration** — strengthen platform management and auditability.
11. **UI/UX** — improve responsive design, accessibility, and usability.
12. **Testing** — add automated unit, integration, end-to-end, and security tests.
13. **Performance** — improve reliability, observability, and scalability.
14. **Deployment** — prepare staging and production environments with secure configuration.
15. **Production readiness** — verify all critical requirements before launch.

## Contributing and changes

During the initial audit, changes should be evidence-based and scoped to the approved development phase. Preserve existing working functionality, explain important architectural changes, and run relevant checks before proposing a merge.

Do not commit secrets, local environment files, dependency folders, database exports, or customer data.

## License

No project license has been specified in this repository yet. Unless and until a license is added, do not assume that the source code is available for reuse, redistribution, or modification under an open-source license.

## Project repository

[ tambinezap/buukkly on GitHub ](https://github.com/tambinezap/buukkly)
