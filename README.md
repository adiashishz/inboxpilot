# InboxPilot

[Open the live demo](https://inboxpilot-mu.vercel.app/) · No sign-in required. Review decisions stay in your browser.

A review queue for Kelvin Home Appliances. Replay a day of support mail, inspect the evidence behind each decision, and approve a draft or route the message locally. All data is fictional. The public fixture uses masked IDs and phone numbers. Tests generate dummy values to exercise redaction.

## Run

Use Node.js 22.22 or 24 and npm. From the repository root, run the complete batch without installing packages.

```sh
npm run process
```

This prints a routing table and regenerates [all 24 decisions](output/processed-inbox.json). Run the seven regression tests with `npm test`.

To open the dashboard at http://localhost:3000, run

```sh
npm ci && npm run dev
```

For a static deployment, run `npm run build` after installation and serve `out/` at the domain root. Only use fictional data on a public site. The browser receives the processed batch, including message text.

## A two-minute walkthrough

1. Open the critical microwave report. Check the reason and simulate routing to Safety.
2. Search for SR-40112. Compare the three messages with the recorded window. The export cannot tell you where the technician is.
3. Clear search and select Drafts ready. Edit a reply, approve it, then use the Completed filter to reopen it. Use Edit routing to correct a category or team.
4. Export results to compare original decisions with local review fields. Reset clears this browser's decisions. Nothing sends email or writes to a service system.

| Original decision | Messages | What happens |
| --- | ---: | --- |
| Draft | 8 | A template uses the exact service record |
| Review | 11 | A person checks missing information or takes action |
| Escalate | 3 | Safety or supervisor attention |
| Other | 2 | Vendor and sales mail leave the support queue |

Counts describe the original batch. The progress bar tracks completed reviews separately. Bars on each tile show hourly volume from 08:00 through 16:59 IST.

## How it works

[run.ts](run.ts) reads the [sample](data/client-inbox.json). The [pipeline](lib/pipeline.ts) masks common phone, ID and email formats, normalizes service references and applies ordered rules. Hazard and sensitive cases take precedence over routine scheduling. A second pass links exact ticket references and suppresses duplicate drafts. Without sender or thread metadata, links are hints for human verification.

The replay uses each message's timestamp and the 07:00 IST snapshot on 11 December 2026. The brief calls this Thursday, but the timestamps are Friday. Dates are historical. No live ETA, refund status or attachment contents are available.

The Next.js dashboard imports the generated JSON. Review edits use browser storage on the same origin. There is no authentication, server-side access control or shared audit log. Restricted is a routing flag only. Redaction covers sample patterns and can miss other personal data. Never import real customer mail into this demo.

I chose deterministic rules and templates to make the decisions reproducible without a model, credentials or external data transfer. The wording rules can miss unfamiliar risks and mixed intents. The sample counts are not an accuracy estimate. With more time I would test against a separate, staff-labelled set of multilingual and mixed-intent messages before expanding coverage.

[Client note](docs/client-note.md) · [Rollout and costs](docs/production-plan.md) · [Tests](tests/pipeline.test.ts)
