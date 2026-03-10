Glide Accounting Assessment MVP

Goal:
Build a single-page accounting skill test.

UI:
- **Catalyst UI kit** — Components live in `components/ui/` (copied from the Catalyst kit). Use Button, Input, Select, and other primitives from `@/components/ui/*` for consistent look and feel. Theme: Inter font, Tailwind v4, design tokens (--radius-lg, etc.). Original kit source: `Aryan/Glide/Glide Master/catalyst-ui-kit/glide-frontend/src/components/`.

Candidate sees:
- reconciliation problem
- timer
- warning not to leave tab
- input fields
- submit button

Integrity monitoring:
- tab switch detection
- copy attempt
- paste attempt
- fullscreen exit

Assessment problem:

Bank statement ending balance: $25,350
General ledger cash balance: $24,580

Reconciling items:
Outstanding checks: $1,320
Deposit in transit: $900
Bank service fee not recorded: $70
Interest earned not recorded: $40
Customer payment collected by bank not recorded: $380

Correct result:
Adjusted bank balance: $24,930
Adjusted book balance: $24,930
Reconciles: Yes