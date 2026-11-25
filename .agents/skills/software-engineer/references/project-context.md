# Current Food Rescue frontend context

Verify this summary against this repository's AGENTS.md, README.md, docs/SCREEN_MAPPING.md, and source before each change.

- This repository owns the independent React, TypeScript, and Vite frontend. The Django/PostgreSQL backend lives in the separate Graduation-project repository.
- Preserve all 17 Japanese TSX screens: 10 customer and 7 store management pages. Hash routes and aliases, route-level lazy loading, responsive navigation, and selective customer draft-state preservation are active.
- Browser-local mock data and demo actions do not call Django, PostgreSQL, a REST API, or a POS system. Recipe suggestions are fixed demo content; mock behavior is not an approved production policy.
- The confirmed direction is product discovery -> recipe-based ingredient set -> discount coupon -> cashier redemption. Do not restore reservation, order, or pickup flows.
- Business decisions O-01 through O-11 remain deferred in the backend repository's docs/BUSINESS_REQUIREMENTS.md. Do not invent coupon eligibility, pricing, inventory, or POS rules.
- Maintain the approved Japanese UI and screen mapping. Verify route/navigation and responsive behavior in a browser when UI changes; report NOT RUN if unavailable.
- Phase 3 will define contracts with the backend before implementation. Server-owned coupon, stock, price, authentication, and redemption data must be refreshed appropriately once an API exists; test the connected flow end to end then.
