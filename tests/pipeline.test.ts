import test from "node:test";
import assert from "node:assert/strict";
import { processInbox } from "../lib/pipeline.ts";
import data from "../data/client-inbox.json" with { type: "json" };
const { rows } = processInbox(data);
const get = (id: string) => rows.find((row) => row.id === id)!;
const sample = (body: string) =>
  processInbox({
    ...data,
    inbox: [{ ...data.inbox[0], subject: "Status", body }],
  }).rows[0];

test("one decision per email and no outgoing mail", () => {
  assert.deepEqual(
    rows.map((r) => r.id),
    data.inbox.map((m) => m.id),
  );
  assert.equal(rows.length, 24);
  assert.ok(rows.every((r) => !r.sendAllowed));
  assert.deepEqual(
    rows.filter((r) => r.draft).map((r) => r.id),
    ["m04", "m05", "m09", "m10", "m12", "m17", "m19", "m24"],
  );
});
test("safety wins over scheduling and complaints survive closed tickets", () => {
  for (const r of [
    get("m11"),
    sample("SR-40087 confirmed? Burning smell and smoke"),
  ]) {
    assert.equal(r.priority, "Critical");
    assert.equal(r.draft, null);
  }
  for (const id of ["m03", "m20"]) assert.equal(get(id).action, "Escalate");
});
test("personal numbers stay out of results", () => {
  const phone = "9".repeat(10);
  const identity = "0".repeat(12);
  const result = sample("SR-40087 Aadhaar " + identity + " phone " + phone);
  assert.equal(result.body, "SR-40087 Aadhaar [ID hidden] phone [phone hidden]");
  assert.equal(result.draft, null);
  assert.ok(get("m03").sensitive);
  assert.ok(get("m08").restricted);
});
test("incomplete, missing and ambiguous references fail closed", () => {
  for (const r of [get("m14"), get("m21"), sample("SR-40087 or SR-40144?")]) {
    assert.equal(r.ticket, null);
    assert.equal(r.draft, null);
  }
});
test("related messages remain traceable without duplicate drafts", () => {
  assert.deepEqual(get("m15").related, ["m01", "m07"]);
  assert.deepEqual(get("m22").related, ["m12"]);
  for (const id of ["m01", "m07", "m15", "m22", "m13"])
    assert.equal(get(id).draft, null);
});
test("use recorded slots and distinguish pending statuses", () => {
  assert.match(get("m24").draft!, /SR-40133.*14 December 2026.*14:00–17:00/);
  assert.match(get("m10").draft!, /waiting for a part/);
  assert.match(get("m04").draft!, /assign nahi/);
});
test("bad slot and stale snapshot suppress drafts", () => {
  const copy = structuredClone(data);
  copy.open_tickets_export.tickets[0].slot = "17:00-12:00";
  assert.equal(processInbox(copy).rows[4].draft, null);
  copy.open_tickets_export.exported_at = "2026-12-09T07:00:00+05:30";
  assert.ok(processInbox(copy).rows.every((r) => !r.draft));
});
