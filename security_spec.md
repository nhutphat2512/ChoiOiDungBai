# Firestore Security Specification — CHÒI OI ĐÚNG BÀI

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Public Non-PII Read Isolation**: Visitors can read only documents in `site_content` and `social_posts` where `isPublic == true`. No PII collections exist; `admins` is strictly isolated (`allow list, create, update, delete: if false`, `allow get` limited to own `uid`).
3. **Verified Admin Only Writes**: Only verified administrators (`request.auth.token.email_verified == true` AND (`request.auth.token.email == 'nhutphat2512@gmail.com'` OR `exists(/databases/.../admins/$(request.auth.uid))`)) can create, update, or delete CMS sections or social posts.
4. **Strict Schema & Identity Integrity**: Every write passes `isValidSiteContent` or `isValidSocialPost` verifying exact allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), `updatedBy == request.auth.uid`, valid regex IDs (`^[a-zA-Z0-9_\-]+$`), bounded string/list lengths, and server-side timestamps (`request.time`).
5. **Immutable Origin Fields**: `sectionId` / `id` and `createdAt` cannot be modified after creation.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create on `site_content/hero`**: `request.auth == null` -> Denied by `isAdmin()`.
2. **Unverified Admin Email Spoof**: `request.auth.token.email == 'nhutphat2512@gmail.com'`, `email_verified: false` -> Denied by `isVerifiedUser()`.
3. **Non-Admin Signed-In User Write on `social_posts/p1`**: Authenticated random user -> Denied by `isAdmin()`.
4. **Shadow Field Injection on Create (`site_content/hero`)**: Valid fields + extra `isSuperAdmin: true` -> Denied by `keys().hasOnly(...)`.
5. **Shadow Update (`affectedKeys` bypass attempt)**: Update `social_posts/p1` changing `createdAt` or adding `ghost: 1` -> Denied by `affectedKeys().hasOnly(...)` and `incoming().createdAt == existing().createdAt`.
6. **Client Timestamp Forgery**: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> Denied by `incoming().createdAt == request.time`.
7. **Identity Spoofing (`updatedBy`)**: Admin sends `updatedBy: "other-uid"` -> Denied by `data.updatedBy == request.auth.uid`.
8. **ID Poisoning / Path Traversal**: Document ID `../../etc/passwd` or 500-char ID -> Denied by `isValidId()`.
9. **Resource Exhaustion / Oversized String**: `content_text` > 5000 chars or `items.size() > 100` -> Denied by `.size()` bounds.
10. **Array Element Poisoning**: `items: ["not-a-map"]` on `site_content/gallery` -> Denied by `data.items.size() == 0 || data.items[0] is map`.
11. **Admin Self-Escalation**: Authenticated non-admin attempts `create` on `/admins/{uid}` -> Denied (`allow write: if false`).
12. **Unscoped List Query on Private/Unflagged Docs**: Attempting to list `admins` or non-public documents -> Denied by `allow list: if false` / `resource.data.isPublic == true`.
