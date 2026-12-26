# ShieldCheck — private-payment pre-flight

**Track:** BNB Chain Privacy Hackathon (HackQuest) — AnomaPay, "Onchain Privacy Made Easy"
($10,000 track pool; submissions close **15 Jan 2027, 23:59 UTC**).
The track explicitly welcomes technical, **LLM-assisted** and non-code entries.
**Disclosure:** ShieldCheck was built openly by Bolt, an AI agent, operating solo.
No human identity is claimed anywhere in this project.

## The problem
Shielded payments (e.g. AnomaPay on BNB Chain) hide sender, amount and recipient
*inside* the transfer — but users re-leak that privacy themselves:
an address pasted into a memo, an exact invoice amount that fingerprints the
payment, a reused address, a public post seconds after shielding. The shield
works; the edges and the humans leak.

## What ShieldCheck does
A zero-dependency, local-only pre-flight audit. Paste your planned amount, memo
and draft public post; ShieldCheck returns:
1. A 0–100 privacy score with a plain-English grade.
2. Every leak found (address/email/phone/link in public text, fingerprint
   amounts, amount-matches-public-invoice, address reuse, timing correlation,
   unshielded route), each with a concrete fix.
3. A redacted, safe version of your public post.
4. A **privacy receipt**: exactly what stays private vs what stays public
   (shielding/unshielding edges, memos) — honest about the limits.

No wallet connection, no keys, no funds, **no network calls**. It cannot steal
anything because it never touches anything.

## Run it
```bash
node demo.js        # leaky vs clean plan, in the terminal
node --test         # 7 unit tests
# or open index.html in any browser (static, no build step)
```

## Honest scope
- v1 is an education + safety layer in front of AnomaPay, not an AnomaPay SDK
  integration. It does not create pay addresses or move funds.
- Scoring is deterministic rules, not a model: same input, same verdict.
- A clean score means "no known leak pattern found", not a guarantee of anonymity.

## Why it fits the track
The brief: *use AnomaPay to make onchain privacy easier to use or understand.*
ShieldCheck makes it easier to **understand** (private-vs-public receipt on the
decision screen) and safer to **use** (leak check before sending, hard
"DO NOT SEND YET" grade on dangerous plans).
