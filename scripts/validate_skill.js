#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "219",
  "slug": "dat-sql-cohort-revenue-queries",
  "title": "Writing Reusable SQL Queries for Net Revenue Retention and Cohorts",
  "description": "Authors clean, dialect-aware SQL queries using CTEs and window functions to compute SaaS Net Revenue Retention (NRR), Gross Revenue Retention (GRR), MRR waterfalls, and cohort LTV.",
  "category": "Data Analytics & Spreadsheets",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "SQL Dialect",
      "detail": "Postgres, Snowflake, BigQuery, DuckDB, or Redshift."
    },
    {
      "field": "Subscription/Invoice Table",
      "detail": "Table name and columns (customer_id, period_date, mrr_amount, status)."
    },
    {
      "field": "Granularity",
      "detail": "Monthly (MRR) or annual (ARR) cohort and waterfall cadence."
    },
    {
      "field": "Target Metrics",
      "detail": "NRR, GRR, MRR bridge, or cumulative cohort LTV."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Normalize Monthly Customer MRR",
      "actions": [
        "Aggregate line-item invoices or active subscription snapshots to one row per (customer_id, active_month) with total MRR.",
        "Identify each customer's first_paid_month as their immutable cohort_month."
      ]
    },
    {
      "stepTitle": "Build Customer-Month Date Spine",
      "actions": [
        "Cross-join each customer (from cohort_month onward) with a calendar month spine up to the reporting cutoff.",
        "Left-join monthly MRR and coalesce missing months to 0 so churned customers remain in the cohort denominator."
      ]
    },
    {
      "stepTitle": "Compute Prior-Month MRR and Waterfall Movements",
      "actions": [
        "Use LAG(mrr, 1) OVER (PARTITION BY customer_id ORDER BY month) to get prev_mrr.",
        "Compute movement buckets: New (prev=0, curr>0 in cohort month), Expansion (curr > prev > 0), Contraction (0 < curr < prev), Churn (prev > 0, curr = 0), Reactivation."
      ]
    },
    {
      "stepTitle": "Calculate Cohort NRR and GRR",
      "actions": [
        "Join each (cohort_month, month) with the cohort's Period-0 starting MRR.",
        "Compute Cohort NRR = SUM(curr_mrr) / SUM(cohort_start_mrr) and Rolling 12M NRR across existing customers."
      ]
    },
    {
      "stepTitle": "Verify Waterfall Reconciliation",
      "actions": [
        "Include a validation query asserting Starting_MRR + New + Expansion + Reactivation - Contraction - Churn == Ending_MRR.",
        "Format SQL with clear CTE names and inline dialect notes."
      ]
    }
  ],
  "rules": [
    "Net Revenue Retention (NRR) = (Starting_MRR + Expansion - Contraction - Churn) / Starting_MRR.",
    "Gross Revenue Retention (GRR) = (Starting_MRR - Contraction - Churn) / Starting_MRR (always <= 100%).",
    "Waterfall Balance Check: Ending_MRR - Starting_MRR == New + Expansion + Reactivation - Contraction - Churn."
  ],
  "pitfalls": [
    "Omitting churned customers from the SQL result because they have no rows in later months, inflating NRR above reality.",
    "Double-counting upgrades when multiple invoices fall in the same calendar month.",
    "Mixing seat-level and account-level IDs in the PARTITION BY clause."
  ],
  "checklist": [
    "Clean, CTE-structured SQL query tailored to the target SQL dialect.",
    "Date-spine logic ensuring churned customers stay in cohort denominators.",
    "MRR waterfall reconciliation check confirming zero unexplained variance.",
    "Sample output schema explaining each column."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
