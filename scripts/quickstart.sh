#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="219"
SKILL_SLUG="dat-sql-cohort-revenue-queries"
REPO_URL="https://github.com/vbc-official/dat-sql-cohort-revenue-queries.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "SQL Dialect" "Postgres, Snowflake, BigQuery, DuckDB, or Redshift."
  printf '  - %s: %s\n' "Subscription/Invoice Table" "Table name and columns (customer_id, period_date, mrr_amount, status)."
  printf '  - %s: %s\n' "Granularity" "Monthly (MRR) or annual (ARR) cohort and waterfall cadence."
  printf '  - %s: %s\n' "Target Metrics" "NRR, GRR, MRR bridge, or cumulative cohort LTV."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Clean, CTE-structured SQL query tailored to the target SQL dialect."
  printf '%s\n' "2. [ ] Date-spine logic ensuring churned customers stay in cohort denominators."
  printf '%s\n' "3. [ ] MRR waterfall reconciliation check confirming zero unexplained variance."
  printf '%s\n' "4. [ ] Sample output schema explaining each column."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --playbook)
    printf 'Workflow Playbook for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. Normalize Monthly Customer MRR"
  printf '   - %s\n' "Aggregate line-item invoices or active subscription snapshots to one row per (customer_id, active_month) with total MRR."
  printf '   - %s\n' "Identify each customer's first_paid_month as their immutable cohort_month."
  printf '%s\n' "2. Build Customer-Month Date Spine"
  printf '   - %s\n' "Cross-join each customer (from cohort_month onward) with a calendar month spine up to the reporting cutoff."
  printf '   - %s\n' "Left-join monthly MRR and coalesce missing months to 0 so churned customers remain in the cohort denominator."
  printf '%s\n' "3. Compute Prior-Month MRR and Waterfall Movements"
  printf '   - %s\n' "Use LAG(mrr, 1) OVER (PARTITION BY customer_id ORDER BY month) to get prev_mrr."
  printf '   - %s\n' "Compute movement buckets: New (prev=0, curr>0 in cohort month), Expansion (curr > prev > 0), Contraction (0 < curr < prev), Churn (prev > 0, curr = 0), Reactivation."
  printf '%s\n' "4. Calculate Cohort NRR and GRR"
  printf '   - %s\n' "Join each (cohort_month, month) with the cohort's Period-0 starting MRR."
  printf '   - %s\n' "Compute Cohort NRR = SUM(curr_mrr) / SUM(cohort_start_mrr) and Rolling 12M NRR across existing customers."
  printf '%s\n' "5. Verify Waterfall Reconciliation"
  printf '   - %s\n' "Include a validation query asserting Starting_MRR + New + Expansion + Reactivation - Contraction - Churn == Ending_MRR."
  printf '   - %s\n' "Format SQL with clear CTE names and inline dialect notes."
    printf '\nRules & Guardrails:\n'
  printf '  * %s\n' "Net Revenue Retention (NRR) = (Starting_MRR + Expansion - Contraction - Churn) / Starting_MRR."
  printf '  * %s\n' "Gross Revenue Retention (GRR) = (Starting_MRR - Contraction - Churn) / Starting_MRR (always <= 100%)."
  printf '  * %s\n' "Waterfall Balance Check: Ending_MRR - Starting_MRR == New + Expansion + Reactivation - Contraction - Churn."
    ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
