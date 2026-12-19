# Food Rescue frontend instructions

- This repository owns only the React/TypeScript/Vite customer and store UI, its tests, visual references and frontend documentation. The independent backend is https://github.com/anhphu24/Graduation-project.
- Branch policy: `master` is the active development branch and tracks `origin/master`. Commit and push verified development work there. `main` remains the owner-approved default branch; promote `master` to `main` only through a Pull Request approved by the Project Owner. Never push directly to `main`.
- Read README.md and docs/SCREEN_MAPPING.md before changing routes or page structure. Preserve all 10 customer and 7 store screens, Japanese design, route aliases, lazy loading and selective draft-state reset.
- Business decisions O-01, O-02 and O-09 are confirmed; other policy details remain deferred in the backend repository's docs/BUSINESS_REQUIREMENTS.md. Do not invent pricing, coupon, inventory or POS rules.
- Keep real environment files, credentials, generated builds and local dependencies out of Git. The React screens use Django REST API through the same-origin Vite proxy during local development.
- Run TypeScript, the current regression suite and Vite build after relevant changes; use browser checks for UI/navigation changes. Do not commit, push or deploy without explicit authorization.

## Local verification

- In the sibling backend checkout, `python scripts/verify_local.py --mode frontend` runs this repository's npm test, TypeScript check and Vite build and writes ignored JSON/Markdown evidence under backend `artifacts/verification/`. `--mode full` includes isolated backend tests.
- `npm test` runs all existing `node:test` modules through Vite; `npm test -- --file src/api/acquisition.test.ts` runs one approved focused module. The backend wrapper's `--mode focused --frontend-test-file ...` uses the same script.
- Browser E2E is `NOT_RUN` until a real automated `test:e2e` script and an isolated Django server bootstrap are verified. Visual and functional browser acceptance still requires independent QA.

## Codex agent team

- The main Codex thread owns scope, handoffs, and final acceptance. Work directly for small tasks and keep at most two delegated threads open. Use project_pm only for explicitly delegated coordination.
- Use project_frontend_dev for scoped frontend work, project_ba for unresolved requirements, and project_senior_dev for substantial design review. For cross-repository work, the PM agrees the API contract first and assigns separate owners; treat the sibling checkout as out of write scope unless the Project Owner explicitly includes it.
- Use project_qa_tester independently after delegated implementation; report PASS, FAIL, or NOT RUN with evidence. Use project_cost_controller for read-only usage review when needed; report unavailable usage as unknown, never zero. Keep personal Codex settings, hooks, and usage data out of Git.

## 画面受入の継続基準

URL と描画の確認に加え、各操作の遷移先・認証状態・権限・API の結果・画面への反映を記録する。未操作と対象外を区別し、部分接続の画面を描画結果だけで完全接続扱いにしない。
