# SKD-BBQ — operating notes

- Product spec: SKD master prompt; plan in docs/ROADMAP.md. Communicate in Spanish with the owner; code, identifiers and docs in English.
- UI comes only from ArkansDS (`@arkansds/react`, `--ark-` tokens, brand `skd`). Never create a component that duplicates or restyles a DS one; log gaps in docs/DS-REQUESTS.md.
- Never invent prices, reviews, testimonials, certifications, partnerships, metrics or appliance/installation data. Unverified installation data → "pending professional validation".
- No generative AI for gas, electrical or structural decisions. Never present a configuration as construction-ready without validation.
- Copy follows docs/CONTENT-RULES.md (minimal copy, info-icon rule, first-visit notes) on every page.
- Before a PR: `npm run typecheck && npm test && npm run build`; keep en/es dictionaries in sync.
