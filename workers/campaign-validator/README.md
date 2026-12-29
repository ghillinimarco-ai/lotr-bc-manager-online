# Campaign validator — isolated test only

The Worker accepts a single operation at `POST /v1/equipment` using the
player's Firebase ID token as a Bearer credential. The body contains
`campaignId`, `revision`, and `operation` (kind/index/slot/position/
expected/item/currency). It never accepts a UID, price, full roster or rating.
The engine is generated from the existing repository's original rules.
An accepted edit updates the canonical roster, rating/revision and immutable
audit timestamp in one Firebase REST PATCH. On 409 or 503, reload the roster;
never automatically replay an additive operation.

## Build and validate (no cloud access)

From repository root:

```sh
node scripts/build-campaign-validator.cjs
node --test scripts/test-campaign-validator.cjs scripts/test-campaign-equipment.cjs
```

The existing PWA workflow runs the remote rules emulator tests, including
`scripts/test-campaign-gear-rules.mjs`. Build output `dist/engine.mjs` is
generated, not tracked, and contains only rule/rating data and code.

## Test deployment gate

Do not deploy automatically. Cloudflare account must be confirmed Workers Free
without billing upgrades. Configure a separate Firebase Authentication user in
the isolated project only; never use a player's account or Admin SDK key.
The isolated database owner will configure `testAccess/g` with that UID only
after CI/emulator verification. It must not be one of testAccess/a,b. The
rule grant is dormant without this value. Revoking it disables new writes.

Configure the four Worker values server-side (do not commit or paste secrets
in client code or chat):

- FIREBASE_API_KEY — isolated Firebase project only.
- GEAR_SERVICE_UID — dedicated Auth UID.
- GEAR_SERVICE_EMAIL — dedicated Auth email.
- GEAR_SERVICE_PASSWORD — Cloudflare secret, never a repository variable.

The endpoint is pinned to the test Firebase project and candidate PWA origin;
it cannot target production through configuration. No worker deployment workflow
has been enabled. Confirm service URL, secrets, plan and rule revision before
first live test; verify real usage/CPU and permissions, then integrate the app.

Run Wrangler from this directory using the approved account. The configuration
builds the static engine from the repository. The account and Worker must
remain on Free. Stop on any request to upgrade or add billing. Do not deploy
to production until expressly authorized.
