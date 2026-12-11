import assert from "node:assert/strict";
import { auditFreightMarginAndDetentionShield } from "./index.js";

// 1. Unbilled CheckPoint GPS detention leak (4.5h dwell, 2h free -> 2.5h @ $75/hr = $187.50)
const detLeak = auditFreightMarginAndDetentionShield({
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
assert.equal(detLeak.reconciliation_pill, "FLAG");
assert.equal(detLeak.auto_approve_held, false); // margin is 18.65% >= 12%
assert.deepEqual(detLeak.alert_codes, ["UNBILLED_DETENTION_LEAK"]);
assert.equal(detLeak.detention_audit.billable_detention_minutes, 150);
assert.equal(detLeak.detention_audit.recoverable_detention_revenue_usd, 187.5);
assert.equal(detLeak.projected_revenue_with_detention_usd, 2707.5);
assert.equal(detLeak.detention_proof_packet.applicable, true);
assert.equal(detLeak.detention_proof_packet.checklist.length, 6);

// 2. $0.01 placeholder billing trap + missing FSC -> CRITICAL auto-approve hold
const pennyTrap = auditFreightMarginAndDetentionShield({
  customer_linehaul: 0.01,
  customer_fsc: 0,
  customer_accessorials: 0,
  carrier_total_pay: 1650,
  office_margin_floor_pct: 12,
  fsc_required: true,
});
assert.equal(pennyTrap.reconciliation_pill, "FLAG");
assert.equal(pennyTrap.auto_approve_held, true);
assert.ok(pennyTrap.alert_codes.includes("ZERO_OR_PENNY_BILLING_TRAP"));
assert.ok(pennyTrap.alert_codes.includes("MARGIN_BELOW_FLOOR"));
assert.ok(pennyTrap.alert_codes.includes("MISSING_FSC"));

// 3. Below-floor margin trap triggering auto-approve hold (8.84% < 12%)
const belowFloor = auditFreightMarginAndDetentionShield({
  customer_linehaul: 1950,
  customer_fsc: 200,
  customer_accessorials: 0,
  carrier_total_pay: 1960,
  office_margin_floor_pct: 12,
  fsc_required: true,
  auto_approve_hold_enabled: true,
});
assert.equal(belowFloor.reconciliation_pill, "FLAG");
assert.equal(belowFloor.auto_approve_held, true);
assert.equal(belowFloor.gross_margin_usd, 190);
assert.equal(belowFloor.gross_margin_pct, 8.84);
assert.deepEqual(belowFloor.alert_codes, ["MARGIN_BELOW_FLOOR"]);

// 4. Clean CLEAR bill (healthy margin, FSC present, detention already billed)
const clean = auditFreightMarginAndDetentionShield({
  customer_linehaul: 2400,
  customer_fsc: 310,
  customer_accessorials: 150,
  carrier_total_pay: 2220,
  office_margin_floor_pct: 12,
  fsc_required: true,
  checkpoint_arrival_iso: "2026-12-08T10:00:00Z",
  checkpoint_departure_iso: "2026-12-08T13:30:00Z",
  free_time_hours: 2,
  detention_rate_per_hour: 75,
  detention_already_billed: true,
});
assert.equal(clean.reconciliation_pill, "CLEAR");
assert.equal(clean.auto_approve_held, false);
assert.equal(clean.alert_codes.length, 0);
assert.equal(clean.detention_audit.recoverable_detention_revenue_usd, 0);
assert.equal(clean.detention_proof_packet.checklist[4].status, "ALREADY_BILLED");

// 5. Validation errors (negative values & reversed timestamps)
assert.throws(
  () =>
    auditFreightMarginAndDetentionShield({
      customer_linehaul: -10,
      customer_fsc: 0,
      customer_accessorials: 0,
      carrier_total_pay: 500,
    }),
  RangeError
);
assert.throws(
  () =>
    auditFreightMarginAndDetentionShield({
      customer_linehaul: 1500,
      customer_fsc: 200,
      customer_accessorials: 0,
      carrier_total_pay: 1100,
      checkpoint_arrival_iso: "2026-12-08T14:00:00Z",
      checkpoint_departure_iso: "2026-12-08T11:00:00Z",
    }),
  RangeError
);

console.log("PASS: @exspeedite/freight-margin-detention-shield deterministic test suite (5/5 scenarios passed)");
