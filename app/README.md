# Exonerate

## What it is

Exonerate is a platform where exoneration motions file themselves when a cryptographic threshold of advocates signs off. Built on TideCloak, it eliminates the single human gatekeeper from the post-conviction relief process. Motions and evidence are sealed client-side — the server literally cannot read them. The decryption key is the quorum itself.

## How to run

```bash
cd app
npm install
npm run dev
```

Open `http://localhost:3000`. Click "Continue with Tide" to authenticate. You'll be redirected to the dashboard.

## Pages & features

| Route | Feature | Tide primitives used |
|---|---|---|
| `/` | Login page with brand identity and quorum illustration | `useTideCloak().login()` |
| `/home` | Dashboard: active motions, sealed evidence summaries, quick actions | `getValueFromIdToken` |
| `/motions` | List all exoneration motions with signature progress | — |
| `/motions/create` | Create a new motion — form data is encrypted with `doEncrypt` before storage | `doEncrypt(data, ['motion'])` |
| `/motions/[id]` | Motion detail: decrypt motion data, view progress, sign to advance quorum | `doDecrypt(blob)` |
| `/evidence` | List all sealed evidence items | — |
| `/evidence/upload` | Upload evidence — encrypted client-side with `doEncrypt` | `doEncrypt(data, ['evidence'])` |
| `/evidence/[id]` | Evidence detail: decrypt and view plaintext on demand | `doDecrypt(blob)` |

## What's mocked vs real

- **Real**: TideCloak authentication (login/logout via Tide IDP), DPoP-bound sessions, `doEncrypt`/`doDecrypt` for client-side encryption/decryption of motion and evidence data.
- **Mocked (localStorage)**: Motion and evidence persistence. In production, ciphertext blobs would be stored on a server. The server can never read them — only the quorum of advocates with the correct Tide identities can decrypt.
- **Declared intent**: `IAMService.doEncrypt` with policy bytes for M-of-N quorum enforcement. Currently simulated via localStorage signature counting. The Forseti contract enforcement path is declared but mocked.
- **DPoP**: Enabled by default via the TideCloak SDK. Sessions are bound to device keys — stolen tokens are inert elsewhere.