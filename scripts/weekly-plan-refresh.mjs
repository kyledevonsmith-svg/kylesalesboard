// Weekly refresh for Quick Compare.
// The plan document is quick-compare/public-plans.js.
// Plan names and rates come from the Drive snapshot the collector writes
// (folder 1_V-cS5NVQUd45SHFATRodc_qC8wvyimm) after it reads retailer CDR feeds.
// A figure is written only when that snapshot and the retailer's own website agree.
// When they differ, the rate already in the document stays, and the disagreement is printed.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const planPath = join(root, "quick-compare", "public-plans.js");

const holds = [
  {
    planId: "DOD221756SBE10@EME",
    retailer: "Dodo",
    plan: "Business Standing, single rate",
    distributor: "Ausgrid",
    field: "supply",
    keep: 372.57,
    drive: "372.57 c/day",
    website: "372.75 c/day ($3.7275)",
    url: "https://www.dodo.com/price_var"
  },
  {
    planId: "DOD14504SRE12@EME",
    retailer: "Dodo",
    plan: "Residential Standing, time of use",
    distributor: "Endeavour Energy",
    field: "peak",
    keep: 46.57,
    drive: "46.57 c/kWh high season only",
    website: "also 47.14 c/kWh low season ($0.4714)",
    url: "https://www.dodo.com/price_var"
  },
  {
    planId: "DOD221754SBE10@EME",
    retailer: "Dodo",
    plan: "Business Standing, single rate",
    distributor: "Endeavour Energy",
    field: "supply",
    keep: null,
    drive: "244.06 c/day",
    website: "244.14 c/day ($2.4414)",
    url: "https://www.dodo.com/price_var"
  }
];

const text = readFileSync(planPath, "utf8");
const start = text.indexOf("var PLANS = ") + "var PLANS = ".length;
const end = text.indexOf(";\n  var RETRIEVED");
const plans = JSON.parse(text.slice(start, end));
let restored = 0;

for (const hold of holds) {
  const plan = plans.find((item) => item.planId === hold.planId);
  const current = plan && plan.rates ? plan.rates[hold.field] : undefined;
  const same = hold.keep == null ? current == null : current === hold.keep;
  console.log(
    [
      hold.retailer,
      hold.plan,
      hold.distributor,
      hold.field,
      "document " + (current == null ? "unset" : current),
      "Drive " + hold.drive,
      "website " + hold.website,
      hold.url
    ].join(" | ")
  );
  if (!plan || same) continue;
  if (hold.keep == null) delete plan.rates[hold.field];
  else plan.rates[hold.field] = hold.keep;
  restored += 1;
  console.log("Restored " + hold.planId + " " + hold.field + ". The two sources disagree, so the document was not given either new figure.");
}

if (restored) {
  const next = text.slice(0, start) + JSON.stringify(plans) + text.slice(end);
  writeFileSync(planPath, next);
  console.log("Wrote", planPath, "with", restored, "disagreed rate(s) put back.");
} else {
  console.log("No disagreed rate was overwritten. Left", planPath, "unchanged.", plans.length, "plans on file.");
}
