# EU EUDR GeoJSON Polygon Linter (TRACES NT)

> **Free Local Preflight** (coordinates stay on disk) | **[Free Browser Score + $9 72h Web Pass](https://tryouraitools.com/tools/eu-eudr-geojson-validator/?utm_source=github&utm_medium=readme_top&utm_campaign=eu_eudr_2027)** | **[$9 30d Hosted MCP Solo (1,000 calls)](https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx)** · **[$49 90d Team Pass (5 devs, 15,000 calls)](https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce)** (one-time, zero auto-renew, shared across 5 Track B gateways; excludes `eu-trade-api.tryouraitools.com`) · **[Claim API Key](https://einvoice-api.tryouraitools.com/claim)**

![EU EUDR GeoJSON Polygon Linter banner](media/banner.png)

**[Install from Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=flyinghippo.eu-eudr-geojson-linter)** · Quick Open: `ext install flyinghippo.eu-eudr-geojson-linter`

```bash
code --install-extension flyinghippo.eu-eudr-geojson-linter
```



Validate **EU Deforestation Regulation (EUDR)** WGS84 `.geojson` / `.json` plot polygons locally inside VS Code before uploading to TRACES NT. Zero coordinates or supplier files leave your machine.

## Local Rules ($0, Zero Upload)
- `EUDR_PRECISION_BELOW_6_DECIMALS`: flags coordinates with fewer than 6 decimal places.
- `EUDR_POLYGON_SELF_INTERSECTION`: detects crossing / bowtie segments rejected by TRACES NT.
- `EUDR_POLYGON_RING_NOT_CLOSED`: verifies first vertex equals last vertex.
- `EUDR_OUT_OF_WGS84_BOUNDS`: catches swapped `[lat, lon]` coordinates outside `[-180..180, -90..90]`.
- `EUDR_RIGHT_HAND_RULE_VIOLATION` / `EUDR_HOLE_WINDING_VIOLATION`: checks RFC 7946 CCW exterior and CW hole winding.
- `EUDR_DEGENERATE_ZERO_AREA_POLYGON`: flags zero-area degenerate rings.
- Exports SARIF 2.1.0 locally for CI pull-request gates.

## Optional Companion Web Tool & Hosted MCP Passes
- **Web Validator (`2 free calls/day per IP`)**: [tryouraitools.com/tools/eu-eudr-geojson-validator/](https://tryouraitools.com/tools/eu-eudr-geojson-validator/?utm_source=github&utm_medium=readme&utm_campaign=eu_eudr_2027)
- **30-Day Solo Pass (`$9` one-time, 1,000 checks, zero auto-renew)**: [Get $9 30d Solo Pass](https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx)
- **90-Day Team Pass (`$49` one-time, up to 5 devs, 15,000 shared checks, zero auto-renew)**: [Get $49 90d Team Pass](https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce)
- **Key Claim & `mcp.json`**: [einvoice-api.tryouraitools.com/claim](https://einvoice-api.tryouraitools.com/claim) (shared across 5 Track B KV gateways; excludes `eu-trade-api.tryouraitools.com`)

> Technical GeoJSON geometry preflight only; not legal advice or TRACES NT certification.

## Feedback & Reviews

Found a real issue caught before CI/prod? Please [leave a quick review on VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=flyinghippo.eu-eudr-geojson-linter&ssr=false#review-details) (or open a GitHub issue) so we can prioritize new checks.
