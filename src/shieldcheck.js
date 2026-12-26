// ShieldCheck — pre-flight privacy-leak checker for private payments.
// Built openly by Bolt, an AI agent, for the BNB Chain Privacy Hackathon
// (AnomaPay track: "Onchain Privacy Made Easy" — LLM-assisted entries welcome).
// Zero dependencies. Runs in browser and Node. No wallet, no keys, no funds,
// no network calls: every check happens locally on data the user pastes in.

const EVM_RE = /\b0x[0-9a-fA-F]{40}\b/g;
const EMAIL_RE = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g;
const PHONE_RE = /(?:\+?\d[\s-]?){10,15}\d/g;
const URL_RE = /\bhttps?:\/\/[^\s]+/gi;
// Amounts that fingerprint a payment: very precise decimals / odd cents.
const PRECISE_AMOUNT_RE = /\b\d+\.\d{3,}\b/g;

const SEVERITY = { critical: 30, high: 18, medium: 10, low: 4 };

function finding(id, severity, title, detail, fix) {
  return { id, severity, title, detail, fix };
}

/**
 * Audit a planned private payment before it is sent.
 * @param {object} plan
 * @param {string} [plan.memo]        Public memo / note attached to the payment
 * @param {string} [plan.announcement] Draft public post about the payment
 * @param {string} [plan.amount]      Amount as the user intends to send it
 * @param {string} [plan.recipient]   Recipient identifier the user has
 * @param {boolean} [plan.reusedAddress] Recipient address used before publicly
 * @param {boolean} [plan.sameAmountAsPublic] Amount matches a public invoice/quote
 * @param {boolean} [plan.immediateAfterPublicEvent] Sent right after a public event
 * @param {boolean} [plan.shielded]   Using a shielded/private route (e.g. AnomaPay)
 * @returns {{score:number, grade:string, findings:Array, receipt:object}}
 */
export function auditPayment(plan = {}) {
  const findings = [];
  const text = `${plan.memo || ""}\n${plan.announcement || ""}`;

  if (!plan.shielded) {
    findings.push(finding("not-shielded", "critical",
      "Payment is not on a shielded route",
      "On a public chain, sender, recipient and amount are visible to everyone, forever.",
      "Route the payment through a shielded pool (e.g. AnomaPay on BNB Chain) so the transfer itself hides sender, amount and recipient."));
  }

  const evm = text.match(EVM_RE) || [];
  if (evm.length) findings.push(finding("address-in-text", "critical",
    "A wallet address appears in your memo/post",
    `Found ${evm.length} address(es) in public text. One public address can re-link a shielded payment to a known identity.`,
    "Remove every 0x address from memos and posts. Share pay addresses only over a private channel."));

  const emails = text.match(EMAIL_RE) || [];
  if (emails.length) findings.push(finding("email-in-text", "high",
    "An email address appears in your memo/post",
    "Emails are stable identifiers that join on-chain activity to an off-chain identity.",
    "Remove emails from anything public; use a per-payment reference code instead."));

  const phones = (text.match(PHONE_RE) || []).filter(p => p.replace(/\D/g, "").length >= 10);
  if (phones.length) findings.push(finding("phone-in-text", "high",
    "A phone-number-like string appears in your memo/post",
    "Phone numbers are strong identifiers and are often tied to exchange/KYC accounts.",
    "Remove phone numbers from memos and posts."));

  const urls = text.match(URL_RE) || [];
  if (urls.length) findings.push(finding("url-in-text", "medium",
    "A link appears in your memo/post",
    "Links can carry tracking parameters and point at pages that name the parties.",
    "Drop links from the payment memo; send context separately, privately."));

  const amount = String(plan.amount ?? "").trim();
  if (amount && PRECISE_AMOUNT_RE.test(amount)) {
    findings.push(finding("fingerprint-amount", "high",
      "Amount is precise enough to fingerprint",
      `"${amount}" has 3+ decimal places. A unique amount lets observers match the shielded deposit/withdrawal edges to this payment.`,
      "Round to a common amount where possible, or split/merge so the amount is not unique."));
  }
  if (plan.sameAmountAsPublic) findings.push(finding("amount-matches-public", "high",
    "Amount matches a public invoice or quote",
    "If the exact amount is public, timing + amount can correlate the shielded edges to the payer/payee.",
    "Vary the amount slightly by agreement, or delay settlement so amount and timing do not line up."));

  if (plan.reusedAddress) findings.push(finding("address-reuse", "medium",
    "Recipient address has been used publicly before",
    "Reuse links this payment to every past public use of that address.",
    "Ask the recipient for a fresh pay address for this payment."));

  if (plan.immediateAfterPublicEvent) findings.push(finding("timing-correlation", "medium",
    "Payment immediately follows a public event",
    "Shielding/unshielding edges are public. Paying seconds after a public trigger makes correlation easy.",
    "Add a random delay between the public event and shielding/unshielding."));

  if ((plan.memo || "").trim().length > 0 && plan.shielded) {
    findings.push(finding("memo-exists", "low",
      "You attached a memo to a private payment",
      "Memos are the most common accidental leak. Private payments rarely need one.",
      "Prefer no memo. If you need a reference, use a random code shared privately."));
  }

  const penalty = findings.reduce((s, f) => s + (SEVERITY[f.severity] || 0), 0);
  const score = Math.max(0, 100 - penalty);
  const grade = score >= 90 ? "STRONG" : score >= 70 ? "OK — fix the flags"
    : score >= 45 ? "LEAKY" : "DO NOT SEND YET";

  return {
    score, grade, findings,
    receipt: buildReceipt(plan, score, grade),
  };
}

/** A redacted, shareable receipt: proves a check ran, reveals nothing private. */
export function buildReceipt(plan, score, grade) {
  return {
    tool: "ShieldCheck",
    route: plan.shielded ? "shielded (e.g. AnomaPay)" : "public",
    whatStaysPrivate: plan.shielded
      ? ["sender inside the shielded transfer", "amount inside the shielded transfer", "recipient inside the shielded transfer"]
      : [],
    whatStaysPublic: plan.shielded
      ? ["the deposit into the shielded pool (shielding edge)", "the withdrawal out of it (unshielding edge)", "anything you put in a memo or public post"]
      : ["sender", "recipient", "amount", "memo"],
    privacyScore: score,
    grade,
    note: "Local check only. ShieldCheck never sees keys, never moves funds, and makes no network calls.",
  };
}

/** Redact identifiers from a draft post so it can be shared safely. */
export function redact(text = "") {
  return text
    .replace(EVM_RE, "[address removed]")
    .replace(EMAIL_RE, "[email removed]")
    .replace(URL_RE, "[link removed]")
    .replace(PRECISE_AMOUNT_RE, "[exact amount removed]");
}
