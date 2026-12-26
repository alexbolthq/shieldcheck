import { auditPayment, redact } from "./src/shieldcheck.js";

const leaky = auditPayment({
  shielded: true,
  amount: "123.456789",
  memo: "Invoice 44 for design work — wallet 0x1234567890abcdef1234567890abcdef12345678",
  announcement: "Just paid our designer 123.456789 USDT! https://example.com/invoice/44",
  sameAmountAsPublic: true,
  immediateAfterPublicEvent: true,
});
console.log("LEAKY PLAN  score:", leaky.score, "| grade:", leaky.grade);
for (const f of leaky.findings) console.log(`  [${f.severity}] ${f.title}\n      fix: ${f.fix}`);
console.log("\nRedacted post:", redact("Just paid our designer 123.456789 USDT! https://example.com/invoice/44"));

const clean = auditPayment({ shielded: true, amount: "125" });
console.log("\nCLEAN PLAN  score:", clean.score, "| grade:", clean.grade);
console.log(JSON.stringify(clean.receipt, null, 2));
