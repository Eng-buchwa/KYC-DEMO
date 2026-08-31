# TRADA KYC Demo

Phase 4 provides authentication, organization KYC review, secure verification tokens, organization verification relationships, and verification-based activation. It intentionally does not contain shipments, products, orders, inventory, or transportation workflows.

## Requirements

- Python 3.11 or newer

## Setup

### 1. Create a virtual environment

```bash
python -m venv .venv
```

### 2. Activate the virtual environment

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

macOS or Linux:

```bash
source .venv/bin/activate
```

### 3. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure the environment

Windows PowerShell:

```powershell
Copy-Item .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

macOS or Linux:

```bash
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Replace the placeholder `JWT_SECRET` in `.env` with the generated value. Never commit `.env`.

### 5. Start the application

```bash
uvicorn app.main:app --reload
```

The API runs at `http://127.0.0.1:8000` by default.

### 5a. Start the Phase 1 frontend

In a second PowerShell terminal:

```powershell
Copy-Item frontend/.env.example frontend/.env
npm install --prefix frontend
npm run dev --prefix frontend
```

Open `http://localhost:5173`. The frontend currently includes authentication,
organization onboarding, KYC submission/status, the dashboard shell, and an
ADMIN-only KYC review portal. Verification screens are reserved for a later
frontend phase.

### 6. Open Swagger documentation

Open `http://127.0.0.1:8000/docs` in a browser.

## Endpoints

- `GET /` confirms that the API is running.
- `GET /health` executes a simple query against SQLite and returns `{"status": "healthy"}` when the database connection works.
- `POST /auth/register` creates a user with the `USER` system role.
- `POST /auth/login` validates credentials and returns a JWT bearer token.
- `GET /auth/me` returns the authenticated user.
- `POST /organizations` creates the authenticated user's organization.
- `GET /organizations/me` returns the authenticated user's organization.
- `POST /kyc` submits registration and TIN details with a required PDF, JPG, or PNG TIN document (maximum 5 MB).
- `GET /kyc/me` returns the organization's KYC application.
- `GET /kyc/me/tin-document` downloads the authenticated organization's TIN document.
- `GET /admin/kyc` lists KYC applications for an admin.
- `GET /admin/kyc/{kyc_id}` returns one KYC application for an admin.
- `GET /admin/kyc/{kyc_id}/tin-document` downloads a TIN document for an admin.
- `PATCH /admin/kyc/{kyc_id}/approve` approves a KYC application.
- `PATCH /admin/kyc/{kyc_id}/reject` rejects a KYC application with a reason.
- `POST /verification-tokens` issues a recipient-specific verification token.
- `POST /verification-tokens/redeem` redeems a token for the authenticated organization.
- `GET /verifications/me` lists the authenticated organization's active verification relationships.

## Configuration

Settings are loaded from environment variables and an optional local `.env` file. The default database URL is `sqlite:///./trada_kyc_demo.db`. Private TIN documents are stored under `KYC_UPLOAD_DIR`; JWT, upload, and verification settings are documented in `.env.example`.

## Swagger Authentication Walkthrough

1. Start the server and open `http://127.0.0.1:8000/docs`.
2. Expand `POST /auth/register`, select **Try it out**, and submit:

   ```json
   {
     "email": "manufacturer@example.com",
     "password": "Test1234!"
   }
   ```

3. Confirm the response is `201 Created` and contains no password or password hash.
4. Expand `POST /auth/login` and submit the same JSON credentials.
5. Copy only the `access_token` value from the response.
6. Select **Authorize** at the top of Swagger, paste the token into the HTTP Bearer field, and select **Authorize**.
7. Call `GET /auth/me` and confirm it returns the registered user.
8. Call `POST /auth/login` with an incorrect password and confirm it returns `401 Unauthorized`.

## Create a Development Admin

Create an admin locally before testing KYC review. This command is intentionally a local CLI operation rather than a public API endpoint:

```bash
python -m app.seed_admin
```

The development credentials are `admin@trada.com` / `Admin1234!`. The command leaves an existing account unchanged and never stores the plaintext password in the database. Public registration always creates the `USER` role.

## Phase 3 Swagger Walkthrough

Swagger retains one bearer identity at a time. Use **Authorize** to replace the current token whenever these steps switch users.

### Manufacturer

1. Register `manufacturer@test.com` with password `Test1234!` through `POST /auth/register`.
2. Log in through `POST /auth/login`, copy the access token, and authorize Swagger.
3. Call `POST /organizations`:

   ```json
   {
     "name": "Demo Manufacturer",
     "organization_type": "MANUFACTURER"
   }
   ```

4. Confirm the organization status is `PENDING_KYC`.
5. Call `POST /kyc`:

   ```json
   {
     "registration_number": "MFG-001",
     "tin": "TIN-MFG-001"
   }
   ```

6. Confirm the KYC status is `UNDER_REVIEW` and record its ID.
7. Log in as `admin@trada.com`, replace the Swagger token, and call `PATCH /admin/kyc/{kyc_id}/approve`.
8. Confirm KYC is `APPROVED` and the nested organization is `ACTIVE`.

### Distributor

1. Register and log in as `distributor@test.com` with password `Test1234!`.
2. Create `Demo Distributor` with organization type `DISTRIBUTOR`.
3. Submit KYC using `DST-001` and `TIN-DST-001`.
4. Log in as the admin and approve the Distributor KYC.
5. Confirm KYC is `APPROVED` but the organization is `PENDING_VERIFICATION`.

### Logistics

1. Register and log in as `logistics@test.com` with password `Test1234!`.
2. Create `Demo Logistics` with organization type `LOGISTICS`.
3. Submit KYC using `LOG-001` and `TIN-LOG-001`.
4. Log in as the admin and approve the Logistics KYC.
5. Confirm KYC is `APPROVED` but the organization is `PENDING_VERIFICATION`.

### Rejection

Reject an `UNDER_REVIEW` application through `PATCH /admin/kyc/{kyc_id}/reject`:

```json
{
  "reason": "Registration number could not be verified."
}
```

The KYC and organization both become `REJECTED`.

## Phase 4 Swagger Walkthrough

Swagger retains one bearer identity at a time. Use **Authorize** to replace the token whenever the steps switch users.

### Verify a Distributor

1. Complete the Phase 3 Manufacturer and Distributor walkthroughs. Confirm the Manufacturer is `ACTIVE`, the Distributor KYC is `APPROVED`, and the Distributor is `PENDING_VERIFICATION`.
2. Log in as the Manufacturer and authorize Swagger with its access token.
3. Call `GET /organizations/me` and record the Manufacturer organization ID if desired.
4. Record the Distributor organization ID from the Distributor's `GET /organizations/me` response.
5. As the Manufacturer, call `POST /verification-tokens`:

   ```json
   {
     "recipient_organization_id": 2,
     "purpose": "DISTRIBUTOR_VERIFICATION"
   }
   ```

6. Replace `2` with the Distributor organization ID and copy the returned raw `token`. It is returned only by this response.
7. Log in as the Distributor, replace the Swagger bearer token, and call `POST /verification-tokens/redeem`:

   ```json
   {
     "token": "<raw-token-from-step-6>"
   }
   ```

8. Confirm the response contains an `ACTIVE` `MANUFACTURER_DISTRIBUTOR` relationship.
9. Call `GET /organizations/me` and confirm the Distributor is `ACTIVE`.
10. Redeem the same token again and confirm the API returns `409 Conflict` because it is already used.

### Verify Logistics

1. Complete the Logistics walkthrough and confirm its KYC is `APPROVED` and its organization is `PENDING_VERIFICATION`.
2. Log in as an active Manufacturer or active Distributor.
3. Call `POST /verification-tokens` with the Logistics organization ID:

   ```json
   {
     "recipient_organization_id": 3,
     "purpose": "LOGISTICS_VERIFICATION"
   }
   ```

4. Log in as the Logistics user and redeem the returned raw token through `POST /verification-tokens/redeem`.
5. Confirm `GET /organizations/me` now reports `ACTIVE`.
6. Call `GET /verifications/me` to inspect the active relationship.

### Invalid Relationship

1. Log in as an active Distributor.
2. Try `POST /verification-tokens` with another Distributor's ID and purpose `DISTRIBUTOR_VERIFICATION`.
3. Confirm the API returns `400 Bad Request` because Distributor-to-Distributor verification is not allowed.
