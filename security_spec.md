# Book Balance Firestore Security Specification

## 1. Data Invariants
1. Every document in `users/{uid}` and all subcollections (`preferences`, `recommendations`, `favorites`, `readingProfiles`) belongs strictly to `request.auth.uid == uid` with `request.auth.token.email_verified == true`.
2. Subcollection documents cannot be orphaned: `exists(/databases/$(database)/documents/users/$(uid))` must hold for single-document reads/writes under `users/{uid}/*`.
3. All document IDs (`uid`, `recommendationId`, `favoriteId`, `profileId`) must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
4. All arrays (`selectedGenres`, `selectedKeywords`, `preferredGenres`, `preferredKeywords`, `recommendedBooks`, `genres`) are strictly bounded (`<= 10` or `<= 5`) and type-checked.
5. `createdAt` fields are set via server timestamp (`request.time`) and remain immutable after creation; `updatedAt` fields must equal `request.time`.
6. No blanket reads or collection listing on `/users` (PII isolation).

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read of `users/{uid}` -> `PERMISSION_DENIED`.
2. Cross-user read/write (`auth.uid != uid`) on `users/{uid}/favorites/{id}` -> `PERMISSION_DENIED`.
3. Unverified email (`email_verified == false`) attempting write to `users/{uid}` -> `PERMISSION_DENIED`.
4. Blanket `list` query on `/users` -> `PERMISSION_DENIED`.
5. Shadow field injection (`{ ..., isAdmin: true }`) on `users/{uid}` create/update -> `PERMISSION_DENIED` (`hasOnly` check).
6. Oversized ID poisoning (`favoriteId` length > 128 or invalid characters) -> `PERMISSION_DENIED`.
7. Client-forged `createdAt` timestamp (`createdAt != request.time`) -> `PERMISSION_DENIED`.
8. Mutating immutable `createdAt` on `users/{uid}` update -> `PERMISSION_DENIED`.
9. Unbounded array injection (`selectedGenres` length = 25 > 10) -> `PERMISSION_DENIED`.
10. Wrong element type in array (`selectedGenres: [123]`) -> `PERMISSION_DENIED`.
11. Out-of-range satisfaction rating (`satisfactionRating: 99`) -> `PERMISSION_DENIED`.
12. Oversized string DoS (`recommendationSummary` length > 2000) -> `PERMISSION_DENIED`.
