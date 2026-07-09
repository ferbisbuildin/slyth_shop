# System Architecture & Technical Specification Document
## Project: Commercial E-Commerce Platform
**Target Infrastructure Budget:** $0/Month (Lifetime Free Tiers for Production)
**Development Scope:** Next.js (Frontend) + Python (Backend) + Supabase (PostgreSQL Database)

---

## 1. High-Level Architecture Overview

The system architecture is explicitly designed to bypass ongoing infrastructure costs completely while remaining 100% compliant with commercial use Terms of Service (ToS). Business logic validation and state mutations are securely isolated inside a private Python backend, while user sessions and static interfaces are delegated to specialized, cost-free cloud infrastructure layers.

```
       +--------------------------------------------+
       |             Next.js Frontend               |
       |         (Hosted on Cloudflare Pages)       |
       +------+"                       "+-----------+
              |                         |
    (Auth / OAuth Requests)    (Secured API Requests via JWT)
              |                         |
              v                         v
+-------------+-------------+    +------+--------------------+
|       Supabase Auth       |    |      Python Backend       |
|  (User & Google Sessions)  |    |    (Hosted on Render)     |
+---------------------------+    +----------+----------------+
                                            |
                                 (Direct SQL Connection via
                                  Bypassed RLS Service Key)
                                            |
                                            v
                                 +----------+----------------+
                                 |  Supabase PostgreSQL DB   |
                                 |   (Private Table Access)  |
                                 +---------------------------+
```

---

## 2. Component Tech Stack & Infrastructure Breakdown

### 2.1. Frontend Presentation Layer
* **Framework:** `Next.js` (React framework with App Router, utilizing Server-Side Rendering (SSR) for catalog SEO and Static Site Generation (SSG) for high-performance static pages).
* **Styling Engine:** `Tailwind CSS` (Utility-first CSS engine compiled at build time, resulting in minimal CSS payloads).
* **Deployment platform:** `Cloudflare Pages`
    * **Commercial Legality:** 100% Permitted on Free Tier.
    * **Limits & Provisions:** Unlimited bandwidth (Fair-Use policy), built-in global CDN routing, and auto-renewing SSL Certificates.

### 2.2. Core Backend Application Layer
* **Language & Framework:** `Python 3.11+` using `FastAPI` (or `Flask`). FastAPI is highly recommended due to native asynchronous execution, speed optimization, and auto-generated OpenAPI docs.
* **Deployment Engine:** `Render` (Free Instance Tier).
* **Anti-Idling Implementation:** Render's free tier automatically suspends (spins down) the active process container after 15 consecutive minutes of service inactivity, causing a 30 to 50-second latency spike on the next inbound request.
    * **Resolution Engine:** Integration of an external HTTP cron engine (`UptimeRobot` or `cron-job.org`). 
    * **Execution Rule:** An automatic baseline HTTP standard payload `GET /health` ping will be dispatched to the API gateway wrapper every **10 minutes** to artificially block container sleep intervals, maintaining a 24/7 immediate server lifecycle state.

### 2.3. Relational Database Layer
* **Engine Engine:** `Supabase` (Managed dedicated PostgreSQL instance running on AWS infra structures).
* **Limits & Provisions:** 500 MB flat storage capacity (equivalent to roughly ~15,000 to 25,000 alphanumeric index transactional rows and product SKU tracking data rows).
* **Database Retention Safeguard:** Supabase automatically pauses idle projects left without API calls for 7 days. The configured `UptimeRobot` service targeting the Python API layer automatically mitigates this, as the backend will constantly run persistent pool connections directly into the database.

### 2.4. Cloud Media Asset Layer
* **Image Management Platform:** `Cloudinary`
    * **Limits & Provisions:** 25 Net Unified Monthly Credits.
    * **Consumption Strategy Allocation:**
        * **Storage Asset Cache:** 5 GB allocation space (~3,000 to 5,000 catalog assets optimized programmatically).
        * **Dynamic Transformations:** 5,000 run-time image modifications.
        * **Bandwidth Egress Allocation:** 15 GB delivery allocation room every rolling month.
    * **Alternative Fallback Matrix:** If data requirements spike beyond bounds, the infrastructure can seamlessly shift over to a `Cloudflare R2` object storage wrapper (offering a flat 10 GB limit at zero bandwidth egress fees).

---

## 3. Account Ownership & Security Boundaries

### 3.1. Provisioning Governance Protocol
To maintain strict boundaries regarding service agreement adherence, engineering liability, and long-term ownership, all services are isolated into a dedicated business master account.
* **The Master Credential Key:** Create a dedicated single-purpose administrative email structure (e.g., `shop.clientname@gmail.com`).
* **Infrastructure Sign-ups:** Cloudflare, Render, Supabase, Cloudinary, and UptimeRobot must be created exclusively via this single master email entity.
* **Registration Domain Boundary:** The primary custom root-level domain name (e.g., `clientstore.com`) must be procured through the client's explicit account registry (Namecheap/Cloudflare Domains).

### 3.2. Supabase Cloud Security Policy Engine
During initialization, the database configuration matrix must be locked down to prevent direct internet access exposure endpoints.

| Security Directive Parameter | Required Setting Status | Security Logic Framework |
| :--- | :--- | :--- |
| **Enable Data API** | **CHECKED ($\\checkmark$)** | Exposes necessary hooks for Next.js to talk directly to user validation modules. |
| **Automatically Expose New Tables** | **UNCHECKED ($\\square$)** | Blocks the public internet from mapping database entity fields directly. |
| **Enable Automatic RLS** | **CHECKED ($\\checkmark$)** | Activates the core engine firewall overlay (Row-Level Security) across all new tables. |

* **Python Connection Path:** The backend app utilizes the secret admin security bypass token (`Service Role Key`). This token bypasses the RLS constraints natively, routing securely away from the open client interface layer.

---

## 4. Session Validation & Authentication Pattern

The architecture completely decouples session tracking and authentication overhead from the Python application code, leveraging Supabase's native user provisioning frameworks.

### 4.1. 1-Click Social Sign-In Configuration Map (Google Identity Providers)
1.  **Google Cloud Platform console Setup:** Set up an isolated project space on Google Developer Console. Configure the OAuth Consent Screen and map out matching redirect credentials points.
2.  **Secret Provision Handling:** Paste the generated Google Client ID and Client Secret into the Supabase Authentication dashboard console.
3.  **Frontend Execution Client Logic:** Next.js invokes authentication parameters without complex callback routing engines using basic Javascript clients:
    ```javascript
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: 'https://clientstore.com/dashboard' }
    });
    ```

### 4.2. API Authentication Authorization Loop
To process actions requiring security validation (e.g., `POST /orders`), the architecture enforces the following token validation routine:

```
[ Next.js Frontend ] --( Appends Bearer JWT in Header )--> [ Python API Backend ]
                                                                   |
                                                      (Verifies Public Signature Engine)
                                                                   |
                                                                   v
                                                      [ Extracts User UUID Context ]
                                                                   |
                                                                   v
                                                      [ Executes DB Call via Service Key ]
```

1.  **Token Issuance:** Upon successful Google authentication, Supabase gives the Next.js frontend application a secure, short-lived cryptographic **JWT (JSON Web Token)** token string.
2.  **Request Appending:** The Next.js client app injects the current access token directly into the backend payload request wrapper header: `Authorization: Bearer <JWT_STRING>`.
3.  **Decryption & Context Verification:** The FastAPI backend intercepts the incoming payload, validates the token signature directly using Supabase's public encryption keys, extracts the verified user identity token parameter (`user_id`), and passes it safely to the internal PostgreSQL tables.
