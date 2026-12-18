# Writing Reusable SQL Queries for Net Revenue Retention and Cohorts (Viết truy vấn SQL tái sử dụng cho Net Revenue Retention và Cohort)

> **Category / Danh mục:** Data Analytics & Spreadsheets | **Repository:** `vbc-official/dat-sql-cohort-revenue-queries` | **License:** MIT

- **EN:** Authors clean, dialect-aware SQL queries using CTEs and window functions to compute SaaS Net Revenue Retention (NRR), Gross Revenue Retention (GRR), MRR waterfalls, and cohort LTV.
- **VI:** **Viết truy vấn SQL tái sử dụng cho Net Revenue Retention và Cohort** - Xây dựng truy vấn SQL chuẩn theo từng hệ quản trị bằng CTE và hàm cửa sổ để tính tỷ lệ giữ chân doanh thu ròng (NRR), doanh thu gộp (GRR), thác nước MRR và LTV theo cohort.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Writing Reusable SQL Queries for Net Revenue Retention and Cohorts** (**Viết truy vấn SQL tái sử dụng cho Net Revenue Retention và Cohort**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Building SQL models for SaaS MRR bridges (New, Expansion, Contraction, Churn) and NRR/GRR.
- Writing reusable cohort revenue or cumulative LTV queries in Postgres, Snowflake, BigQuery, or DuckDB.
- Debugging discrepancies between finance ARR spreadsheets and warehouse SQL queries.

**Sample Prompts (EN / VI):**
- *"Use `dat-sql-cohort-revenue-queries` to execute Writing Reusable SQL Queries for Net Revenue Retention and Cohorts for my current project."*
- *"Áp dụng skill `dat-sql-cohort-revenue-queries` (Viết truy vấn SQL tái sử dụng cho Net Revenue Retention và Cohort) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Writing Reusable SQL Queries for Net Revenue Retention and Cohorts."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Generate a complete spine of (customer_id, month) from cohort_month to current_month so churned months appear as $0 rather than missing rows.
- Classify every customer-month MRR change into exactly one mutually exclusive bucket: New, Expansion, Contraction, Retained, or Churned.
- Separate SQL into readable, single-purpose CTEs with explicit comments on dialect-specific date functions.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **SQL Dialect** | Postgres, Snowflake, BigQuery, DuckDB, or Redshift. |
| **Subscription/Invoice Table** | Table name and columns (customer_id, period_date, mrr_amount, status). |
| **Granularity** | Monthly (MRR) or annual (ARR) cohort and waterfall cadence. |
| **Target Metrics** | NRR, GRR, MRR bridge, or cumulative cohort LTV. |

**Sample JSON Payload (`input.json`):**
```json
{
  "SQL Dialect": "<Postgres, Snowflake, BigQuery, DuckDB, or Redshi>",
  "Subscription/Invoice Table": "<Table name and columns (customer_id, period_date>",
  "Granularity": "<Monthly (MRR) or annual (ARR) cohort and waterfa>",
  "Target Metrics": "<NRR, GRR, MRR bridge, or cumulative cohort LTV.>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Normalize Monthly Customer MRR
  - Aggregate line-item invoices or active subscription snapshots to one row per (customer_id, active_month) with total MRR.
  - Identify each customer's first_paid_month as their immutable cohort_month.

### Step 2: Build Customer-Month Date Spine
  - Cross-join each customer (from cohort_month onward) with a calendar month spine up to the reporting cutoff.
  - Left-join monthly MRR and coalesce missing months to 0 so churned customers remain in the cohort denominator.

### Step 3: Compute Prior-Month MRR and Waterfall Movements
  - Use LAG(mrr, 1) OVER (PARTITION BY customer_id ORDER BY month) to get prev_mrr.
  - Compute movement buckets: New (prev=0, curr>0 in cohort month), Expansion (curr > prev > 0), Contraction (0 < curr < prev), Churn (prev > 0, curr = 0), Reactivation.

### Step 4: Calculate Cohort NRR and GRR
  - Join each (cohort_month, month) with the cohort's Period-0 starting MRR.
  - Compute Cohort NRR = SUM(curr_mrr) / SUM(cohort_start_mrr) and Rolling 12M NRR across existing customers.

### Step 5: Verify Waterfall Reconciliation
  - Include a validation query asserting Starting_MRR + New + Expansion + Reactivation - Contraction - Churn == Ending_MRR.
  - Format SQL with clear CTE names and inline dialect notes.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Net Revenue Retention (NRR) = (Starting_MRR + Expansion - Contraction - Churn) / Starting_MRR.
- Gross Revenue Retention (GRR) = (Starting_MRR - Contraction - Churn) / Starting_MRR (always <= 100%).
- Waterfall Balance Check: Ending_MRR - Starting_MRR == New + Expansion + Reactivation - Contraction - Churn.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Omitting churned customers from the SQL result because they have no rows in later months, inflating NRR above reality.
- [!] Double-counting upgrades when multiple invoices fall in the same calendar month.
- [!] Mixing seat-level and account-level IDs in the PARTITION BY clause.

### Verification Checklist
- [ ] Clean, CTE-structured SQL query tailored to the target SQL dialect.
- [ ] Date-spine logic ensuring churned customers stay in cohort denominators.
- [ ] MRR waterfall reconciliation check confirming zero unexplained variance.
- [ ] Sample output schema explaining each column.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dat-sql-cohort-revenue-queries.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dat-sql-cohort-revenue-queries` (Windows) or `~/.gemini/config/plugins/dat-sql-cohort-revenue-queries` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dat-sql-cohort-revenue-queries/` into `.agents/skills/dat-sql-cohort-revenue-queries` or `.claude/skills/dat-sql-cohort-revenue-queries`.

### Repository Layout / Cấu trúc tệp
```text
dat-sql-cohort-revenue-queries/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dat-sql-cohort-revenue-queries/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
