import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyExternalProfile } from "../src/profiles.js";

const fixture = { rail:"session", effectiveFlops:"3700000000", settledGn:"3", escrowRaw:"5",
  rateNumeratorRaw:"2", rateDenominator:"1", estimatedMinerVoucherRaw:"5" };

test("voucher arithmetic checks whole settled Gn and caps the supplied rate by the escrow", () => {
  const report = verifyExternalProfile("testnet-voucher-arithmetic", fixture);
  assert.equal(report.result, "PASS");
  assert.equal(report.checks.some(c => c.details?.officialPriceVerified === true), false);
});

test("voucher arithmetic detects rounding, free work, wire overflows and noncanonical amounts", () => {
  for (const input of [{...fixture,settledGn:"4"}, {...fixture,escrowRaw:"0"},
    {...fixture,rail:"direct",effectiveFlops:((1n<<64n)*1_000_000_000n).toString(),settledGn:(1n<<64n).toString()},
    {...fixture,escrowRaw:"05"}, {...fixture,rateDenominator:"0"}]) {
    assert.equal(verifyExternalProfile("testnet-voucher-arithmetic", input).result,"FAIL");
  }
});
