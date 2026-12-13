# 030 - Share progress card ("Compartir progreso")

- **Status:** Implemented
- **Owner decision date / reference:** 2026-12-12 (branch `v1.1.2`)
- **Related rules:** DASH-04, DASH-05, DASH-09, DASH-12, DASH-15 (new), DASH-16 (new), DASH-17 (new), MP-04, PER-06

## Problem / goal
Members want to show their savings progress (for example by taking a screenshot) in a clean, motivating card. Today the figures are spread over several cards and the return of the savings is not shown.

## User stories
- As a Member, I want a "Compartir progreso" button on my dashboard that opens a card with my total savings, where it comes from and my return, so that I can take a screenshot and share it.
- As an Admin, I want the same card on a member's detail page, so that I can show a member their progress.

## Scope
1. Button "Compartir progreso" on the savings card of the Admin's member detail page and the Member's dashboard. Visible also for inactive members. The Admin's own dashboard does not get it.
2. A chromeless modal card, designed to be photographed, for the selected saving period (PER-04):
   - Big total "Mis ahorros" (DASH-04 / DASH-09).
   - Sources: paid monthly fees, activity earnings, interest share.
   - Return % (DASH-16), shown only when not null.
   - Counter "N de 12 cuotas pagadas" (DASH-15).
   - Congratulation only when the member has 12 Paid fees (DASH-17, "12 de 12"): title "¡Lo lograste, {firstName}!" and text "La disciplina con la que ahorras hoy es el cimiento de tu libertad financiera de mañana." Otherwise a positive, non-congratulation message.
   - Never shows email or phone.
   - The public demo shows the label "Datos ficticios de ejemplo".
3. Backend: new fields on existing responses (no new endpoint).

## Out of scope
Image download, Web Share API, annualized return, a button on the Admin's own dashboard, loans in the return.

## Business rules
DASH-15 (paid fee count), DASH-16 (return %), DASH-17 (all fees paid, frontend). See `../business-rules.md`.

## Data model changes
None (no migration). Everything is derived on read.

## API
| Verb | Route | Role | Request | Response / errors |
|---|---|---|---|---|
| GET | `/api/members/{id}/details` (member detail) | Admin | `X-Saving-Id` | `balance` gains `paidFeesCount` (int) and `returnPercent` (decimal or null) |
| GET | `/api/dashboard/summary` | Admin, Member | `X-Saving-Id` | Member: new `myPaidFeesCount` (int) and `myReturnPercent` (decimal or null). Admin: both null |

Return % = (activity earnings + interest share) / paid monthly fees x 100, 2 decimals, `MidpointRounding.AwayFromZero`, null when paid fees = 0. The UI shows it with at most 1 decimal (es-CO, e.g. `10 %`, `12,5 %`).

## UI
- Button on the "Mis ahorros" card of both pages; opens a modal (Spanish copy above). Loading/error states are those of the host page. Mobile: the card fits 375 px.
- Demo mode shows the same card with fixture data and the label "Datos ficticios de ejemplo".

## Acceptance criteria
1. Given a member with 4 Paid fees of 100.000 and earnings of 40.000, when the card is opened, then it shows "4 de 12 cuotas pagadas" and a return of 10 % (API `returnPercent` = 10.00).
2. Given a member with 0 Paid fees, then the return % is not shown (null) and no error appears.
3. Given a member with 12 Paid fees in the period, then the congratulation "¡Lo lograste, {firstName}!" is shown; with 11 or fewer it is not.
4. Given Pending or Cancelled fees, then they do not count in "N de 12".
5. Given an inactive member, then the Admin still sees the button.
6. Given the Admin's own dashboard, then there is no button and `myPaidFeesCount` / `myReturnPercent` are null.
7. The card total equals "Mis ahorros" (DASH-04) and the member detail total (DASH-09) for the same period; changing period changes the figures (PER-06).
8. The card never shows email or phone.

## Test plan
- Backend: `SavingsReturnTests` (`*_DASH16`), `MemberDetailServiceTests` (`*_DASH15`, `*_DASH16`); repository queries validated manually on the Docker stack.
- Frontend: `shareProgress.test.ts` (DASH-17), model for the congratulation (DASH-17) and `demoFixtures.test.ts` with the new fields.

## Open questions
None.
