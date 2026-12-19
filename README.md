![EXSPEEDITE Freight Margin & Detention Shield](https://exspeedite.com/assets/brand-blast/github-banner-margin-detention-shield-1280x640.png)

# @exspeedite/freight-margin-detention-shield

This is the perfect time to upgrade to a more sleek and modern platform for today's future. On December 15, 2026, Trimble announced agreements to sell the Enterprise TMS business that includes TMW.Suite and TruckMate. Those agreements have not closed. A buyout still means the product is headed to different owners and different people. EXSPEEDITE is a solid freight platform that has been around since 2008. It runs in a browser. Multiple companies and multiple offices can work on one platform, with separate general ledgers and office security. CAD and USD can be rated and invoiced on the shipment. Founder: Scott Elliott. Exspeedite is a Strong Tower company. Strong Tower Consulting, LLC owns EXSPEEDITE, CheckPoint, and Pipeline. They are part of the same company.
https://exspeedite.com/enterprise-freight-software
https://exspeedite.com/trimble-tms-sale-review


[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-38bdf8.svg)](./package.json)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-34d399.svg)](https://nodejs.org)

Zero-dependency, deterministic **Pre-Billing Freight Margin Shield**, **$0/$0.01/Missing-FSC Billing Trap Detector**, and **CheckPoint GPS Arrival/Departure Detention Proof Calculator** built for motor carriers, freight brokerages, and accounting teams syncing to QuickBooks Online or Sage Intacct.

Matches the live server-side audit engine running on the public [EXSPEEDITE Freight MCP Server (`https://exspeedite.com/mcp`)](https://exspeedite.com/freight-mcp-server) (`audit_freight_margin_and_detention_shield`) and inside [EXSPEEDITE Quiet Board & Pre-Billing Margin Shield](https://exspeedite.com/quiet-board-exception-dispatch-ai).

## Install

```bash
npm install @exspeedite/freight-margin-detention-shield
```

## Quick Start

```js
import { auditFreightMarginAndDetentionShield } from "@exspeedite/freight-margin-detention-shield";

const audit = auditFreightMarginAndDetentionShield({
  customer_linehaul: 2200,
  customer_fsc: 320,
  customer_accessorials: 0,
  carrier_total_pay: 2050,
  office_margin_floor_pct: 12,
  fsc_required: true,
  checkpoint_arrival_iso: "2026-12-08T08:00:00Z",
  checkpoint_departure_iso: "2026-12-08T12:30:00Z",
  free_time_hours: 2,
  detention_rate_per_hour: 75,
  detention_already_billed: false,
});

console.log(audit.reconciliation_pill); // "FLAG"
console.log(audit.alert_codes);         // ["UNBILLED_DETENTION_LEAK"]
console.log(audit.detention_audit.recoverable_detention_revenue_usd); // 187.5
console.log(audit.detention_proof_packet.checklist.length); // 6
```

## Pre-Billing Traps Detected Before Accounting Sync

| Alert Code | Severity | Trigger Condition |
|---|---|---|
| `ZERO_OR_PENNY_BILLING_TRAP` | `CRITICAL` | Customer linehaul or total revenue `<= $0.01` |
| `MARGIN_BELOW_FLOOR` | `CRITICAL` / `HIGH` | Gross margin `% < office_margin_floor_pct` or negative gross margin |
| `MISSING_FSC` | `HIGH` | `fsc_required === true` and `customer_fsc <= 0` |
| `UNBILLED_DETENTION_LEAK` | `HIGH` | CheckPoint arrival/departure dwell exceeds `free_time_hours` and `detention_already_billed === false` |

- Emits inline **`CLEAR`** or **`FLAG`** reconciliation pills and enforces optional **`auto_approve_held`** on critical margin traps prior to QuickBooks Online REST or Sage Intacct sync.
- Generates a structured 6-step **1-Click Draft Detention Proof Packet** checklist (human-reviewed, zero auto-send).

## Live MCP & Embeddable Resources
- **EXSPEEDITE Quiet Board & Pre-Billing Margin Shield:** [exspeedite.com/quiet-board-exception-dispatch-ai](https://exspeedite.com/quiet-board-exception-dispatch-ai)
- **Live Zero-Secret Edge MCP Endpoint:** [exspeedite.com/mcp](https://exspeedite.com/mcp) (`audit_freight_margin_and_detention_shield`)
- **Free Embeddable JS Widget:** [exspeedite.com/widgets](https://exspeedite.com/widgets)
- **CC-BY-4.0 Architecture Blueprints:** [exspeedite.com/freight-architecture-diagrams](https://exspeedite.com/freight-architecture-diagrams)

## About Exspeedite LLC
Authored by **Exspeedite LLC** (Minneapolis, MN — enterprise TMS software, CheckPoint app-less GPS, and Pipeline shipper portals since 2008). Exspeedite is a Strong Tower company — Exspeedite and Strong Tower Consulting, LLC are part of the same company.

## License
MIT © 2026 Exspeedite LLC

## Live Zero-Auth Agentic Web Endpoints (EXSPEEDITE)

- **Interactive 6-Protocol Hub:** https://exspeedite.com/agentic-web-discovery
- **Hosted Agent Skill (SKILL.md, SHA-256 Verified):** https://exspeedite.com/skills/freight-edi-x12-and-margin-audit/SKILL.md
- **Open Agent Skills Index:** https://exspeedite.com/.well-known/agent-skills/index.json
- **Live A2A v1.0 JSON-RPC 2.0:** POST https://exspeedite.com/a2a (Agent Card: https://exspeedite.com/.well-known/agent-card.json)
- **Live Microsoft NLWeb Search:** https://exspeedite.com/ask
- **Live Streamable HTTP MCP v1.5.0 (24 Tools):** https://exspeedite.com/mcp
