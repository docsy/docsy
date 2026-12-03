// Online npm-audit gate, complementing the offline structural checks in
// supply-chain-audit.test.mjs.
//
// What it asserts: the root package-lock.json carries no advisory beyond
// those listed in tests/npm-audit-accepted.yaml as reviewed and accepted; an accepted advisory that
// stops being reported is a stale exception.
//
// What it audits: the root lock, the one install:safe's `npm ci` reads, whole:
// every dependency kind, online against the public registry, as committed
// (the spawn's flags, so the caller's npm config can't narrow it). Not
// audited: theme/package-lock.json, whose packages resolve in the root lock
// too. Residual: workspace config (workspace, workspaces,
// include-workspace-root) in the caller's npm config still filters the tree
// (CI sets none).
//
// cSpell:ignore ghsa vulns

import test, { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

// Entries: [GHSA ID, advisory package name], from the policy file.
function loadAcceptedAdvisories() {
  const policy = parse(
    readFileSync(path.join(repoRoot, 'tests/npm-audit-accepted.yaml'), 'utf8'),
    { uniqueKeys: true },
  );
  assert.ok(Array.isArray(policy), 'accepted advisory groups are an array');

  const entries = policy.flatMap((group) => {
    assert.ok(
      group && typeof group === 'object' && !Array.isArray(group),
      'accepted advisory group is a mapping',
    );
    const { advisories, package: name, rationale, ...extra } = group;
    assert.deepEqual(Object.keys(extra), [], 'group has only known keys');
    assert.ok(
      typeof name === 'string' && name.trim(),
      'accepted advisory group names a package',
    );
    assert.ok(
      typeof rationale === 'string' && rationale.trim(),
      `${name} acceptance has a rationale`,
    );
    assert.ok(
      Array.isArray(advisories) && advisories.length > 0,
      `${name} acceptance lists advisories`,
    );
    return advisories.map((id) => {
      assert.match(
        id,
        /^GHSA-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/,
        `${name} advisory ${id} is a GHSA ID`,
      );
      return [id, name];
    });
  });
  const accepted = new Map(entries);
  assert.equal(
    accepted.size,
    entries.length,
    'accepted advisory IDs are unique',
  );
  return accepted;
}

function validateAuditGate(report, accepted) {
  // Fail-closed on npm audit format changes.
  assert.equal(report.auditReportVersion, 2, 'npm audit report format is v2');
  assert.equal(report.error, undefined, 'npm audit reached the registry');
  assert.ok(
    report.metadata?.dependencies?.total > 0,
    'audit report covers a non-empty lock tree',
  );

  const reported = new Map();
  const allVulns = report.vulnerabilities ?? {};

  for (const [name, vuln] of Object.entries(allVulns)) {
    for (const via of vuln.via) {
      if (via == null || typeof via !== 'object') {
        // String via entries chain to another reported finding.
        if (typeof via === 'string') {
          assert.ok(
            Object.hasOwn(allVulns, via),
            `string via "${via}" on ${name} resolves to a reported vulnerability`,
          );
          continue;
        }
        assert.fail(
          `via entries are advisory objects or chain strings; got ${typeof via} on ${name} (${JSON.stringify(via)})`,
        );
      }
      const ghsa = via.url?.match(/GHSA-[a-z0-9-]+$/)?.[0] ?? via.url;
      reported.set(ghsa, via.name ?? name);
      assert.ok(
        accepted.has(ghsa),
        `${ghsa} (${via.severity}, ${name}: ${via.title}) is a reviewed, accepted advisory`,
      );
    }
  }

  for (const [ghsa, pkg] of accepted) {
    assert.equal(
      reported.get(ghsa),
      pkg,
      `accepted advisory ${ghsa} remains reported for ${pkg}, keeping its exception earned`,
    );
  }
}

test('npm audit gate: the committed lock carries no unreviewed advisory', () => {
  const res = spawnSync(
    'npm',
    [
      'audit',
      '--json',
      // The flags below declare what the test audits; see "What it audits" in
      // the opening comment.
      '--include=dev',
      '--include=optional',
      '--include=peer',
      '--no-offline',
      '--registry=https://registry.npmjs.org/',
      '--package-lock-only',
    ],
    {
      cwd: repoRoot,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      shell: process.platform === 'win32',
    },
  );
  if (res.error) {
    assert.fail(`npm audit failed to run: ${res.error.message}`);
  }
  let report;
  try {
    report = JSON.parse(res.stdout);
  } catch {
    assert.fail(
      `npm audit emitted invalid JSON (exit ${res.status}): ${
        res.stderr || res.stdout
      }`,
    );
  }
  validateAuditGate(report, loadAcceptedAdvisories());
});

test('npm audit gate: the accepted advisory policy is well formed', () => {
  loadAcceptedAdvisories();
});

describe('validateAuditGate', () => {
  // Fixture-local accepted map, so the parser checks don't depend on the live
  // exception list.
  const fixtureAccepted = new Map([
    ['GHSA-aaaa-bbbb-cccc', 'accepted-package'],
  ]);

  it('accepts a report whose only advisory is accepted', () => {
    const validReport = {
      auditReportVersion: 2,
      error: undefined,
      metadata: { dependencies: { total: 1 } },
      vulnerabilities: {
        'package-a': {
          name: 'package-a',
          via: [
            {
              url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc',
              severity: 'critical',
              name: 'accepted-package',
              title: 'Malware',
            },
          ],
        },
      },
    };
    validateAuditGate(validReport, fixtureAccepted);
  });

  it('rejects an advisory not in the accepted map', () => {
    const reportWithNewGHSA = {
      auditReportVersion: 2,
      error: undefined,
      metadata: { dependencies: { total: 1 } },
      vulnerabilities: {
        'package-b': {
          name: 'package-b',
          via: [
            {
              url: 'https://github.com/advisories/GHSA-xxxx-yyyy-zzzz',
              severity: 'high',
              name: 'unreviewed-advisory',
              title: 'New advisory',
            },
          ],
        },
      },
    };
    assert.throws(
      () => validateAuditGate(reportWithNewGHSA, fixtureAccepted),
      /GHSA-xxxx-yyyy-zzzz.*reviewed, accepted advisory/,
    );
  });

  it('rejects an accepted advisory that is no longer reported', () => {
    const reportWithoutAcceptedGHSA = {
      auditReportVersion: 2,
      error: undefined,
      metadata: { dependencies: { total: 1 } },
      vulnerabilities: {},
    };
    assert.throws(
      () => validateAuditGate(reportWithoutAcceptedGHSA, fixtureAccepted),
      /accepted advisory GHSA-aaaa-bbbb-cccc remains reported/,
    );
  });

  it('rejects a report format other than v2', () => {
    const reportV3 = {
      auditReportVersion: 3,
      error: undefined,
      metadata: { dependencies: { total: 1 } },
      vulnerabilities: {},
    };
    assert.throws(
      () => validateAuditGate(reportV3, fixtureAccepted),
      /report format is v2/,
    );
  });

  it('rejects a string via with no reported target', () => {
    const reportWithDanglingStringVia = {
      auditReportVersion: 2,
      error: undefined,
      metadata: { dependencies: { total: 1 } },
      vulnerabilities: {
        'package-c': {
          name: 'package-c',
          via: ['nonexistent-key'],
        },
      },
    };
    assert.throws(
      () => validateAuditGate(reportWithDanglingStringVia, fixtureAccepted),
      /string via "nonexistent-key".*resolves to a reported vulnerability/,
    );
  });

  it('accepts a transitive chain ending in an accepted advisory', () => {
    const reportWithTransitiveChain = {
      auditReportVersion: 2,
      error: undefined,
      metadata: { dependencies: { total: 2 } },
      vulnerabilities: {
        'package-a': {
          name: 'package-a',
          via: ['package-b'],
        },
        'package-b': {
          name: 'package-b',
          via: [
            {
              url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc',
              severity: 'critical',
              name: 'accepted-package',
              title: 'Malware',
            },
          ],
        },
      },
    };
    validateAuditGate(reportWithTransitiveChain, fixtureAccepted);
  });
});
