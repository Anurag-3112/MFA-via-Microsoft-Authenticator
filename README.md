# MFA Auth (React + Node.js + Express + MongoDB)

Full-stack authentication application with **Microsoft Authenticator** compatible TOTP Multi-Factor Authentication (QR code setup + 6-digit verification).
https://client-flax-eta.vercel.app/
 
## Project Structure

- `server/` — Node.js + Express + Mongoose API (`/api/auth/*`, `/api/mfa/*`, `/api/health`)
- `client/` — React + Vite frontend with Plain CSS and accessible form validation

## Setup

### 1. Configure MongoDB Atlas

Edit `server/.env` (created from `server/.env.example`) and set your MongoDB Atlas connection string:

```env
PORT=5001
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/mfa-app?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-strong-random-secret
MFA_ISSUER=MFA Auth
```

### 2. Install Dependencies

```bash
npm --prefix server install
npm --prefix client install
```

### 3. Run the Application

Start the backend (port `5001`) and frontend (port `5173`) in separate terminals:

```bash
npm run dev:server
```

```bash
npm run dev:client
```

Open `http://localhost:5173` in your browser.

## Flow

1. **Create account** or **Sign in** with email and password.
2. **Set up Microsoft Authenticator**: scan the generated QR code (`+` -> `Other account (Google, Facebook, etc.)`), then enter the 6-digit code to activate MFA.
3. **Sign out & test 2FA login**: sign back in with your email and password, then enter the live 6-digit code from Microsoft Authenticator.
