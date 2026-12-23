# Security notes — KANO KEKE

- Treat all client state (cash, XP, unlocks) as untrusted.
- Never embed Supabase/service keys in the Vite bundle.
- Prefer textContent for HUD strings from game data.
- Run `npm audit` before each production promote.
- If adding IAP, verify receipts server-side — never unlock from client alone.
