type Message = { id: string; received: string; subject: string; body: string };
type Ticket = {
  ticket: string;
  product: string;
  status: string;
  visit_date: string | null;
  slot: string | null;
};
type Input = {
  inbox: Message[];
  open_tickets_export: { exported_at: string; tickets: Ticket[] };
};
type Action = "Draft" | "Review" | "Escalate" | "Other";
type Priority = "Normal" | "High" | "Critical";

export function redact(value: string) {
  return value
    .replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, "[ID hidden]")
    .replace(/(?:\+91[ -]?)?\b[6-9]\d{4}[ -]?\d{5}\b/g, "[phone hidden]")
    .replace(/[^\s@]+@[^\s@]+/g, "[email hidden]");
}

function classify(message: Message, snapshot: Input["open_tickets_export"]) {
  const { id, received } = message;
  const subject = redact(message.subject),
    body = redact(message.body);
  const sensitive =
    subject !== message.subject ||
    body !== message.body ||
    /\[(ID|phone|email) hidden\]/.test(subject + " " + body);
  const text = (subject + " " + body).toLowerCase();
  const refs = [
    ...new Set(
      Array.from(text.matchAll(/\bsr[ -]*(\d+)\b/g), (m) => "SR-" + m[1]),
    ),
  ];
  const reference = refs.length === 1 ? refs[0] : null;
  const matches = snapshot.tickets.filter((t) => t.ticket === reference);
  const ticket = matches.length === 1 ? matches[0] : null;
  const restricted = /aadhaar|aadhar|\[id hidden\]/.test(text);
  const result = (
    action: Action,
    category: string,
    team: string,
    reason: string,
    priority: Priority = "Normal",
    draft: string | null = null,
  ) => ({
    id,
    received,
    subject,
    body,
    sensitive,
    restricted,
    reference,
    ticket,
    action,
    category,
    team,
    reason,
    priority,
    draft,
    related: [] as string[],
    sendAllowed: false,
  });
  if (
    /burning|smoke|spark|electric shock|\bfire\b|unsafe|safe to use|explos/.test(
      text,
    )
  )
    return result(
      "Escalate",
      "Product safety",
      "Safety",
      "Possible appliance hazard. Alert the safety lead immediately and use the approved incident procedure.",
      "Critical",
    );
  if (restricted)
    return result(
      "Review",
      "Identity document",
      "Privacy",
      "Restrict access. Verify document handling with the warranty team before responding.",
      "High",
    );
  if (
    /rude|cash|misconduct|behaviour|consumer forum|leak|complaint|lawyer/.test(
      text,
    )
  )
    return result(
      "Escalate",
      "Complaint",
      "Supervisor",
      "Investigate the reported issue even if the service record is closed.",
      "High",
    );
  if (/payment reminder|invoice.*overdue/.test(text))
    return result(
      "Other",
      "Vendor invoice",
      "Accounts",
      "Check the invoice in accounts payable.",
    );
  if (/partnership|platform used by/.test(text))
    return result(
      "Other",
      "Sales pitch",
      "Business",
      "Unsolicited offer. No support response needed.",
    );
  if (/refund|money back/.test(text))
    return result(
      "Review",
      "Refund",
      "Refunds",
      "Check the returns and payments systems. This export has no refund data.",
    );
  if (/cancel|reschedul/.test(text))
    return result(
      "Review",
      "Change request",
      "Dispatch",
      "Verify ownership and update the live booking before confirming a change.",
    );
  if (/installation/.test(text))
    return result(
      "Review",
      "Installation",
      "Bookings",
      "Check booking eligibility and the installation process.",
    );
  if (sensitive || /attach|document/.test(text))
    return result(
      "Review",
      "Personal data",
      "Privacy",
      "Check the redacted content or attachments before replying.",
    );
  if (!reference || !/^SR-\d{5}$/.test(reference) || !ticket)
    return result(
      "Review",
      "Verify reference",
      "Support",
      reference && /^SR-\d{5}$/.test(reference)
        ? "No unique match in the export. Check the live system."
        : "Request one complete service reference. Never infer missing digits.",
    );
  const day = received.slice(0, 10);
  if (
    snapshot.exported_at.slice(0, 10) !== day ||
    Date.parse(snapshot.exported_at) > Date.parse(received)
  )
    return result(
      "Review",
      "Stale export",
      "Support",
      "Refresh the service record before replying.",
    );
  if (ticket.status === "scheduled" && ticket.visit_date === day)
    return result(
      "Review",
      "Same-day visit",
      "Dispatch",
      "The booked window gives no live ETA. Contact dispatch and coordinate one response.",
      "High",
    );
  if (
    !/\b(status|update|scheduled|confirmed|confirm|when|kab|date|tomorrow)\b/.test(
      text,
    ) ||
    /disappointed|angry|urgent|delay|broken|wrong|charge|damage|late\b/.test(
      text,
    )
  )
    return result(
      "Review",
      "Check request",
      "Support",
      "A routine status request could not be established.",
    );
  const hindi = /\bkab\b/.test(text);
  const draft = (reason: string, reply: string) =>
    result(
      "Draft",
      "Service status",
      "Support",
      reason + " Verify sender and live status before use.",
      "Normal",
      reply,
    );
  if (ticket.status === "unassigned" && !ticket.visit_date && !ticket.slot)
    return draft(
      "No technician assigned.",
      hindi
        ? reference +
            " ke liye abhi technician assign nahi hua hai. Visit ka samay abhi confirm nahi hai."
        : "No technician has been assigned to " +
            reference +
            " yet. We do not have a confirmed visit time.",
    );
  if (ticket.status === "awaiting_part" && !ticket.visit_date && !ticket.slot)
    return draft(
      "Waiting for a part.",
      "Your service request " +
        reference +
        " is waiting for a part. We don’t have a confirmed visit date yet.",
    );
  const { visit_date: date, slot } = ticket;
  if (
    ticket.status === "scheduled" &&
    date &&
    date > day &&
    /^\d{4}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().startsWith(date) &&
    slot &&
    /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(slot) &&
    slot.slice(0, 5) < slot.slice(6)
  ) {
    const formatted = new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    const time = slot.replace("-", "–") + " IST";
    return draft(
      "Exact ticket match with a future visit window.",
      hindi
        ? reference +
            " ke liye visit " +
            formatted +
            " ko " +
            time +
            " ke beech scheduled hai."
        : "Our schedule shows your " +
            ticket.product +
            " service visit (" +
            reference +
            ") on " +
            formatted +
            ", " +
            time +
            ".",
    );
  }
  return result(
    "Review",
    "Check status",
    "Support",
    "No usable future appointment. Check the live record.",
  );
}

export function processInbox(input: Input) {
  const rows = [...input.inbox]
    .sort((a, b) => Date.parse(a.received) - Date.parse(b.received))
    .map((m) => classify(m, input.open_tickets_export));
  for (const row of rows) {
    if (!row.ticket) continue;
    const group = rows.filter((r) => r.reference === row.reference);
    row.related = group.filter((r) => r !== row).map((r) => r.id);
    if (
      row.action === "Draft" &&
      (group[0] !== row ||
        group.some((r) => r.priority !== "Normal" || r.restricted))
    ) {
      row.action = "Review";
      row.category = "Related enquiry";
      row.draft = null;
      row.reason =
        "Same ticket reference. Verify the senders and review related messages before replying once.";
    }
  }
  return { exportedAt: input.open_tickets_export.exported_at, rows };
}
