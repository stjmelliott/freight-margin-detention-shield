/**
 * @exspeedite/freight-margin-detention-shield v1.0.0
 * Deterministic Pre-Billing Margin Floor %, $0/$0.01/Missing-FSC Trap Detector,
 * CheckPoint GPS Arrival/Departure Detention Calculator & 1-Click Detention Proof Packet Builder.
 * Zero external dependencies. Matches EXSPEEDITE live MCP tool `audit_freight_margin_and_detention_shield`.
 * Homepage: https://exspeedite.com/quiet-board-exception-dispatch-ai
 * License: MIT
 */

function asFiniteNumber(val, name) {
  const num = Number(val);
  if (val === null || val === "" || !Number.isFinite(num)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
  return num;
}

function roundTo(val, digits = 2) {
  const factor = Math.pow(10, digits);
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

/**
 * Audit a freight load prior to customer invoicing and QuickBooks Online / Sage Intacct sync.
 *
 * @param {object} args
 * @param {number} args.customer_linehaul - Customer linehaul charge in USD.
 * @param {number} args.customer_fsc - Customer fuel surcharge (FSC) in USD.
 * @param {number} args.customer_accessorials - Other customer accessorials in USD.
 * @param {number} args.carrier_total_pay - Carrier or driver total haul cost in USD.
 * @param {number} [args.office_margin_floor_pct=12] - Per-office minimum acceptable gross margin %.
 * @param {boolean} [args.fsc_required=true] - Whether FSC is expected on this tariff/load.
 * @param {string} [args.checkpoint_arrival_iso] - CheckPoint GPS geofence arrival timestamp (ISO-8601).
 * @param {string} [args.checkpoint_departure_iso] - CheckPoint GPS geofence departure timestamp (ISO-8601).
 * @param {number} [args.free_time_hours=2] - Shipper contract free time in hours.
 * @param {number} [args.detention_rate_per_hour=75] - Detention billing rate ($/hr).
 * @param {boolean} [args.detention_already_billed=false] - True if detention has already been added to invoice.
 * @param {boolean} [args.auto_approve_hold_enabled=true] - Hold auto-approval when critical margin traps fire.
 * @returns {object} Deterministic pre-billing audit result, reconciliation_pill, alerts, and 6-step proof packet.
 */
export function auditFreightMarginAndDetentionShield(args = {}) {
  const customerLinehaul = asFiniteNumber(args.customer_linehaul, "customer_linehaul");
  const customerFsc = asFiniteNumber(args.customer_fsc, "customer_fsc");
  const customerAccessorials = asFiniteNumber(args.customer_accessorials, "customer_accessorials");
  const carrierTotalPay = asFiniteNumber(args.carrier_total_pay, "carrier_total_pay");
  const officeMarginFloorPct =
    args.office_margin_floor_pct !== undefined && args.office_margin_floor_pct !== null
      ? asFiniteNumber(args.office_margin_floor_pct, "office_margin_floor_pct")
      : 12;
  const fscRequired = args.fsc_required === undefined ? true : Boolean(args.fsc_required);
  const freeTimeHours =
    args.free_time_hours !== undefined && args.free_time_hours !== null
      ? asFiniteNumber(args.free_time_hours, "free_time_hours")
      : 2;
  const detentionRatePerHour =
    args.detention_rate_per_hour !== undefined && args.detention_rate_per_hour !== null
      ? asFiniteNumber(args.detention_rate_per_hour, "detention_rate_per_hour")
      : 75;
  const detentionAlreadyBilled =
    args.detention_already_billed === undefined ? false : Boolean(args.detention_already_billed);
  const autoApproveHoldEnabled =
    args.auto_approve_hold_enabled === undefined ? true : Boolean(args.auto_approve_hold_enabled);

  if (customerLinehaul < 0 || customerFsc < 0 || customerAccessorials < 0 || carrierTotalPay < 0) {
    throw new RangeError("Revenue and carrier pay amounts must be non-negative.");
  }
  if (officeMarginFloorPct < 0 || officeMarginFloorPct > 100) {
    throw new RangeError("office_margin_floor_pct must be between 0 and 100.");
  }
  if (freeTimeHours < 0 || detentionRatePerHour < 0) {
    throw new RangeError("free_time_hours and detention_rate_per_hour must be non-negative.");
  }

  const arrivalIso = typeof args.checkpoint_arrival_iso === "string" ? args.checkpoint_arrival_iso.trim() : "";
  const departureIso = typeof args.checkpoint_departure_iso === "string" ? args.checkpoint_departure_iso.trim() : "";
  if ((arrivalIso && !departureIso) || (!arrivalIso && departureIso)) {
    throw new Error("Provide both checkpoint_arrival_iso and checkpoint_departure_iso to audit CheckPoint detention.");
  }

  let detentionAudit = null;
  if (arrivalIso && departureIso) {
    const arrMs = Date.parse(arrivalIso);
    const depMs = Date.parse(departureIso);
    if (Number.isNaN(arrMs) || Number.isNaN(depMs)) {
      throw new Error("checkpoint_arrival_iso and checkpoint_departure_iso must be valid ISO-8601 timestamps.");
    }
    if (depMs < arrMs) {
      throw new RangeError("checkpoint_departure_iso must be greater than or equal to checkpoint_arrival_iso.");
    }
    const totalDwellMinutes = roundTo((depMs - arrMs) / 60000, 2);
    const freeTimeMinutes = roundTo(freeTimeHours * 60, 2);
    const billableDetentionMinutes = Math.max(0, roundTo(totalDwellMinutes - freeTimeMinutes, 2));
    const billableDetentionHours = roundTo(billableDetentionMinutes / 60, 4);
    const totalCalculatedDetentionUsd = roundTo((billableDetentionMinutes / 60) * detentionRatePerHour, 2);
    const recoverableDetentionRevenueUsd = detentionAlreadyBilled ? 0 : totalCalculatedDetentionUsd;

    detentionAudit = {
      checkpoint_arrival_iso: arrivalIso,
      checkpoint_departure_iso: departureIso,
      total_dwell_minutes: totalDwellMinutes,
      free_time_hours: freeTimeHours,
      free_time_minutes: freeTimeMinutes,
      billable_detention_minutes: billableDetentionMinutes,
      billable_detention_hours: billableDetentionHours,
      detention_rate_per_hour_usd: detentionRatePerHour,
      detention_already_billed: detentionAlreadyBilled,
      total_calculated_detention_usd: totalCalculatedDetentionUsd,
      recoverable_detention_revenue_usd: recoverableDetentionRevenueUsd,
    };
  }

  const customerTotalRevenueUsd = roundTo(customerLinehaul + customerFsc + customerAccessorials, 2);
  const grossMarginUsd = roundTo(customerTotalRevenueUsd - carrierTotalPay, 2);
  const grossMarginPct =
    customerTotalRevenueUsd > 0 ? roundTo((grossMarginUsd / customerTotalRevenueUsd) * 100, 2) : null;

  const alerts = [];

  const isZeroOrPennyTrap = customerTotalRevenueUsd <= 0.01 || customerLinehaul <= 0.01;
  if (isZeroOrPennyTrap) {
    alerts.push({
      code: "ZERO_OR_PENNY_BILLING_TRAP",
      severity: "CRITICAL",
      message: `Placeholder or missing revenue trap detected (linehaul $${customerLinehaul.toFixed(2)}, total customer billing $${customerTotalRevenueUsd.toFixed(2)}) prior to accounting sync.`,
    });
  }

  const isBelowMarginFloor =
    grossMarginPct === null || grossMarginPct < officeMarginFloorPct || grossMarginUsd < 0;
  if (isBelowMarginFloor) {
    const shortfallPct =
      grossMarginPct !== null ? roundTo(officeMarginFloorPct - grossMarginPct, 2) : officeMarginFloorPct;
    alerts.push({
      code: "MARGIN_BELOW_FLOOR",
      severity: grossMarginUsd < 0 || isZeroOrPennyTrap ? "CRITICAL" : "HIGH",
      message:
        grossMarginUsd < 0
          ? `Negative gross margin ($${grossMarginUsd.toFixed(2)}${grossMarginPct !== null ? ` / ${grossMarginPct}%` : ""}) violates office margin floor (${officeMarginFloorPct}%).`
          : `Gross margin (${grossMarginPct !== null ? `${grossMarginPct}%` : "N/A"}) is ${shortfallPct}% below office margin floor (${officeMarginFloorPct}%).`,
    });
  }

  if (fscRequired && customerFsc <= 0) {
    alerts.push({
      code: "MISSING_FSC",
      severity: "HIGH",
      message: "Fuel surcharge (FSC) is required on this load/tariff, but customer_fsc is $0.00.",
    });
  }

  if (detentionAudit && detentionAudit.billable_detention_minutes > 0 && !detentionAlreadyBilled) {
    alerts.push({
      code: "UNBILLED_DETENTION_LEAK",
      severity: "HIGH",
      message: `Unbilled CheckPoint GPS detention detected: ${detentionAudit.billable_detention_minutes} billable minutes (${detentionAudit.billable_detention_hours} hrs) past ${freeTimeHours}h free time = $${detentionAudit.recoverable_detention_revenue_usd.toFixed(2)} recoverable detention revenue.`,
    });
  }

  const alertCodes = alerts.map((a) => a.code);
  const reconciliationPill = alerts.length === 0 ? "CLEAR" : "FLAG";
  const hasCriticalMarginTrap =
    alertCodes.includes("ZERO_OR_PENNY_BILLING_TRAP") || alertCodes.includes("MARGIN_BELOW_FLOOR");
  const autoApproveHeld = Boolean(autoApproveHoldEnabled && hasCriticalMarginTrap);

  const recoverableDetentionUsd = detentionAudit ? detentionAudit.recoverable_detention_revenue_usd : 0;
  const projectedRevenueWithDetentionUsd = roundTo(customerTotalRevenueUsd + recoverableDetentionUsd, 2);
  const projectedMarginWithDetentionUsd = roundTo(projectedRevenueWithDetentionUsd - carrierTotalPay, 2);
  const projectedMarginPctWithDetention =
    projectedRevenueWithDetentionUsd > 0
      ? roundTo((projectedMarginWithDetentionUsd / projectedRevenueWithDetentionUsd) * 100, 2)
      : null;

  const detentionProofPacket = {
    applicable: Boolean(detentionAudit && detentionAudit.billable_detention_minutes > 0),
    action_label: "1-Click Draft Detention Proof Packet (human-reviewed — zero auto-send)",
    recoverable_detention_revenue_usd: recoverableDetentionUsd,
    checklist: [
      {
        step: 1,
        item: "CheckPoint App-Less GPS Geofence Arrival Timestamp",
        status: arrivalIso ? "VERIFIED" : "PENDING_TIMESTAMP",
        value: arrivalIso || "Supply checkpoint_arrival_iso from CheckPoint geofence log",
      },
      {
        step: 2,
        item: "CheckPoint App-Less GPS Geofence Departure Timestamp",
        status: departureIso ? "VERIFIED" : "PENDING_TIMESTAMP",
        value: departureIso || "Supply checkpoint_departure_iso from CheckPoint geofence log",
      },
      {
        step: 3,
        item: "Contract Free-Time & Billable Over-Time Math",
        status: detentionAudit ? "CALCULATED" : "NOT_EVALUATED",
        value: detentionAudit
          ? `${detentionAudit.total_dwell_minutes} min total dwell - ${detentionAudit.free_time_minutes} min free time = ${detentionAudit.billable_detention_minutes} billable min (${detentionAudit.billable_detention_hours} hrs)`
          : `Contract free time: ${freeTimeHours} hrs @ $${detentionRatePerHour}/hr`,
      },
      {
        step: 4,
        item: "POD Vision QA Handwritten In/Out Time Cross-Check",
        status: "ATTACH_FROM_LOAD_IMAGING",
        value: "Cross-check signed BOL/POD handwritten arrival & departure times via EXSPEEDITE POD Vision QA",
      },
      {
        step: 5,
        item: "Detention Accessorial Line & Customer Draft Email",
        status:
          detentionAudit && detentionAudit.billable_detention_minutes > 0 && !detentionAlreadyBilled
            ? "READY_TO_STAGE_DRAFT"
            : detentionAlreadyBilled
              ? "ALREADY_BILLED"
              : "NO_BILLABLE_DETENTION",
        value: `$${recoverableDetentionUsd.toFixed(2)} recoverable at $${detentionRatePerHour.toFixed(2)}/hr`,
      },
      {
        step: 6,
        item: "Pre-Sync Accounting Reconciliation Guard",
        status: autoApproveHeld ? "HELD_FOR_HUMAN_APPROVAL" : reconciliationPill,
        value: "QuickBooks Online REST / Sage Intacct sync gated until billing reviewer clears flagged pills",
      },
    ],
  };

  return {
    tool: "audit_freight_margin_and_detention_shield",
    reconciliation_pill: reconciliationPill,
    auto_approve_held: autoApproveHeld,
    customer_total_revenue_usd: customerTotalRevenueUsd,
    carrier_total_pay_usd: carrierTotalPay,
    gross_margin_usd: grossMarginUsd,
    gross_margin_pct: grossMarginPct,
    office_margin_floor_pct: officeMarginFloorPct,
    projected_revenue_with_detention_usd: projectedRevenueWithDetentionUsd,
    projected_margin_with_detention_usd: projectedMarginWithDetentionUsd,
    projected_margin_pct_with_detention: projectedMarginPctWithDetention,
    alert_codes: alertCodes,
    alerts,
    detention_audit: detentionAudit,
    detention_proof_packet: detentionProofPacket,
    reference_url: "https://exspeedite.com/quiet-board-exception-dispatch-ai",
  };
}

export default auditFreightMarginAndDetentionShield;
