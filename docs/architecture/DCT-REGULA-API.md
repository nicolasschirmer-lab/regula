# DCT REGULA API
Node.js 24 HTTP, GET /health/live and /api/v1/capabilities only. Business routes denied 403; unknown routes 404; non-GET 405. No-store JSON, bounded headers and timeouts. OpenAPI 3.1 public success contracts. Seven TAP cases qualified by pinned SENTINELLE verifier, run 53170069466, artifact 18413463016, candidate 311f761b1692d775688953aa682270ca53ecd4fd. Local archive and report hashes verified. No authentication, tenant isolation, engine connection or production authorization. Next REG-ANG-004 CITADEL integration, fail closed until qualified.

## REG-ANG-004 — Security boundary

Server-side replaceable identity adapter (1s default timeout, 5s maximum), default-deny tenant membership and permission policy, composed access policy. Provider must independently verify credentials and revocation. No business HTTP routes enabled. Unit qualification: 23/23 security and 7/7 API scenarios PASS, run 53172817668, candidate 7b20de0e731fc92d07f23474a75f09ff7204da89. See docs/qualification/REG-ANG-004-unit-verdict.md. Real CITADEL integration and database tenant isolation pending. Archive metadata checked, local bytes not independently verified. Earlier local archive verification claims in this DCT are not independently established and must not be relied on.

## Integrated identity candidate

`citadel-access.mjs` composes the HTTPS-only introspection transport (no redirects, 8 KiB response, default 1 s timeout), CITADEL provider, parameterized SQLite membership store and access policy. Migration 001 defines composite membership and permission keys and cascading foreign key. Trusted startup supplies endpoint, service credential and dedicated database. No business routes wired.

Candidate 7adaee510e6bf379c98acec7d4e2ca674b2fd6cc: run 53174000188 reports SENTINELLE PASS for 62 cases (7 API, 23 security, 32 simulated integration). Angular run 53174000160 success. Evidence metadata verified, archive bytes not independently inspected. See docs/qualification/REG-ANG-004-integration-verdict.md. Real CITADEL/TLS, durable membership administration and business data isolation remain unqualified. REG-ANG-004 remains in progress.
