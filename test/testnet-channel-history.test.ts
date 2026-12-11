import assert from "node:assert/strict";
import test from "node:test";
import {verifyExternalProfile} from "../src/profiles.js";

const hash=(n:string)=>"0x"+n.repeat(64);
const fee={blockHash:hash("1"),index:3,amountRaw:"7"};
const capture={schema:"flop.finalized-testnet-channel-history/v1",
  genesis:"0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800",height:40,hash:hash("9"),
  coverage:{indexDiscovered:2,settled:1,refunded:1,unverified:0},totals:{escrowRaw:"30",minerPaidRaw:"12",
    refundRaw:"10",validatorFeeRaw:"5",auditFeeRaw:"3",burnedRaw:"0",walletOpeningAndTerminalFeeRaw:"7",settledGn:"9",unallocatedRaw:"0"},
  rows:[{channel:hash("2"),openBlock:10,terminalBlock:30,status:"SETTLED",escrowRaw:"20",minerPaidRaw:"12",settledGn:"9",
    validatorFeeRaw:"5",auditFeeRaw:"3",burnedRaw:"0",unallocatedRaw:"0",walletFeeClaims:[fee],ref:{openHash:hash("1"),terminalHash:hash("3")}},
    {channel:hash("4"),openBlock:10,terminalBlock:31,status:"REFUNDED",escrowRaw:"10",refundRaw:"10",unallocatedRaw:"0",
      walletFeeClaims:[fee],ref:{openHash:hash("1"),terminalHash:hash("5")}}]};

test("history accounting deduplicates the same finalized extrinsic fee across channels",()=>{
  const result=verifyExternalProfile("testnet-channel-history",capture);
  assert.equal(result.result,"PASS");
  assert.ok(result.checks.some(row=>row.details?.finalityIndependentlyVerified===false));
});

test("coverage, asset conservation and conflicting fees are independent checks",()=>{
  for(const wrong of [
    {...capture,coverage:{...capture.coverage,refunded:0}},
    {...capture,totals:{...capture.totals,walletOpeningAndTerminalFeeRaw:"14"}},
    {...capture,rows:[capture.rows[0],{...capture.rows[1],channel:hash("2")}]},
    {...capture,rows:[capture.rows[0],{...capture.rows[1],refundRaw:"9"}]},
    {...capture,rows:[capture.rows[0],{...capture.rows[1],walletFeeClaims:[{...fee,amountRaw:"8"}]}]},
  ]) assert.equal(verifyExternalProfile("testnet-channel-history",wrong).result,"FAIL");
  const partial={...capture,rows:[capture.rows[0],{...capture.rows[1],walletFeeClaims:undefined}]};
  assert.equal(verifyExternalProfile("testnet-channel-history",partial).result,"PARTIAL");
});
