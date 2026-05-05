# Household Services Platform

A full-stack, comprehensive platform designed to bridge the gap between customers needing household services (plumbing, electrical work, cleaning, etc.) and verified service providers. The platform supports standard bookings as well as an emergency assignment system for critical situations.

## 🛠️ Technology Stack

### Frontend
* **Core Framework**: React.js 18
* **Build Tool**: Vite
* **Routing**: React Router DOM v6
* **Icons**: Lucide React
* **Styling**: Vanilla CSS / Modules with responsive design

### Backend
* **Runtime Environment**: Node.js
* **Framework**: Express.js
* **Authentication**: JWT (JSON Web Tokens) with Bcrypt for secure password hashing
* **Database**: PostgreSQL (Migrated from MongoDB)
* **ORM**: Prisma Client v7
* **Payment Gateway**: Razorpay Integration (Includes Dev/Mock modes)
* **Email Service**: Nodemailer (For OTP validation and account recovery)
* **File Uploads**: Multer (For Profile pictures and KYC documents)

---

## 🏗️ Architecture & Core Models

The backend interacts with the PostgreSQL database through Prisma using the following core models:

1. **User Model**: Handles Customers, Providers, and Admins. Contains fields for authentication, KYC verification, emergency eligibility mapping, and stats.
2. **Booking Model**: Handles standard and emergency job lifecycle from `pending` -> `assigned` -> `in_progress` -> `completed`.
3. **KycDocument Model**: Used for validating service providers.
4. **AuditLog Model**: Used for tracking sensitive actions for administrative observation and security.

---

## ⚙️ Core Modules & Functions

### 1. Authentication Module (`/api/auth`)
* `POST /register`: Registers a new user and sends a 6-digit OTP via Nodemailer.
* `POST /verify-otp`: Validates the registration OTP and activates the account.
* `POST /login`: Authenticates the user with Bcrypt password comparison. Also supports unverified account handling by resending OTPs.
* `POST /forgot-password` & `/verify-reset-otp` & `/reset-password`: Implements a secure 3-step password recovery flow using OTP and strict time-based token expirations.

### 2. Booking Module (`/api/bookings`)
* `POST /`: Creates a new booking. For **critical** priority jobs, restricts users to 3 emergency bookings per month and forces proof-of-emergency uploads.
* `GET /available`: Fetches open jobs for available providers. Restricts emergency jobs strictly to `emergencyEligible` providers.
* `POST /:id/accept`: Provider accepts a job. System tracks `currentJob` logic so one provider cannot accept multiple overlapping jobs. Generates a physical Start-OTP for the customer.
* `POST /:id/start`: Validates the physical OTP between the provider and customer to mark the job as `in_progress`.
* `POST /:id/complete`: Marks the job complete. Checks if the provider has completed enough high-rated jobs to achieve `emergency_eligible` status via an automated algorithm.
* `POST /:id/rate`: Handles customer feedback and immediately adjusts the provider's `averageRating`.

### 3. Payment Module (`/api/payments`)
* `POST /create-order`: Coordinates with the Razorpay API to generate a unique `rzp_order_id` in paise constraints.
* `POST /verify`: Uses HMAC-SHA256 crypto to cryptographically verify Razorpay Webhook/Verification signatures (`razorpayOrderId` | `razorpayPaymentId`). Moves the booking status to `paid` upon success. 

### 4. Admin Analytics Module (`/api/admin`)
* `GET /analytics`: Aggregation pipelines combining Prisma endpoints to track `monthlyRevenue`, total users, and active provider ratios.
* `PATCH /providers/:id/kyc`: Administrator route to manually approve/reject compliance documents and trigger verification phases.
* `GET /emergency-monitoring`: Monitors frequent emergency abusers via dynamic Prisma aggregation querying.

### 5. Provider Management (`/api/providers`)
* `GET /dashboard`: Fetches the live portal containing current earnings pipeline, recent jobs, and total completed quotas.
* `POST /kyc`: Securely handles KYC document array states.

---

## 🚀 Intelligent Logic & Algorithms Implementations
* **Mongoose-to-Prisma Wrapping Architecture**: Complex database migration architecture mapping Prisma output constraints backwards to support legacy `.find()`, `.aggregate()`, and `.findById()` Mongoose routes natively without touching the core frontend APIs.
* **Emergency Auto-Assign Algorithm**: Evaluates providers based on physical availability, mathematical priority scores (Weighted average rating * 0.5 + completed jobs threshold + proximity simulation), distributing emergency bookings autonomously to the highest-scoring provider.

---

## 🏃🏽‍♂️ How to Run

1. **Install Dependencies**: Run `npm install` in both `backend` and `frontend/household`.
2. **Database Schema**: Execute `npx prisma db push` in `backend` to sync PostgreSQL tables.
3. **Start Backend**: Navigate to `backend` and run `npm run dev` (Runs on `http://localhost:5000`).
4. **Start Frontend**: Navigate to `frontend/household` and run `npm run dev` (Runs on `http://localhost:5173`).