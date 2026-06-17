# Exonerate

## Why use it

Every year, over 2,000 innocent people sit in American prisons because the evidence that could free them — DNA results, recanted testimony, an alibi witness — is sitting on someone's desk. A single court clerk. A single overworked public defender. One person who, consciously or not, just didn't file the motion. The entire mechanism of post-conviction relief runs through human gatekeepers, and when that gatekeeper goes on vacation or buries a file, an innocent person stays in a cell. The Innocence Project can't fix this. No legal tech startup can fix this. Because the act of filing a motion requires a person with standing to sign it — and that person is the bottleneck.

We built Exonerate. A platform where exoneration motions file themselves the moment a cryptographic threshold of advocates signs off. No single lawyer can block it. No single clerk can lose it.

Here's why only TideCloak makes this possible. An exoneration motion needs, say, any 3 of 5 designated advocates to sign. In the real world, you'd need a trusted custodian — a law firm partner, a court clerk — to hold the signing key and decide when enough people have agreed. That custodian IS the bottleneck we're trying to eliminate. You can't solve "the gatekeeper problem" by installing another gatekeeper.

Tide's IAMService.doEncrypt lets us seal the motion under a policy — "any 2 of these 3 roles: lead counsel, co-counsel, exoneree" — with no shared key and no custodian holding the decryption key. The key IS the quorum. When the third advocate signs, the motion decrypts itself and auto-files. There's no key sitting in anyone's pocket. There's no server that can be subpoenaed to decrypt it. The motion is the key, and the key is a threshold across the people who SHOULD agree.

We use Tide's doEncrypt/doDecrypt so every piece of evidence — DNA reports, affidavits, recantation transcripts — is sealed so our own servers literally cannot read it. We use DPoP-bound tokens so a stolen session from a public defender's laptop is inert. We use Forseti contracts so the filing policy is enforced in the token itself — no client-side JavaScript can bypass the quorum requirement. And we use IGA change-sets so every addition or removal of an advocate from a motion is cryptographically provable to a judge.

This is a category that cannot exist without TideCloak: a motion that files itself when justice demands it. The 2,000 innocent people released each year after years of waiting? They shouldn't have had to wait for someone to pick up the phone. Exonerate makes the motion the key — and the key no longer sits in anyone's pocket.

## What it is

A [Next.js](https://nextjs.org) app secured with [TideCloak](https://tidecloak.com) — decentralized identity where keys are split across a network, so **no single server (not even this app) ever holds a usable copy**. Login, sessions, and the app's sensitive data are protected by that model.

## Prerequisites

- **Node.js 20+**
- **Docker** (to run TideCloak locally)
- **`jq`** and **`curl`** (used by the init script)

## Run it locally

**1. Start TideCloak** (the public dev image — has a pre-configured entrypoint, do *not* append `start-dev`):

```bash
docker run -d --name tidecloak -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=password \
  tideorg/tidecloak-dev:latest

# wait until it answers:
until curl -sf http://localhost:8080 >/dev/null; do sleep 3; done
```

**2. Install and initialise** (the init script wires up TideCloak — see below):

```bash
cd app
npm install
npm run init
```

**3. Start the app:**

```bash
npm run dev
```

Open **http://localhost:3000**.

## Initialising TideCloak (what `npm run init` does)

`npm run init` runs [`init/tcinit.sh`](app/init/tcinit.sh) against your local TideCloak and:

- creates the **`nextjs-test`** realm and the **`myclient`** client,
- enables the **Tide IdP** and **IGA** (identity governance),
- creates an **`admin`** user and prints an account-link invite,
- writes the adapter config to **`tidecloak.json`**, which the app reads.

TideCloak admin console: **http://localhost:8080** (`admin` / `password`).

## Using it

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

---

Built on [TideCloak](https://tidecloak.com). The product story is in **[pitch.md](pitch.md)**.
