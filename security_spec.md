# Security Specification & Dirty Dozen Payloads

## 1. Data Invariants
1. Every `/wishes/{wishId}` document must have an `id` matching `{wishId}` (`^[a-zA-Z0-9_-]{8,64}$`).
2. `recipientName` is required (1..80 chars), `dateOfBirth` must match `^\d{4}-\d{2}-\d{2}$` (10 chars), `musicType` must be `'preset' | 'upload' | 'none'`, and `theme` must be `'champagne' | 'midnight' | 'botanical'`.
3. `createdAt` must equal `request.time` on creation and remain immutable on update.
4. `list`, `update`, and `delete` on `/wishes` are strictly restricted to the verified admin account `rc9403670@gmail.com` (`request.auth.token.email_verified == true && request.auth.token.email == 'rc9403670@gmail.com'`).
5. Public visitors may only `get` a specific wish by its shareable ID (`allow get`) or `create` a strictly schema-validated wish (`allow create`), preventing collection scraping or arbitrary mutations.
6. Audio chunks in `/wishes/{wishId}/audioChunks/{chunkId}` must pass `isValidAudioChunk`, `createdAt == request.time`, and atomic parent existence via `existsAfter(/databases/$(database)/documents/wishes/$(wishId))`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection**: Create wish with extra ghost key `isAdmin: true`.
2. **ID Mismatch**: Create `/wishes/abc1234567` where `data.id` is `"other_id_99"`.
3. **Oversized ID Poisoning**: Create wish with 200-char `wishId`.
4. **Spoofed Timestamp**: Create wish with client-chosen `createdAt` not equal to `request.time`.
5. **Empty Recipient Name**: Create wish with `recipientName: ""`.
6. **Invalid DOB Format**: Create wish with `dateOfBirth: "14/05/2002"` instead of `YYYY-MM-DD`.
7. **Invalid Music Enum**: Create wish with `musicType: "youtube"`.
8. **Oversized Photo Exhaustion**: Create wish with 600KB `photoDataUrl` exceeding 450000 chars.
9. **Unverified Admin Email Spoof**: Attempt `list` on `/wishes` with `email: "rc9403670@gmail.com"` and `email_verified: false`.
10. **Non-Admin List Scraping**: Attempt `list` on `/wishes` as `otheruser@gmail.com` (verified).
11. **Non-Admin Delete**: Attempt `delete` on `/wishes/{wishId}` as non-admin user.
12. **Orphaned Audio Chunk**: Create `/wishes/nonexistent123/audioChunks/chunk_0` without an accompanying wish document.
