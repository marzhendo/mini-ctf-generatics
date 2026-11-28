# 0001: Immutable JSONB MatchArchive Snapshots on Tournament Reset

**Status:** accepted

Instead of adding a `session_id` column and soft-delete flags to the live `users` and `submissions` tables, completed matches are frozen into immutable JSONB `standings` snapshots inside a dedicated `match_archives` table whenever `Host` resets an active `MatchSession` (unless explicitly skipped for test runs).

## Considered Options

- **Option A — Multi-session normalization (`match_sessions` FK + soft deletes on `users`/`submissions`):** Would require filtering every live query, Supabase Realtime subscription, and `UNIQUE(user_id, challenge_level)` constraint by active session, and would complicate manual entry of legacy events whose row-level submissions no longer exist.
- **Option B — Dedicated `match_archives` snapshot table + auto-archive on reset (Chosen):** Keeps the live arena tables small, fast, and clean for single-room auditorium runs, lets admins manually add historical winners (such as last week's event), and guarantees zero-friction re-registration with the same nickname in future events.

## Consequences

- Active `users`, `submissions`, `user_skills`, and `battle_events` rows can still be safely truncated on reset without losing historical rankings, scores, or `ChibiAvatar` records.
- Past archives are read-only snapshots optimized for `/history`, HCCB (PSDM) reporting, and CSV export, though row-level individual challenge answers from archived sessions are summarized as `correct_count` and `wrong_count` rather than retained per question.
