import { test } from "node:test";
import assert from "node:assert/strict";
import { auditPayment, redact } from "../src/shieldcheck.js";

test("clean shielded payment scores strong", () => {
  const r = auditPayment({ shielded: true, amount: "50" });
  assert.equal(r.score, 100);
  assert.equal(r.grade, "STRONG");
  assert.equal(r.findings.length, 0);
});

test("public payment is critical", () => {
  const r = auditPayment({ shielded: false, amount: "50" });
  assert.ok(r.findings.some(f => f.id === "not-shielded" && f.severity === "critical"));
  assert.ok(r.score <= 70);
});

test("address + email in memo are caught", () => {
  const r = auditPayment({ shielded: true, amount: "50",
    memo: "pay 0x1234567890abcdef1234567890abcdef12345678, mail me at a@b.com" });
  const ids = r.findings.map(f => f.id);
  assert.ok(ids.includes("address-in-text"));
  assert.ok(ids.includes("email-in-text"));
});

test("fingerprint amount is caught, round amount is not", () => {
  assert.ok(auditPayment({ shielded: true, amount: "123.456789" })
    .findings.some(f => f.id === "fingerprint-amount"));
  assert.ok(!auditPayment({ shielded: true, amount: "125.50" })
    .findings.some(f => f.id === "fingerprint-amount"));
});

test("correlation flags stack and grade drops", () => {
  const r = auditPayment({ shielded: true, amount: "50",
    sameAmountAsPublic: true, reusedAddress: true, immediateAfterPublicEvent: true });
  assert.equal(r.findings.length, 3);
  assert.ok(r.score < 70);
});

test("receipt separates private vs public honestly", () => {
  const r = auditPayment({ shielded: true, amount: "50" });
  assert.ok(r.receipt.whatStaysPrivate.length >= 3);
  assert.ok(r.receipt.whatStaysPublic.some(s => s.includes("shielding")));
});

test("redact strips identifiers", () => {
  const out = redact("sent 99.123456 to 0x1234567890abcdef1234567890abcdef12345678 see https://x.y/z");
  assert.ok(!out.includes("0x1234"));
  assert.ok(!out.includes("99.123456"));
  assert.ok(!out.includes("https://"));
});
