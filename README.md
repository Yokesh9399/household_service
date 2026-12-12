# FixKaro – Household Services Marketplace

React 18 + Vite frontend connected to Spring Boot 3.2 + MySQL backend.

---

## Project Structure

```
household_service/
├── frontend/household/     ← React 18 + Vite
└── backend/                ← Spring Boot 3.2 + MySQL
```

---

## Prerequisites

- Java 21 (JDK)
- Maven 3.9+
- MySQL 8.x
- Node.js 18+

---

## Phase 1 – MySQL Setup (PowerShell / MySQL CLI)

```sql
-- Run in MySQL as root
CREATE DATABASE fixkaro_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create dedicated app user (recommended)
CREATE USER 'fixkaro_app'@'localhost' IDENTIFIED BY 'YOUR_SECURE_PASSWORD';
GRANT ALL PRIVILEGES ON fixkaro_db.* TO 'fixkaro_app'@'localhost';
FLUSH PRIVILEGES;
```

---

## Phase 2 – Backend Setup

```powershell
cd household_service\backend

# Copy and edit environment file
copy .env.example .env
# Edit .env with your DB credentials and JWT secret

# Build
mvn clean package -DskipTests

# Run tests
mvn test

# Start backend
mvn spring-boot:run
```

Backend runs at: http://localhost:8081

Health check: http://localhost:8081/actuator/health

Flyway will automatically create all tables on first run.

---

## Phase 3 – Frontend Setup

```powershell
cd household_service\frontend\household

npm install

npm run dev
```

Frontend runs at: http://localhost:5173

The Vite proxy forwards all `/api/*` calls to `http://localhost:8081`.

---

## Authentication Modes

### Real Mode (Spring Boot connected)
1. Go to http://localhost:5173/register
2. Register as Customer or Provider
3. Enter the OTP shown in backend console logs (dev mode)
4. Login at http://localhost:5173/login

### Demo Mode (no backend required)
1. Go to http://localhost:5173
2. Click "Enter as Customer / Provider / Admin"
3. Uses mock data — no real API calls

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register customer or provider |
| POST | /api/auth/login | Login |
| POST | /api/auth/verify-otp | Verify OTP |
| GET | /api/auth/me | Get current user |
| POST | /api/auth/logout | Logout |
| POST | /api/auth/forgot-password | Request password reset OTP |
| POST | /api/auth/verify-reset-otp | Verify reset OTP |
| POST | /api/auth/reset-password | Set new password |

### Customer
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/customers/profile | Get profile |
| PUT | /api/customers/profile | Update profile |
| GET | /api/customers/dashboard | Dashboard stats |
| GET | /api/customers/notifications | Notifications |
| PATCH | /api/customers/notifications/{id}/read | Mark read |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/bookings | Create booking |
| GET | /api/bookings/my-bookings | Customer's bookings |
| GET | /api/bookings/{id} | Get booking |
| POST | /api/bookings/{id}/cancel | Cancel |
| POST | /api/bookings/{id}/rate | Rate provider |
| POST | /api/bookings/{id}/accept | Provider accepts |
| POST | /api/bookings/{id}/start | Provider starts (OTP) |
| POST | /api/bookings/{id}/complete | Provider completes |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/payments/create-order | Create Razorpay order |
| POST | /api/payments/verify | Verify payment |
| GET | /api/payments/{bookingId} | Get payment info |

### Provider
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/providers/dashboard | Dashboard |
| GET | /api/providers/available-jobs | Available jobs |
| GET | /api/providers/jobs | My jobs |
| PATCH | /api/providers/availability | Toggle availability |
| PATCH | /api/providers/skills | Update skills |
| POST | /api/providers/kyc | Upload KYC |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/dashboard | Analytics |
| GET | /api/admin/users | All users |
| GET | /api/admin/bookings | All bookings |
| PATCH | /api/admin/users/{id}/block | Block/unblock user |
| PATCH | /api/admin/providers/{id}/{action} | Provider lifecycle |
| GET | /api/admin/audit-logs | Audit trail |

---

## Razorpay Integration

- Leave `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` empty in `.env` for **dev/mock mode**
- PaymentModal automatically detects dev mode and simulates payment
- For real payments: add your Razorpay test keys to `.env`

---

## Environment Variables (.env)

```
DB_URL=jdbc:mysql://localhost:3306/fixkaro_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
DB_USERNAME=root
DB_PASSWORD=your_password

JWT_SECRET=your-long-random-secret-at-least-32-chars
JWT_EXPIRATION=86400000

SERVER_PORT=8081

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

---

## Database Tables (created by Flyway)

- `users` — customers, providers, admins
- `bookings` — all service bookings
- `payments` — Razorpay payment records
- `kyc_documents` — provider KYC
- `notifications` — user notifications
- `audit_logs` — admin action trail
