'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');
const rules = require('./eudrRules');

const SOLO_PASS_9_URL = 'https://www.creem.io/product/prod_34dKCEf27Tx4xWTisGufUx';
const TEAM_PASS_49_URL = 'https://www.creem.io/product/prod_1CENIyBiLdpYRZkObnGTce';
const CLAIM_URL = 'https://einvoice-api.tryouraitools.com/claim';
const WEB_TOOL_URL = 'https://tryouraitools.com/tools/eu-eudr-geojson-validator/?utm_source=vscode_mkt&utm_medium=ext&utm_campaign=eu_eudr_2027';

const EXPENSE_NOTE = [
  'Subject: Betriebsausgaben-Beleg / Approval - EU EUDR GeoJSON & Compliance MCP ($9 30d Solo / $49 90d Team)',
  '',
  'Hi / Hallo,',
  'Using EU EUDR GeoJSON Polygon Linter locally to check TRACES NT WGS84 plot coordinates (>=6 decimals, ring closure, winding, self-intersection).',
  `30-Day Solo Pass ($9 one-time, zero auto-renew): ${SOLO_PASS_9_URL}`,
  `90-Day Team Pass ($49 one-time, up to 5 devs, 15,000 shared calls across 5 gateways, zero auto-renew): ${TEAM_PASS_49_URL}`,
  `Claim Key & mcp.json: ${CLAIM_URL}`,
  'Creem (MoR) issues an instant EU VAT invoice / Betriebsausgaben-Beleg. Technical preflight only; not legal advice.'
].join('\n');

let lastFindings = [];
let diagnostics = null;
let treeProvider = null;
let promptedUpgrade = false;

function isCandidate(filePath) {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.geojson')) return true;
  const base = path.basename(lower);
  return base.endsWith('.json') && /eudr|plot|polygon|traces|parcel/.test(base);
}

function collectFiles(rootDir, acc = []) {
  if (!fs.existsSync(rootDir)) return acc;
  for (const ent of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === '.eudr-audit') continue;
    const full = path.join(rootDir, ent.name);
    if (ent.isDirectory()) collectFiles(full, acc);
    else if (isCandidate(full)) acc.push(full);
  }
  return acc;
}

class EudrTreeProvider {
  constructor() {
    this._onDidChange = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChange.event;
  }
  refresh() { this._onDidChange.fire(); }
  getTreeItem(el) { return el; }
  getChildren() {
    if (!lastFindings.length) {
      const scanItem = new vscode.TreeItem('Run "Lint GeoJSON Polygons Locally (Zero Upload)"');
      scanItem.command = { command: 'euEudr.scanWorkspace', title: 'Scan' };
      const webItem = new vscode.TreeItem('Open Interactive EUDR Web Validator');
      webItem.command = { command: 'euEudr.openWebTool', title: 'Web Validator' };
      return [scanItem, webItem];
    }
    return lastFindings.slice(0, 100).map((f) => new vscode.TreeItem(`[${f.severity}] ${f.ruleId}: ${f.file} - ${f.message}`));
  }
}

function activate(context) {
  diagnostics = vscode.languages.createDiagnosticCollection('euEudr');
  treeProvider = new EudrTreeProvider();
  context.subscriptions.push(
    diagnostics,
    vscode.window.registerTreeDataProvider('euEudrView', treeProvider),
    vscode.commands.registerCommand('euEudr.scanWorkspace', async () => {
      diagnostics.clear();
      const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
      let files = ws ? collectFiles(ws.uri.fsPath) : [];
      const active = vscode.window.activeTextEditor;
      if (!files.length && active && /\.geo?json$/i.test(active.document.uri.fsPath)) {
        files = [active.document.uri.fsPath];
      }
      lastFindings = [];
      for (const fp of files) {
        const res = rules.validateEudrGeoJsonText(fs.readFileSync(fp, 'utf8'), path.basename(fp));
        lastFindings.push(...res.findings);
        if (res.findings.length) {
          diagnostics.set(vscode.Uri.file(fp), res.findings.map((f) => {
            const sev = f.severity === 'HIGH' ? vscode.DiagnosticSeverity.Warning : vscode.DiagnosticSeverity.Error;
            const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), `[${f.ruleId}] ${f.message}`, sev);
            d.source = 'EU EUDR GeoJSON Linter';
            return d;
          }));
        }
      }
      treeProvider.refresh();
      const msg = `EU EUDR Linter: scanned ${files.length} file(s), ${lastFindings.length} finding(s). Technical preflight only.`;
      if (lastFindings.length > 0 && !promptedUpgrade) {
        promptedUpgrade = true;
        const pick = await vscode.window.showInformationMessage(msg, 'Browser Free Score', 'Get $9 Solo (30d)', 'Get $49 Team (90d)');
        if (pick === 'Browser Free Score') vscode.env.openExternal(vscode.Uri.parse(WEB_TOOL_URL));
        else if (pick === 'Get $9 Solo (30d)') vscode.env.openExternal(vscode.Uri.parse(SOLO_PASS_9_URL));
        else if (pick === 'Get $49 Team (90d)') vscode.env.openExternal(vscode.Uri.parse(TEAM_PASS_49_URL));
      } else {
        vscode.window.showInformationMessage(msg);
      }
    }),
    vscode.commands.registerCommand('euEudr.exportSarif', () => {
      const ws = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
      if (!ws) {
        vscode.window.showWarningMessage('Open a workspace folder before exporting SARIF.');
        return;
      }
      const outDir = path.join(ws.uri.fsPath, '.eudr-audit');
      fs.mkdirSync(outDir, { recursive: true });
      const outPath = path.join(outDir, 'report.sarif.json');
      const pkg = JSON.parse(fs.readFileSync(path.join(context.extensionPath, 'package.json'), 'utf8'));
      fs.writeFileSync(outPath, JSON.stringify(rules.toSarif(lastFindings, pkg.version), null, 2), 'utf8');
      vscode.window.showInformationMessage(`Wrote SARIF 2.1.0 report to ${outPath}.`);
    }),
    vscode.commands.registerCommand('euEudr.openWebTool', () => vscode.env.openExternal(vscode.Uri.parse(WEB_TOOL_URL))),
    vscode.commands.registerCommand('euEudr.openUpgrade', async () => {
      const pick = await vscode.window.showQuickPick([
        { label: '$9 One-Time 30d Solo Pass (zero auto-renew)', url: SOLO_PASS_9_URL },
        { label: '$49 One-Time 90d Team Pass (5 devs, 15,000 shared calls, zero auto-renew)', url: TEAM_PASS_49_URL },
        { label: 'Claim Key & Copy mcp.json', url: CLAIM_URL }
      ], { placeHolder: 'EU EUDR & Compliance MCP Passes (Creem EU VAT / Beleg)' });
      if (pick) vscode.env.openExternal(vscode.Uri.parse(pick.url));
    }),
    vscode.commands.registerCommand('euEudr.copyExpenseNote', async () => {
      await vscode.env.clipboard.writeText(EXPENSE_NOTE);
      vscode.window.showInformationMessage('Copied EN/DE Beleg Expense Note (Creem MoR PDF/VAT invoice).');
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
