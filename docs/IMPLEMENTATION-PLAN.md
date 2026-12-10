# Implementation plan and policy mapping

## Source-derived workflow
1. Application: FM-CR-01; company and individual applicants; cash/transfer probation purchase history.
2. Field verification: sales staff visit store/warehouse, capture store/signage photos and GPS. Sales staff cannot approve credit.
3. Credit review: accounting/credit team verifies DBD details (juristic applicants), confirms office contact, reviews bank statements and purchase history.
4. Scoring: 100 points — payment history 35%, purchase frequency/value 25%, legal status and site inspection 25%, statement liquidity 15%.
5. Tier:
   - A: 85–100; 30–45 days; initial ceiling 1.5–2.0x average monthly purchases.
   - B: 70–84; 15–30 days; initial ceiling 1.0–1.5x average monthly purchases.
   - C: 55–69; 7–15 days; initial ceiling 0.5–0.8x average monthly purchases, not over THB 100,000 in first 3 months.
   - D: below 55; no credit, cash/transfer before delivery.
6. Approval: up to THB 100,000 jointly by Accounting Manager and Sales Manager; above THB 100,000 by Managing Director.
7. Signed original guarantee agreement FM-CR-02 is required according to policy before account activation.
8. Order control: compare new order plus outstanding balance against credit limit; block on overdue status.
9. Delivery: recipient signs delivery note; juristic customer stamps company seal; original proof returns to accounting.
10. Billing/collection: billing schedule, advance reminders, receipt allocation, overdue follow-up, FM-CR-03, six-month credit review.

## Policy conflicts to resolve before production
- Probation: source says 2–3 cash bills for juristic and 3–5 for individual in one section; workflow describes 2–5 overall.
- Auto-hold: SOP says overdue more than 3–5 days; workflow says lock immediately at 1–5 days.
- Collection: workflow gives 1–5 days lock/call, 15 days formal demand, 30–45 days permanent cancellation; SOP also mentions a 7-day late-charge trigger.
- Late-payment charge rate/contract terms require legal review.
These thresholds must be policy settings with effective dates, not hard-coded assumptions.

## Hybrid channel extension
Customer self-service and sales-assisted application create records in one shared registry and proceed through the same verification, scoring and approval controls. Capture creator, source channel, consent, document receipt, and activity history.

## Security and production gates
- Authentication and role-based access for customer, sales, admin, accounting, approvers and system administrator.
- Private R2 objects; authorized download only; upload allow-list, size limits, malware scanning process and audit trail.
- Preserve immutable originals; generate stamped/certified copies separately.
- E-signature must record signer identity, consent, timestamp and document hash; validate legal workflow before use.
- No real customer data until security, privacy, retention, backup and legal review are complete.
