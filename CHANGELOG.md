# Changelog

## 1.0.1 - 2027-01-02
- Fixed unclickable backticked `$9`/`$49`/`/claim` README links and added above-the-fold CTA bar separating Browser Free Score (`$9 72h web pass option`) from Hosted MCP passes (excludes `eu-trade-api.tryouraitools.com`).
- Added once-per-session non-blocking post-scan toast buttons (`Browser Free Score`, `$9 Solo (30d)`, `$49 Team (90d)`) and `stderr`-only CLI footer (JSON stdout unchanged).

## 1.0.0 - 2026-12-29
- Initial release: zero-upload local WGS84 GeoJSON polygon linter aligned with EU EUDR TRACES NT geometry checks (`>=6` decimal precision, ring closure, right-hand winding, bowtie self-intersection, zero-area guard) plus SARIF 2.1.0 export.
