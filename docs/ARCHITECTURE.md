# Architecture

Tauri 2 provides a Windows window and installer. React and Vite support a fast, independent preview. TypeScript and Zod define the validated boundary for profiles, exercises and attempts. Vitest covers rules and scheduling, while Playwright checks the browser flow.

- Grammar templates generate a validated bank with stable exercise IDs, atomic skill, linked expressions, level, format, provenance and difficulty.
- Evaluation compares explicit accepted forms after configurable normalization. Transforms constrain wording. Different valid forms can be added to the answer list.
- Adaptive selection consumes history, profile and session IDs. Skill and expression estimates are derived from append-only attempts.
- Desktop storage uses the Tauri SQL plugin and a versioned migration. Profile writes are upserts. Attempt IDs make retries idempotent. JSON payloads are schema-checked on load. Browser preview uses localStorage and has separate data.
- UI owns session state, keyboard interaction and display. Persist each attempt before displaying feedback.

Follow-on boundaries include a vocabulary catalog with stable IDs, personal-context imports, local backup and restore, a provider interface, consent per private transfer, validated batched generation, caching and usage logs. Store provider credentials in Windows Credential Manager or an equivalent secure store.

Risks include false negatives for free production, history growth with derived statistics, insufficient example diversity and Rust/MSVC availability. Use constrained answers, increase validated coverage before adding open scoring, and retain a browser entry point for fast iteration. Avoid deploying a separate service for the first release.

[Tauri SQL configuration](https://v2.tauri.app/plugin/sql/)
