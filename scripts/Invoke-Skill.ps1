<#
.SYNOPSIS
PowerShell runner for standalone skill repository dat-sql-cohort-revenue-queries.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dat-sql-cohort-revenue-queries'
)

$ErrorActionPreference = 'Stop'
$SkillId = '219'
$SkillSlug = 'dat-sql-cohort-revenue-queries'
$RepoUrl = 'https://github.com/vbc-official/dat-sql-cohort-revenue-queries.git'

$RequiredInputs = @(
    @{ Field = 'SQL Dialect'; Detail = 'Postgres, Snowflake, BigQuery, DuckDB, or Redshift.' },
    @{ Field = 'Subscription/Invoice Table'; Detail = 'Table name and columns (customer_id, period_date, mrr_amount, status).' },
    @{ Field = 'Granularity'; Detail = 'Monthly (MRR) or annual (ARR) cohort and waterfall cadence.' },
    @{ Field = 'Target Metrics'; Detail = 'NRR, GRR, MRR bridge, or cumulative cohort LTV.' }
)
$Checklist = @(
    'Clean, CTE-structured SQL query tailored to the target SQL dialect.',
    'Date-spine logic ensuring churned customers stay in cohort denominators.',
    'MRR waterfall reconciliation check confirming zero unexplained variance.',
    'Sample output schema explaining each column.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Writing Reusable SQL Queries for Net Revenue Retention and Cohorts'
            Category = 'Data Analytics & Spreadsheets'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
