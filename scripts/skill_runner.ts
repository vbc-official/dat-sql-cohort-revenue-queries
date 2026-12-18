import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
