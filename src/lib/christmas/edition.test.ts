import test from "node:test";
import assert from "node:assert/strict";
import { applyChristmasCommand, getEligiblePeople, getFundingAnomalies, normalizeEdition, planPersonRemoval, applyPersonRemoval } from "./edition";
import { buildChristmasSettlement } from "./settlement";
import { parseChristmasBackup, serializeChristmasBackup } from "./backup";
import type { ChristmasEdition } from "./types";

function fixture(): ChristmasEdition {
  return { year: 2026, people: [{id:"p",name:"Papa"},{id:"l",name:"Léa"},{id:"n",name:"Noé"}], recipients: [
    {personId:"l", pledges:[{personId:"p",cents:4000}], overrunShares:[], purchases:[{id:"a",label:"Livre",payments:[{personId:"l",cents:3000}]}],delivery:{method:"envelope",paidById:"p"}},
    {personId:"n", pledges:[{personId:"p",cents:4000},{personId:"l",cents:2000}], overrunShares:[], purchases:[{id:"b",label:"Jeu",payments:[{personId:"p",cents:3000},{personId:"l",cents:2000}]},{id:"c",label:"Carte",payments:[{personId:"l",cents:500}]}],delivery:{method:"transfer",paidById:"l"}}
  ] };
}

test("roles exclude self financing, preserve buyer self and stable identifiers", () => {
 const e=fixture();
 assert.deepEqual(getEligiblePeople(e,"pledge","l").map(p=>p.id),["n"]);
 assert.deepEqual(getEligiblePeople(e,"buyer","l").map(p=>p.id),["p","l","n"]);
 assert.deepEqual(getEligiblePeople(e,"buyer","missing"),[]);
 assert.deepEqual(getEligiblePeople(e,"overrun","l"),[]);
 assert.equal(applyChristmasCommand(e,{type:"set-pledge",recipientId:"l",personId:"l",cents:10}).ok,false);
 assert.equal(applyChristmasCommand(e,{type:"set-overrun",recipientId:"l",personId:"l",cents:10}).ok,false);
 const renamed=applyChristmasCommand(e,{type:"rename-person",personId:"l",name:"Papa"});
 assert.equal(renamed.ok,true);
 if(renamed.ok) assert.equal(renamed.edition.people[1].id,"l");
 assert.equal(applyChristmasCommand(e,{type:"add-recipient",personId:"l"}).ok,false);
});

test("historical anomalies survive, block only own edition and are removed explicitly", () => {
 const e=fixture(); e.recipients[0].pledges.push({personId:"l",cents:100}); e.recipients[0].overrunShares.push({personId:"l",cents:200});
 assert.equal(getFundingAnomalies(e).length,2);
 assert.deepEqual(parseChristmasBackup(serializeChristmasBackup([e]))[0],e);
 assert.equal(buildChristmasSettlement(e).status,"pending");
 assert.equal(buildChristmasSettlement({...e,recipients:[]}).status,"ready");
 assert.equal(applyChristmasCommand(e,{type:"set-pledge",recipientId:"l",personId:"l",cents:101}).ok,false);
 assert.equal(applyChristmasCommand(e,{type:"set-pledge",recipientId:"l",personId:"l",cents:100}).ok,false);
 const rename=applyChristmasCommand(e,{type:"rename-person",personId:"p",name:"Père"});
 assert.equal(rename.ok,true);
 const first=applyChristmasCommand(e,{type:"remove-anomaly",recipientId:"l",kind:"pledge"});
 assert.equal(first.ok,true);
 if(first.ok) {
  assert.equal(getFundingAnomalies(first.edition).length,1);
  assert.equal(buildChristmasSettlement(first.edition).status,"pending");
 }
});

test("dormant delivery is normalized without modifying source, and never resurrects", () => {
 const e=fixture(); e.recipients[0].pledges[0].cents=2000;
 const n=normalizeEdition(e);
 assert.equal(e.recipients[0].delivery?.paidById,"p");
 assert.equal(n.recipients[0].delivery,null);
 const changed=applyChristmasCommand(n,{type:"set-pledge",recipientId:"l",personId:"p",cents:4000});
 assert.equal(changed.ok,true);
 if(changed.ok) assert.equal(changed.edition.recipients[0].delivery,null);
});

test("person removal plans whole fiche, shared and sole purchases, delivery and totals atomically", () => {
 const e=fixture(); const plan=planPersonRemoval(e,"l");
 assert.equal(plan.ok,true);
 if(!plan.ok) return;
 assert.equal(plan.impact.removedRecipientId,"l");
 assert.equal(plan.impact.affected.length,1);
 assert.equal(plan.impact.affected[0].removedPurchaseCents,2500);
 assert.equal(plan.impact.affected[0].removedPledgeCents,2000);
 assert.equal(plan.impact.affected[0].deliveryRemoved,true);
 const result=applyPersonRemoval(e,plan);
 assert.equal(result.ok,true);
 if(result.ok) {
  assert.deepEqual(result.edition.recipients[0].purchases,[{id:"b",label:"Jeu",payments:[{personId:"p",cents:3000}]}]);
  assert.equal(result.edition.recipients[0].delivery,null);
  assert.equal(e.people.length,3);
  assert.equal(applyPersonRemoval({...e,year:2027},plan).ok,false);
 }
});

test("the removal preview clears delivery when another person's withdrawal consumes the remainder", () => {
  const edition = fixture();
  edition.recipients[0].pledges = [{ personId: "n", cents: 1000 }, { personId: "p", cents: 3000 }];
  const plan = planPersonRemoval(edition, "n");
  assert.ok(plan.ok);
  const [impact] = plan.impact.affected;
  assert.equal(impact.before.remainderCents, 1000);
  assert.equal(impact.after.remainderCents, 0);
  assert.equal(impact.deliveryRemoved, true);
  assert.equal(plan.edition.recipients[0].delivery, null);
  assert.equal(edition.recipients[0].delivery?.paidById, "p");
});

test("historical single-buyer backups migrate without losing self funding", () => {
 const e=fixture();
 e.recipients[0].pledges.push({personId:"l",cents:100});
 const legacy={...e,recipients:[{...e.recipients[0],purchases:[{id:"a",label:"Livre",paidById:"l",cents:3000}]}]};
 const parsed=parseChristmasBackup(JSON.stringify({format:"expense-planner/christmas",version:1,editions:[legacy]}));
 assert.equal(getFundingAnomalies(parsed[0])[0].cents,100);
 assert.deepEqual(parsed[0].recipients[0].purchases[0].payments,[{personId:"l",cents:3000}]);
});

test("overrun rows persist for review and new rows require an overrun", () => {
 const e=fixture();
 e.recipients[0].overrunShares=[{personId:"n",cents:500}];
 const changed=applyChristmasCommand(e,{type:"set-pledge",recipientId:"l",personId:"p",cents:2000});
 assert.equal(changed.ok,true);
 if(!changed.ok) return;
 assert.equal(changed.edition.recipients[0].overrunShares[0].cents,500);
 assert.equal(buildChristmasSettlement(changed.edition).status,"pending");
 assert.equal(applyChristmasCommand(e,{type:"set-overrun",recipientId:"l",personId:"p",cents:1}).ok,false);
 assert.equal(applyChristmasCommand(changed.edition,{type:"set-overrun",recipientId:"l",personId:"n",cents:0}).ok,true);
});

test("validates purchase payments and limits without mutating original", () => {
 const e=fixture(); const original=structuredClone(e);
 assert.equal(applyChristmasCommand(e,{type:"set-purchase",recipientId:"l",purchase:{id:"z",label:"Livre",payments:[{personId:"l",cents:1},{personId:"l",cents:1}]}}).ok,false);
 assert.equal(applyChristmasCommand(e,{type:"set-pledge",recipientId:"l",personId:"p",cents:Number.MAX_SAFE_INTEGER}).ok,false);
 assert.deepEqual(e,original);
});
