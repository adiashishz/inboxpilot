# Moving to 1,800 messages a week

At 1,800 arrivals per week, three agents share about 600 messages each. Over five eight-hour days that is 45 arrivals per working hour across the team. Measure bursts and handling time before planning coverage. If the sample’s draft rate held, 600 drafts a week would save 10 team hours at one minute saved per draft. This is a scenario, not a forecast.

## Before real mail

- Ingest mail through an authenticated webhook. Deduplicate on mailbox and message ID. Queue work with bounded retries and a failed-message queue. Alert the on-call owner if urgent messages wait or ingestion stops.
- Separate identity documents and attachments before ordinary processing. Enforce role-based access, encryption, short retention and metadata-only logs. Keep unrelated tickets out of the review payload.
- Verify ownership through the customer account, fetch the current ticket, and recheck it on approval. Group by verified sender and thread. Record the outgoing message ID to prevent duplicate sends. Route stale, ambiguous or unavailable records to staff.
- Store the original decision, rule version, reviewer, corrections, timestamp and final disposition in a shared audit trail. Allow agents to claim work and prevent conflicting approvals.

## Pilot and release

Run in parallel with normal handling for two weeks. Have agents label each result and independently review a sample of routine classifications for missed risks. Track handling time against baseline, draft acceptance without edits, wrong-ticket matches, missed escalations and repeat contacts. Break down errors by language and category.

Review errors daily. Add regression cases before changing rules. Require team sign-off, verified identity, current records and approved templates for a limited scheduled-visit pilot. Pause sending on any privacy leak, wrong recipient or missed safety case. Keep a manual queue and a sending kill switch.

## Illustrative monthly budget

At 1,800 × 52 / 12 = 7,800 messages per month, budget $20 for a small app and worker, $25 for managed storage and backups, and $15 for monitoring and queueing. That is $60/month, roughly $0.008 per message. These are planning assumptions, not vendor quotes. They exclude staff, implementation, mailbox and service-system licences. The current rules incur no model charges.

If wording coverage limits the pilot, compare a model on redacted ambiguous cases against staff labels. At 20% of volume, 800 input and 150 output tokens per request would consume about 1.25 million input and 234,000 output tokens monthly. Multiply those volumes by the selected provider’s rates. Keep policy checks outside the model.
