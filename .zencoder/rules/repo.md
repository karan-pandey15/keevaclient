# Keeva Frontend Repository Overview

## Tech Stack
- **Framework**: Next.js
- **Language**: JavaScript (React components)
- **Styling**: Tailwind CSS utilities observed

## Folder Conventions
- **src/app**: Route-based components following Next.js App Router conventions.
- **lib**: Holds shared utilities such as API clients or helper functions (verify contents before editing).

## Auth Flow Notes
- Sign-in page currently mocks OTP-based authentication.
- Replace mock API calls with real endpoints located under `lib` when available.

## Best Practices
1. Keep components client-compatible by preserving `"use client"` directive when hooks are used.
2. Use existing UI patterns and Tailwind classes to maintain consistency.
3. Prefer extracting reusable logic into `lib` helpers when multiple pages need the same API interactions.

## TODO / Known Gaps
- Integrate real OTP APIs (`/auth/send-otp`, `/auth/verify-otp`) in sign-in flow.
- Fetch profile data from `/user/profile` after successful authentication and navigate to profile page.