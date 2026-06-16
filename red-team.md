# Red-Team Report: Exonerate TideCloak App

## **What it is**

Exonerate is a Next.js 16 / React 19 demo-style TideCloak application for exoneration motions and sealed evidence. It uses:

- `@tidecloak/nextjs` client provider for login, encryption, and decryption.
- `@tidecloak/nextjs/server` middleware and token verification for a narrow `/protected` route and `/api/protected`.
- TideCloak-generated config with embedded JWK material in `tidecloak.json`.
- Client-side `localStorage` as the primary application data store for motions, evidence, signature counters, and ciphertext.
- A custom `/tide_dpop/...` route serving Tide’s DPoP helper HTML with CSP hashes.

This audit assumes the required Tide Red Team attacker model: a privileged insider with root on the server and database, plus rogue admin/server compromise scenarios. Tide can reduce blast radius for identity keys and Tide-encrypted payloads, but the application remains responsible for server-side authorization, JWT validation evidence, DPoP enforcement, policy/Forseti gating, secure deployment configuration, and bundle integrity.

## **Posture verdict**

**Partial TideCloak integration with significant application-responsibility gaps.** The app demonstrates Tide login, client encryption/decryption, a DPoP helper page, and some server-side SDK token verification. However, the core “quorum,” signing, filing, route protection, and policy claims are implemented mostly as client-side state in `localStorage`, not as server-enforced or Forseti/policy-gated controls. Evidence encryption exists, but metadata and authorization state remain mutable/exposed on the client. Global CSP/SRI is absent. JWT verification is delegated to the SDK but the required app-evidence of `createLocalJWKSet` and explicit `iss`/`azp`/`exp`/`iat` checks is not present in the application source.

## **Findings**

### Finding 1 — Core motion quorum/signing is client-side mutable state, not cryptographic or policy enforcement

- **Traditional outcome + severity:** **HIGH.** A user, malicious script, browser extension, or compromised client can alter `localStorage` to increment signatures or mark a motion as filed. The app presents this as quorum-based filing, but the provided code does not show cryptographic signature collection, server validation, auditability, or Forseti policy gating.
- **Tide neutralization:** Tide can protect Tide-encrypted payload contents when `doEncrypt`/`doDecrypt` are correctly used, but Tide does **not** automatically make arbitrary client-side counters authoritative. The app must bind signing/filing to verifiable identities, roles, and policy decisions.
- **Mechanism:** The `onSign` handler reads motions from `localStorage`, increments `signersCurrent`, derives `status`, and writes the result back to `localStorage`.
- **Evidence:**
  - `app/motions/[id]/page.tsx:47` defines `onSign`.
  - `app/motions/[id]/page.tsx:53-57` reads the motion from `localStorage` and locates it by ID.
  - `app/motions/[id]/page.tsx:59-61` computes `newCount` and `newStatus` client-side.
  - `app/motions/[id]/page.tsx:62` writes the updated motion back to `localStorage`.
  - `app/motions/seed/page.tsx:68-76` performs the same client-side signature increment for the seed motion.
- **Residual:** Even with Tide authentication, any state that is only client-side remains tamperable by the authenticated user’s browser context. Production quorum/signing must be server-verified and/or cryptographically signed with policy-enforced identities.

---

### Finding 2 — Forseti / policy gating for quorum and access control is not evidenced

- **Traditional outcome + severity:** **HIGH.** The application claims policy-like behavior — motions unlock when enough advocates sign — but no app-side Forseti policy gate, server-side authorization decision, or policy-governed decrypt/sign action is present in the supplied code.
- **Tide neutralization:** Tide/Forseti can enforce policy-governed access when the app actually calls and depends on policy-enforced mechanisms. Tide does not neutralize an app that treats UI labels, tags, or local counters as authorization.
- **Mechanism:** Encryption calls use simple tags such as `['motion']` or `['evidence']`; signing and filing are local counters. The realm defines default roles for self-encrypt/self-decrypt and `appUser`, but no motion-specific quorum policy is shown.
- **Evidence:**
  - `app/motions/create/page.tsx:52-53` encrypts motion data with `doEncrypt([{ data: motionData, tags: ['motion'] }])`.
  - `app/evidence/upload/page.tsx:42-43` encrypts evidence with `doEncrypt([{ data, tags: ['evidence'] }])`.
  - `init/realm.json:15-21` defines `_tide_message.selfencrypt` and `_tide_message.selfdecrypt`.
  - `init/realm.json:28-31` grants `_tide_message.selfencrypt`, `_tide_message.selfdecrypt`, and `appUser` in the default role composite.
  - `app/motions/[id]/page.tsx:59-62` implements quorum state locally rather than through policy.
- **Residual:** Tide-encrypted content may still be confidential against a server/DB insider, but policy semantics such as “three advocates must sign” are not enforced by the provided app code.

---

### Finding 3 — Authenticated application pages are not server-protected; middleware only covers `/protected`

- **Traditional outcome + severity:** **HIGH.** The main app routes `/home`, `/motions`, `/motions/create`, `/motions/[id]`, `/evidence`, `/evidence/upload`, `/evidence/[id]`, and seed pages are not included in the middleware matcher. They are client components and do not show server-side authentication enforcement. This creates client-only access control and weakens route confidentiality/integrity.
- **Tide neutralization:** Tide authentication can identify users, but the app must apply server-side gates to protected routes. Tide does not automatically protect every Next.js page unless configured.
- **Mechanism:** The middleware matcher only includes `/protected` and `/protected/:path*`. Main app pages call hooks such as `useTideCloak`, but do not enforce server-side route authorization.
- **Evidence:**
  - `middleware.ts:9-12` protects only `"/protected": ["offline_access"]`.
  - `middleware.ts:37-39` sets matcher only to `["/protected", "/protected/:path*"]`.
  - `app/home/page.tsx:25-33` loads the dashboard as a client component and reads identity display data, but does not check `authenticated` or redirect unauthenticated users.
  - `app/motions/page.tsx:22-28` similarly loads motions from `localStorage` without server-side auth.
  - `app/evidence/page.tsx:22-28` loads evidence from `localStorage` without server-side auth.
- **Residual:** If no server-side sensitive data is returned, server blast radius is reduced, but route access, UI integrity, and any future server-backed data would remain exposed unless middleware/API gates are expanded.

---

### Finding 4 — Server-side JWT verification is delegated to SDK, but required embedded-JWKS verification details are not evidenced in app source

- **Traditional outcome + severity:** **MEDIUM.** The app calls TideCloak server SDK verification, which is better than client-only role checks for the covered routes. However, the required application-responsibility evidence for `createLocalJWKSet` — not `createRemoteJWKSet` — and explicit validation of `iss`, `azp`, `exp`, and `iat` is not present in the supplied application source.
- **Tide neutralization:** Tide can issue signed tokens and provide SDK verification utilities. The app remains responsible for ensuring resource-server verification is local, issuer/audience/client-bound, expiration/issued-at checked, and applied to all protected APIs/routes.
- **Mechanism:** `/api/protected` accepts a bearer token and passes it to `verifyTideCloakToken(tcConfig, token, [ALLOWED_ROLE])`. Middleware similarly delegates to `createTideCloakMiddleware`. The embedded JWK exists in `tidecloak.json`, but the app code does not show how the SDK verifies it internally.
- **Evidence:**
  - `app/api/protected/route.ts:2` imports `verifyTideCloakToken`.
  - `app/api/protected/route.ts:18-19` calls `verifyTideCloakToken(tcConfig, token, [ALLOWED_ROLE])`.
  - `middleware.ts:4` imports `createTideCloakMiddleware`.
  - `middleware.ts:7-12` configures middleware with `tcConfig` and the `offline_access` role.
  - `tidecloak.json:1` contains an embedded `jwk.keys` array and client metadata, including `realm`, `auth-server-url`, and `resource`.
  - No provided app file imports `createLocalJWKSet` or shows explicit `iss`/`azp`/`exp`/`iat` validation.
- **Residual:** The SDK may correctly implement these checks, but that cannot be verified from the supplied app files. For high-assurance review, the app should either include verifiable local JWKS validation code or vendor/audit-lock the SDK implementation.

---

### Finding 5 — Authorization role choice is weak: `offline_access` is treated as “any logged-in user”

- **Traditional outcome + severity:** **MEDIUM.** The protected API and middleware use `offline_access`, which the code comments state is granted to every authenticated user. This is authentication, not meaningful authorization.
- **Tide neutralization:** Tide can carry roles/claims, but the app must choose appropriate roles and enforce least privilege.
- **Mechanism:** Both middleware and API use the same broad role.
- **Evidence:**
  - `app/api/protected/route.ts:5` sets `ALLOWED_ROLE = 'offline_access'`.
  - `middleware.ts:10-12` comments that `offline_access` is granted to every authenticated user and maps `/protected` to `["offline_access"]`.
- **Residual:** This may be acceptable for a demo “any logged-in user” route, but production APIs should use application-specific roles such as `appUser`, case-specific roles, or policy-derived claims.

---

### Finding 6 — DPoP helper page exists, but resource-server DPoP proof enforcement is not evidenced

- **Traditional outcome + severity:** **MEDIUM.** The app serves a Tide DPoP helper and implements browser-side challenge signing. However, the protected API only accepts a bearer token and does not show DPoP proof validation of `DPoP` header, `htu`, `htm`, `jti`, nonce, or key binding.
- **Tide neutralization:** Tide DPoP can reduce token replay when the client and resource server enforce proof-of-possession. The app must verify DPoP proofs on APIs where replay resistance is required.
- **Mechanism:** The helper retrieves a DPoP key from IndexedDB, signs a challenge, and posts the public key/signature to the opener. The API only reads `Authorization: Bearer`.
- **Evidence:**
  - `app/tide_dpop/[...path]/route.ts:20-23` defines a CSP with script/style hashes for the DPoP helper.
  - `app/tide_dpop/[...path]/route.ts:25-35` serves `public/tide_dpop_auth.html` with CSP and `Allow-CSP-From`.
  - `public/tide_dpop_auth.html:115-116` derives issuer/audience and database name.
  - `public/tide_dpop_auth.html:127-143` reads the DPoP key from IndexedDB/storage access.
  - `public/tide_dpop_auth.html:166-176` receives a challenge from the opener origin and sends `pageLoaded`.
  - `public/tide_dpop_auth.html:183-192` signs the challenge and posts the public key/signature.
  - `app/api/protected/route.ts:8-16` checks only the `Authorization` bearer header.
  - `app/api/protected/route.ts:18-19` verifies the bearer token but does not show DPoP proof validation.
- **Residual:** DPoP may still protect Tide authentication flows, but replay resistance for this resource API is not evidenced in the app code.

---

### Finding 7 — E2EE is present, but metadata/plaintext is stored alongside ciphertext in client storage

- **Traditional outcome + severity:** **MEDIUM.** The app encrypts structured motion/evidence data, but also stores plaintext labels, types, descriptions, case names, exoneree names, signature counters, status, and timestamps in `localStorage`. This limits the confidentiality claims and exposes metadata to XSS, browser compromise, extensions, shared devices, or future sync/server persistence.
- **Tide neutralization:** Tide protects data actually encrypted with `doEncrypt` and only decryptable through `doDecrypt` under the relevant identity/policy. Tide does not protect plaintext fields the app stores outside the ciphertext.
- **Mechanism:** Evidence upload creates encrypted `ct`, then stores an object containing both plaintext fields and `ciphertext`. Motion creation stores plaintext operational fields and ciphertext.
- **Evidence:**
  - `app/evidence/upload/page.tsx:35-40` builds plaintext evidence data.
  - `app/evidence/upload/page.tsx:42-43` encrypts it with `doEncrypt`.
  - `app/evidence/upload/page.tsx:45-51` stores plaintext `label`, `type`, `description`, `createdAt`, and `ciphertext`.
  - `app/evidence/upload/page.tsx:54-56` writes that object to `localStorage`.
  - `app/motions/create/page.tsx:44-50` builds plaintext motion data.
  - `app/motions/create/page.tsx:52-53` encrypts it.
  - `app/motions/create/page.tsx:55-62` stores plaintext `caseName`, `exoneree`, `signersNeeded`, `signersCurrent`, `status`, `createdAt`, and `ciphertext`.
- **Residual:** Against the stated root-on-server/DB attacker, purely browser-local storage means there may be no server DB plaintext to steal. But against client compromise or if these records are later synchronized, metadata and mutable authorization state are exposed.

---

### Finding 8 — E2EE appears self/tag-based, not policy-governed for the advertised multi-party quorum

- **Traditional outcome + severity:** **MEDIUM.** The app uses `doEncrypt`/`doDecrypt`, but the provided realm defaults grant self-encrypt/self-decrypt roles. There is no evidence that evidence or motions are encrypted to multiple advocates, a quorum, or a Forseti policy.
- **Tide neutralization:** Tide’s E2EE can protect server-side and DB-side confidentiality, but the app must configure the correct policy or recipient model. Tags alone are not evidence of quorum-based access control.
- **Mechanism:** Encryption calls use tags `['motion']` and `['evidence']`. Decryption is attempted by the current browser identity. Realm defaults include self-encrypt/self-decrypt.
- **Evidence:**
  - `init/realm.json:15-21` defines self-encrypt and self-decrypt roles.
  - `init/realm.json:28-31` grants those roles in default roles.
  - `app/evidence/[id]/page.tsx:17` obtains `doDecrypt`.
  - `app/evidence/[id]/page.tsx:42-43` decrypts evidence with tag `['evidence']`.
  - `app/motions/[id]/page.tsx:39-41` decrypts motion ciphertext with tag `['motion']`.
  - `app/motions/create/page.tsx:52-53` encrypts motion data with tag `['motion']`.
- **Residual:** Confidentiality may work for the current user’s encrypted payloads, but the code does not evidence threshold decryption, shared authorization, or policy-governed release.

---

### Finding 9 — Global client-bundle integrity and CSP are absent; only the DPoP helper has a pinned CSP

- **Traditional outcome + severity:** **MEDIUM.** The main Next.js app has no global CSP, no SRI strategy for client bundles, and no security headers in `next.config.js`. A supply-chain, CDN, XSS, or server-side bundle modification attack can alter client behavior, including encryption/decryption UI and localStorage state.
- **Tide neutralization:** Tide can protect keys/protocol flows, but the app must protect the JavaScript that invokes Tide SDK methods. Client-side encryption is only as trustworthy as the delivered client bundle.
- **Mechanism:** `next.config.js` is empty. The DPoP route has a CSP, but the main application does not.
- **Evidence:**
  - `next.config.js:1-4` exports an empty Next config.
  - `app/tide_dpop/[...path]/route.ts:20-23` defines CSP hashes for the DPoP helper only.
  - `app/tide_dpop/[...path]/route.ts:30-32` sets CSP headers for the DPoP helper response.
  - `app/layout.tsx:20-27` injects inline global styles, which would require CSP handling for the main app.
- **Residual:** The DPoP helper is better protected than the rest of the app. Production deployment needs CSP nonces/hashes, Trusted Types where feasible, dependency pinning, and a bundle integrity strategy.

---

### Finding 10 — Default admin credentials and local HTTP configuration are present in initialization materials

- **Traditional outcome + severity:** **MEDIUM.** The init script defaults to `admin` / `password` and local HTTP URLs. If reused outside local development, a server or rogue insider could gain administrative access or intercept setup traffic.
- **Tide neutralization:** Tide does not neutralize poor operational secrets or insecure deployment defaults. The app/operator must use strong secrets, TLS, and secret management.
- **Mechanism:** Shell defaults set admin credentials and local non-TLS URLs unless overridden.
- **Evidence:**
  - `init/tcinit.sh:32-33` default `TIDECLOAK_LOCAL_URL` and `CLIENT_APP_URL` to `http://localhost`.
  - `init/tcinit.sh:38-39` default `KC_USER` to `admin` and `KC_PASSWORD` to `password`.
  - `init/tcinit.sh:75-82` posts those credentials to obtain an admin token.
  - `tidecloak.json:1` contains `auth-server-url: "http://localhost:8080/"` and `ssl-required: "external"`.
- **Residual:** This is likely intended for local setup, but production must fail closed if secure environment variables are missing.

---

### Finding 11 — Supply-chain versions are broad and no lockfile evidence was supplied

- **Traditional outcome + severity:** **MEDIUM.** Dependencies use broad semver ranges such as `next: "16.x"` and `@tidecloak/nextjs: "^0.13.32"`. No lockfile was provided. This weakens reproducibility and increases supply-chain drift risk.
- **Tide neutralization:** Tide does not neutralize malicious or compromised client/server packages. The app must pin, audit, and verify dependencies.
- **Mechanism:** Package ranges allow future versions without exact review.
- **Evidence:**
  - `package.json:11-16` lists `next: "16.x"`, `react: "19.x"`, `react-dom: "19.x"`, and `@tidecloak/nextjs: "^0.13.32"`.
  - No `package-lock.json`, `pnpm-lock.yaml`, or `yarn.lock` was provided in the application files.
- **Residual:** Even if current packages are safe, reproducibility is not evidenced. Pin exact versions and verify dependency integrity in CI.

---

### Finding 12 — Public seed/demo routes can create or mutate local demo data without server authorization

- **Traditional outcome + severity:** **LOW to MEDIUM.** `/motions/seed` and `/evidence/seed` are client pages that seed demo records. They are not in middleware. While they primarily affect local browser storage, they could confuse users or be abused in a shared browser/demo environment.
- **Tide neutralization:** Tide does not protect unauthenticated demo functionality unless the app gates it.
- **Mechanism:** Seed pages call `doEncrypt` and write to `localStorage` during page load.
- **Evidence:**
  - `app/motions/seed/page.tsx:25` obtains `doEncrypt` and `doDecrypt`.
  - `app/motions/seed/page.tsx:35-47` encrypts and writes the seed motion to `localStorage`.
  - `app/evidence/seed/page.tsx:24` obtains `doEncrypt` and `doDecrypt`.
  - `app/evidence/seed/page.tsx:34-45` encrypts and writes seed evidence to `localStorage`.
  - `middleware.ts:37-39` does not include these routes.
- **Residual:** Impact is limited if data remains local-only, but demo/admin/setup routes should be disabled or gated in production.

---

### Finding 13 — No unauthenticated server-side setup/admin Next.js routes found, but Tide admin setup script is powerful

- **Traditional outcome + severity:** **LOW / N-A for runtime route exposure.** No `app/api/setup`, `app/admin`, or unauthenticated server admin route was present in the provided Next.js files. The setup script does perform privileged realm initialization and must be treated as an operator-only tool.
- **Tide neutralization:** Tide admin APIs still require admin bearer tokens, but a rogue admin or leaked setup credentials can change realm/policy state.
- **Mechanism:** `tcinit.sh` obtains an admin token, creates a realm, toggles IGA, approves/commits changesets, creates an admin user, and assigns roles.
- **Evidence:**
  - `init/tcinit.sh:75-82` obtains an admin token using admin credentials.
  - `init/tcinit.sh:115-127` creates the realm using the bearer token.
  - `init/tcinit.sh:136-145` initializes the Tide realm and toggles IGA.
  - `init/tcinit.sh:154-174` signs and commits change sets.
  - `init/tcinit.sh:184-209` creates an admin user and assigns the Tide admin role.
- **Residual:** Runtime exposure was not found, but production operations must restrict this script, remove default credentials, and protect admin tokens.

---

## **App-responsibility checklist**

| Area | Status | Evidence | Assessment |
|---|---:|---|---|
| **T-09 server-side JWT verification with embedded JWKS; `createLocalJWKSet`, not remote; `iss`/`azp`/`exp`/`iat`** | **FAIL** | `app/api/protected/route.ts:18-19`; `middleware.ts:7-12`; `tidecloak.json:1` | The app does use server-side Tide SDK verification and an embedded JWK exists in config. However, supplied app code does not show `createLocalJWKSet`, does not prove no remote JWKS use inside the SDK, and does not show explicit `iss`/`azp`/`exp`/`iat` checks. |
| **Client-only role checks avoided for protected server resources** | **PARTIAL / FAIL for main app routes** | `middleware.ts:37-39`; `app/home/page.tsx:25-33`; `app/motions/page.tsx:22-28`; `app/evidence/page.tsx:22-28` | `/api/protected` and `/protected` use server SDK verification, but core app pages are not middleware-protected. |
| **T-05 DPoP** | **FAIL** | `app/tide_dpop/[...path]/route.ts:20-35`; `public/tide_dpop_auth.html:127-143`; `public/tide_dpop_auth.html:183-192`; `app/api/protected/route.ts:8-19` | DPoP helper exists and signs challenges, but protected API/resource-server DPoP proof enforcement is not evidenced. |
| **T-10 Forseti / policy gating** | **FAIL** | `app/motions/[id]/page.tsx:59-62`; `app/motions/create/page.tsx:52-53`; `init/realm.json:15-31` | No app-side Forseti decision, policy-bound quorum, or server-enforced policy gate is shown. |
| **T-01/T-02 secrets at rest** | **FAIL for deployment defaults; N-A/low data exposure for server DB** | `init/tcinit.sh:32-39`; `init/tcinit.sh:75-82`; `tidecloak.json:1` | No app DB secrets are shown, and app data is localStorage-based. However, setup defaults include `admin/password` and HTTP local URLs. |
| **E2EE: `doEncrypt`/`doDecrypt` usage** | **PASS for basic usage; FAIL for advertised quorum/policy model** | `app/evidence/upload/page.tsx:42-43`; `app/evidence/[id]/page.tsx:42-43`; `app/motions/create/page.tsx:52-53`; `app/motions/[id]/page.tsx:39-41` | The app uses Tide encryption/decryption. But plaintext metadata is stored alongside ciphertext and no policy-governed quorum encryption is evidenced. |
| **E2EE: self vs policy-governed** | **FAIL** | `init/realm.json:15-31`; `app/evidence/upload/page.tsx:42-43`; `app/motions/create/page.tsx:52-53` | Realm defaults show self-encrypt/self-decrypt. Tags are used, but policy-governed multi-party/quorum access is not evidenced. |
| **T-14 client-bundle SRI/CSP** | **FAIL** | `next.config.js:1-4`; `app/tide_dpop/[...path]/route.ts:20-35`; `app/layout.tsx:20-27` | DPoP helper has CSP hashes. Main app has no evidenced CSP/SRI strategy. |
| **Unauthenticated setup/admin routes** | **N-A for Next.js runtime; caution for seed/demo routes** | `middleware.ts:37-39`; `app/motions/seed/page.tsx:35-47`; `app/evidence/seed/page.tsx:34-45`; `init/tcinit.sh:75-209` | No unauthenticated server admin route was found. Public seed pages exist and setup script is powerful but token-authenticated against TideCloak admin APIs. |

## **Breach blast-radius**

### Exposed to a privileged server/DB insider

- **Application source and config:** The insider can read app files, bundled client code, `tidecloak.json`, package metadata, and initialization scripts.
  - `tidecloak.json:1` includes realm/client metadata and embedded public JWK.
  - `init/tcinit.sh:38-39` contains default admin credentials unless overridden.
- **Main app JavaScript:** Without global CSP/SRI, a compromised server can alter client-delivered JS to change UI behavior, tamper with localStorage logic, or attempt client-side exfiltration.
- **Route availability and UI flows:** Because main routes are not server-protected, an insider or external user can fetch/serve those routes, though sensitive user data may not exist server-side.
- **Plaintext metadata if synchronized or exfiltrated from client:** The app stores plaintext labels, descriptions, case names, statuses, and counters alongside ciphertext in localStorage.
- **Authorization state:** Motion signature counts and filing status are mutable client-side and not protected by Tide.

### Protected or reduced by Tide when correctly used

- **Tide-encrypted payload contents:** Data passed into `doEncrypt` and later decrypted via `doDecrypt` should be protected from a server/DB insider, assuming the Tide SDK, policy, client runtime, and key custody are intact.
  - Evidence encryption: `app/evidence/upload/page.tsx:42-43`.
  - Evidence decryption: `app/evidence/[id]/page.tsx:42-43`.
  - Motion encryption: `app/motions/create/page.tsx:52-53`.
  - Motion decryption: `app/motions/[id]/page.tsx:39-41`.
- **Token signature trust for covered server routes:** `/api/protected` and `/protected` delegate verification to Tide’s server SDK.
  - `app/api/protected/route.ts:18-19`.
  - `middleware.ts:7-12`.
- **DPoP browser helper flow:** The helper signs a challenge using IndexedDB-held DPoP material and pins its own inline script/style with CSP hashes.
  - `public/tide_dpop_auth.html:127-143`.
  - `public/tide_dpop_auth.html:183-192`.
  - `app/tide_dpop/[...path]/route.ts:20-35`.

### Not protected by Tide unless the app changes

- Client-side localStorage counters and statuses.
- Plaintext metadata stored outside ciphertext.
- Main app bundle integrity.
- Route authorization for `/home`, `/motions`, and `/evidence`.
- Production secret hygiene.
- Forseti/policy quorum semantics.
- Resource-server DPoP replay protection unless implemented or proven in the SDK/middleware path.

## **Residual risk**

Residual risk remains even after Tide integration. Tide reduces the impact of server/DB compromise for data actually protected by Tide cryptography, but it does not make the whole app immune to compromise. The main residual risks are:

1. **Client runtime trust:** A compromised server, malicious dependency, XSS, browser extension, or modified bundle can alter the JavaScript that invokes Tide encryption/decryption.
2. **Client-side authority:** Current motion quorum and filing state are localStorage values, not authoritative cryptographic or server-side facts.
3. **Policy ambiguity:** The code does not evidence Forseti/policy-governed release or quorum enforcement.
4. **JWT verification opacity:** The app delegates verification to the SDK, but the supplied source does not prove local JWKS verification or explicit issuer/client/time checks.
5. **Replay protection ambiguity:** DPoP helper code exists, but API/resource-server DPoP proof validation is not shown.
6. **Operational exposure:** Default admin credentials and HTTP local config must not reach production.
7. **Inherited Tide/platform residuals:** T-12, T-15, T-18, T-19, and T-20 remain inherited platform residuals. The app should document them as residual dependencies on TideCloak/Tide infrastructure, ORKs, SDK correctness, browser security properties, and operational governance rather than claiming they are eliminated.
