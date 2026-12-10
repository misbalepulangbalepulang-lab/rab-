# Security Specification — RAB Revitalisasi Madrasah

## 1. Data Invariants
1. Every top-level project belongs to an authenticated verified user (`ownerId == request.auth.uid`) or a bootstrapped admin (`misbalepulangbalepulang@gmail.com`).
2. Every project sub-collection document (`buildings`, `rooms`, `existing_conditions`, `damage_assessments`, `photos`, `work_categories`, `work_items`, `work_coefficients`, `materials`, `material_prices`, `labor_types`, `suppliers`, `rab_items`, `weekly_plans`, `material_requirements`, `purchases`, `purchase_items`, `invoices`, `invoice_items`, `material_usage`, `progress`, `expenses`, `receipts`, `spj_documents`, `project_reports`, `audit_logs`, `members`) MUST belong to an existing parent project owned by or shared with the authenticated user.
3. Users cannot self-assign `ADMIN` role on `/users/{userId}` unless their verified email matches the bootstrap admin email.
4. All document IDs are strictly validated against `^[a-zA-Z0-9_\-]+$` and bounded to `<= 128` characters.
5. `ownerId` and `projectId` are immutable once created.

## 2. Dirty Dozen Attack Payloads (All Must Yield PERMISSION_DENIED)
1. Unauthenticated read on `/projects/p1`
2. Unverified email user writing `/projects/p1`
3. User A creating `/projects/p1` with `ownerId: "userB"` (Identity Spoofing)
4. User A updating `/projects/p1` to reassign `ownerId: "userB"`
5. User A listing `/projects` without `ownerId == request.auth.uid`
6. Non-admin user creating `/users/userA` with `role: "ADMIN"` (Privilege Escalation)
7. User A reading User B's PII at `/users/userB`
8. User A writing a 1.5KB junk document ID `/projects/<1500 chars>` (ID Poisoning)
9. User A writing `/projects/p1/rab_items/r1` with `projectId: "p2"` (Cross-project orphan)
10. User A writing negative `volume: -10` on `/projects/p1/rab_items/r1`
11. User A injecting shadow field `isVerified: true` into `/projects/p1`
12. User A deleting `/projects/p1/audit_logs/l1` (Audit log tampering)
