#!/usr/bin/env python3
"""Python runner and input validator for dat-sql-cohort-revenue-queries."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
