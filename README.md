# Smart Ticket Management System

A full-stack MERN support ticketing platform. Customers raise tickets, agents work on assigned tickets, and admins manage users, assignments and reports.

## Features
- Registration with email OTP and mobile OTP verification
- Login with email or mobile number + password
- JWT access token + refresh token (HttpOnly cookie), logout with session revocation
- Forgot / reset password
- Role-based access control (admin, agent, customer) enforced on the backend
- Tickets: create, list, search, filter, paginate, edit, assign/reassign, archive
- Validated status lifecycle (Open, In Progress, Pending, Resolved, Closed) with full history
- Public comments and internal notes (internal notes hidden from customers)
- In-app notifications with read/unread state
- Dashboard with status counts, priority/category/department breakdowns, average resolution time, agent workload, date-range filter and CSV export
- Departments and user management APIs

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Redux Toolkit, RTK Query |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB |
| Auth | JWT, bcryptjs, email OTP (Nodemailer), SMS OTP |
| Validation | Zod |
| Security | Helmet, CORS, express-rate-limit, hashed OTPs |

## Project Structure
```
backend/src/
  config/          database connection
  modules/
    auth/          register, OTP, login, refresh, logout, password reset
    users/         user model and admin user APIs
    tickets/       tickets, comments, history
    departments/   departments
    notifications/ in-app notifications
    dashboard/     statistics, analytics, CSV export
    middleware/    auth, role access, error handling
  services/        email and SMS providers
  scripts/         makeAdmin.js
frontend/src/
  app/             store and base API
  features/        RTK Query APIs and slices
  pages/           auth, dashboard, tickets
  layouts/ components/ routes/
```

## Prerequisites
- Node.js 18 or newer
- MongoDB (local or Atlas)
- An SMTP account for email OTP
- An SMS provider account for mobile OTP

## Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# open .env and fill in real values
npm run dev
```
The API runs at `http://localhost:5000`. Health check: `GET /api/v1/health`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
The app runs at `http://localhost:5173`. CHECK: if your frontend has a `.env.example`, copy it to `.env` first.

## Environment Variables
Copy `backend/.env.example` to `backend/.env`. Never commit `.env`.

| Variable | Purpose |
|---|---|
| PORT | API port (default 5000) |
| MONGO_URI | MongoDB connection string |
| CLIENT_URL | Frontend URL allowed by CORS |
| JWT_ACCESS_SECRET / JWT_REFRESH_SECRET | Token signing secrets |
| ACCESS_TOKEN_EXPIRES | Access token lifetime (e.g. 15m) |
| REFRESH_TOKEN_DAYS | Refresh token lifetime in days |
| OTP_SECRET | Secret used when hashing OTPs |
| OTP_EXPIRES_MIN | OTP lifetime in minutes |
| OTP_RESEND_COOLDOWN_SEC | Wait time between OTP resends |
| OTP_MAX_ATTEMPTS | Wrong attempts allowed per OTP |
| OTP_MAX_RESENDS | Resends allowed per OTP challenge |
| MAIL_FROM and SMTP settings | Email OTP delivery |
| SMS provider settings | Mobile OTP delivery |

## Creating the First Admin and Agents
Everyone who registers is a **customer**. Roles are never accepted from the browser.
1. Register a normal account and verify both OTPs.
2. Promote it to admin (CHECK the exact usage in the script):
```bash
cd backend
node src/scripts/makeAdmin.js user@example.com
```
3. An admin can change other users' roles with `PATCH /api/v1/users/:id` (`{"role":"agent"}`).

Log out and log in again after a role change so the new token carries the new role.

## Roles and Permissions
| Capability | Admin | Agent | Customer |
|---|---|---|---|
| Create ticket | Yes | Yes | Yes |
| View tickets | All | Assigned / own | Own only |
| Assign / reassign | Yes | No | No |
| Change status | Any valid transition | Assigned tickets | Reopen or close own resolved ticket |
| Internal notes | Yes | Yes | No |
| Archive ticket | Yes | No | No |
| Manage users | Yes | No | No |
| Dashboard analytics / export | Yes | Own scope | No |

## API Overview (base path `/api/v1`)
| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Register |
| POST | /auth/verify-email-otp, /auth/verify-mobile-otp | Verify OTPs |
| POST | /auth/resend-otp | Resend OTP |
| POST | /auth/login | Login |
| POST | /auth/refresh-token | Refresh access token |
| POST | /auth/logout | Logout and revoke session |
| POST | /auth/forgot-password, /auth/reset-password | Password recovery |
| POST / GET | /tickets | Create / list tickets |
| GET / PATCH / DELETE | /tickets/:id | View / update / archive |
| PATCH | /tickets/:id/status | Change status |
| PATCH | /tickets/:id/assign | Assign or reassign (admin) |
| GET | /tickets/:id/history | Status and assignment history |
| GET / POST | /tickets/:id/comments | List / add comment or internal note |
| GET / POST | /departments | List / create departments |
| GET / PATCH | /users, /users/:id | List users / update role or status (admin) |
| GET | /dashboard/statistics | Summary counts |
| GET | /dashboard/analytics | Breakdowns and workload |
| GET | /dashboard/export | CSV export |
| GET | /notifications | List notifications |
| PATCH | /notifications/:id/read, /notifications/read-all | Mark read |

All list endpoints support pagination. Responses use `{ success, data, ... }`.

## Security Notes
- Authorization is enforced by backend middleware and resource-level ownership checks.
- OTPs are stored hashed, expire, are attempt-limited and resend-limited.
- Passwords are hashed with bcryptjs.
- Refresh tokens are stored hashed and revoked on logout.
- Secrets live in environment variables only.
- Tickets are archived (soft delete), never permanently removed, so history is kept for audit.

## Build
```bash
cd frontend
npm run build
```

## Known Gaps
- File attachments are not implemented yet.
- Swagger/OpenAPI documentation is not added yet.
- Automated tests are not added yet.
- Real-time updates (Socket.IO) are not implemented; notifications are fetched on page load.