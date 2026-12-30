# DayMit Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Ownership & Identity Integrity**: A document inside `registered_users/{userId}`, `public_profiles/{userId}`, or `user_daily_tasks/{userId}/days/{dateKey}` can only be created or modified by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **PII Isolation (Split Collection)**: `email` is stored **exclusively** in `registered_users/{userId}` and NEVER inside `public_profiles/{userId}` or `user_daily_tasks`. Only the account owner or the verified platform admin (`guptapriyanshu0101@gmail.com` with `email_verified == true`) can read or list `registered_users`.
3. **Master Gate / Relational Sync**: A `user_daily_tasks/{userId}/days/{dateKey}` record cannot be created, updated, read, or deleted unless the parent `registered_users/{userId}` account document exists.
4. **Atomic Registration**: Creating a `public_profiles/{userId}` document requires `existsAfter(/databases/$(database)/documents/registered_users/$(userId))`, ensuring both records are created together in a single batch.
5. **Immutable Timestamps & Identity**: `uid`, `email`, `registeredAt`, `joinedAt`, `ownerUid`, and `dateKey` cannot be changed after creation. Every timestamp (`registeredAt`, `joinedAt`, `updatedAt`) must strictly equal `request.time`.
6. **Strict Schema & Bounds**: Every string field enforces `.size()` limits, `dailyTaskGoal` is bounded `1..50`, `tasks` is bounded `0..100`, and no shadow/unknown keys are allowed on create or update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Identity Spoofing on Registration**: User `alice` creates `/registered_users/bob` with `uid: "bob"`.
2. **Unverified Email Spoof (Admin)**: Attacker with `email: "guptapriyanshu0101@gmail.com"` and `email_verified: false` lists `/registered_users`.
3. **PII Scraping by Non-Owner**: Regular user `alice` calls `get` or `list` on `/registered_users` for `bob`.
4. **Shadow Field Injection on Create**: User `alice` adds `isAdmin: true` when creating `/registered_users/alice`.
5. **Shadow Update / Ghost Field**: User `alice` updates `/registered_users/alice` with `isVerified: true`.
6. **Email Immutability Bypass**: User `alice` updates `email` inside `/registered_users/alice`.
7. **Forged Timestamp**: User `alice` submits a client `Date` instead of `request.time` for `registeredAt` or `updatedAt`.
8. **Value Poisoning on Whitelisted Key**: User `alice` updates `fullName` to a 5,000-character string or a boolean.
9. **Orphaned Public Profile**: User `alice` creates `/public_profiles/alice` without batch-creating `/registered_users/alice`.
10. **Orphaned Task Day (Missing Parent Account)**: User `alice` writes `/user_daily_tasks/alice/days/2027-01-01` before registering in `/registered_users/alice`.
11. **ID Poisoning on Date Key**: User `alice` writes `/user_daily_tasks/alice/days/not-a-valid-date-id-123456`.
12. **Unbounded Array / Invalid Task Shape**: User `alice` writes 150 items into `tasks` or sends a task missing `completed`.
