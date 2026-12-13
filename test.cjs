const test = require('node:test'), assert = require('node:assert/strict');
const {
  SPEC,
  TOOL_META,
  run,
  parseSimpleYaml,
  parseExternalFormat,
  diffOpenApiSpecs,
  auditMockAgainstSpec,
  analyzeArtifact,
  toSarif,
  toMarkdown
} = require('./logic.js');
const sample = require('./sample.json');

// ---- Preserved Legacy Contract Tests ----
test('T131 detects missing field, type mutation, new required request key, and status drift', () => {
  const r = run(sample.input);
  assert.equal(r.case.gate, 'Blocked');
  assert.ok(r.findings.length >= 4);
});

test('T131 backward-compatible evolution reaches Ready', () => {
  assert.equal(run(SPEC.presets[1].input).case.gate, 'Ready');
});

test('T131 rejects malformed JSON', () => {
  assert.throws(() => run(null));
  assert.throws(() => run(''));
  assert.throws(() => run({ before: '{bad', after: '{}' }));
});

test('T131 exposes its catalog case gate', () => {
  const r = run(sample.input);
  assert.equal(r.case.id, SPEC.case.id);
  assert.equal(r.case.gate, r.metrics.find(m => m.label === 'Case gate').value);
  assert.equal(r.case.acceptance.length, 3);
});

// ---- Wave 1.5 Tests: OpenAPI 3.1 YAML Parser, Pair Diff, T140 Mock Auditor, SARIF 2.1.0 ----
const BASELINE_OAS_YAML = `
openapi: 3.1.0
info:
  title: Orders API
  version: 1.0.0
  description: |
    Multi-line block scalar description
    for baseline OpenAPI 3.1 spec.
paths:
  /v2/orders:
    post:
      summary: Create order
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/OrderCreate'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '202':
          description: Accepted
  /v2/orders/{id}:
    delete:
      summary: Cancel order
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        '204':
          description: Deleted
components:
  schemas:
    OrderCreate:
      type: object
      required: [customerId, totalCents]
      properties:
        customerId:
          type: string
        totalCents:
          type: integer
    Order:
      type: object
      required: [orderId, totalCents, status]
      properties:
        orderId:
          type: string
        totalCents:
          type: integer
        status:
          type: string
          enum: [pending, paid, refunded]
        currency:
          type: string
`;

const CANDIDATE_BREAKING_OAS_YAML = `
openapi: 3.1.0
info:
  title: Orders API
  version: 2.0.0
paths:
  /v2/orders:
    post:
      summary: Create order
      parameters:
        - name: X-Request-Signature
          in: header
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/OrderCreate'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
components:
  schemas:
    OrderCreate:
      type: object
      required: [customerId, totalCents, region]
      properties:
        customerId:
          type: string
        totalCents:
          type: integer
        region:
          type: string
    Order:
      type: object
      required: [id, totalCents, status, verifiedAt]
      properties:
        id:
          type: string
        totalCents:
          type: string
        status:
          type: string
          enum: [pending, paid]
        currency:
          type: string
        verifiedAt:
          type: string
`;

const CANDIDATE_COMPATIBLE_OAS_YAML = `
openapi: 3.1.0
info:
  title: Orders API
  version: 1.1.0
paths:
  /v2/orders:
    post:
      summary: Create order
      parameters:
        - name: X-Trace-Id
          in: header
          required: false
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/OrderCreate'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '202':
          description: Accepted
  /v2/orders/{id}:
    delete:
      summary: Cancel order
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        '204':
          description: Deleted
components:
  schemas:
    OrderCreate:
      type: object
      required: [customerId, totalCents]
      properties:
        customerId:
          type: string
        totalCents:
          type: integer
        couponCode:
          type: string
    Order:
      type: object
      required: [orderId, totalCents, status]
      properties:
        orderId:
          type: string
        totalCents:
          type: integer
        status:
          type: string
          enum: [pending, paid, refunded, disputed]
        currency:
          type: string
        auditTrailId:
          type: string
`;

test('T131 parses real OpenAPI 3.1 YAML with $ref, flow lists, block scalars, and parameters', () => {
  const parsed = parseSimpleYaml(BASELINE_OAS_YAML);
  assert.equal(parsed.openapi, '3.1.0');
  assert.equal(parsed.info.title, 'Orders API');
  assert.ok(parsed.info.description.includes('Multi-line block scalar'));
  assert.deepEqual(parsed.components.schemas.Order.required, ['orderId', 'totalCents', 'status']);
  assert.deepEqual(parsed.components.schemas.Order.properties.status.enum, ['pending', 'paid', 'refunded']);
  assert.equal(parsed.paths['/v2/orders'].post.responses['201'].content['application/json'].schema.$ref, '#/components/schemas/Order');

  const ext = parseExternalFormat(BASELINE_OAS_YAML, 'baseline.yaml');
  assert.equal(ext.format, 'openapi-yaml');
  assert.equal(ext.kind, 'openapi');
  assert.equal(ext.operationCount, 2);
});

test('T131 diffs two OpenAPI 3.1 YAML specs catching removed endpoint, removed field, type change, enum drop, and required req param/field', () => {
  const res = run({ baselineYaml: BASELINE_OAS_YAML, candidateYaml: CANDIDATE_BREAKING_OAS_YAML });
  assert.equal(res.case.gate, 'Blocked');
  const ruleIds = new Set(res.findings.map(f => f.ruleId));

  assert.ok(ruleIds.has('T131-OPENAPI-ENDPOINT-REMOVED'), 'should catch removed DELETE /v2/orders/{id}');
  assert.ok(ruleIds.has('T131-OPENAPI-STATUS-REMOVED'), 'should catch removed HTTP 202 status');
  assert.ok(ruleIds.has('T131-OPENAPI-RES-FIELD-REMOVED'), 'should catch removed response property orderId');
  assert.ok(ruleIds.has('T131-OPENAPI-RES-TYPE-BREAK'), 'should catch totalCents integer -> string');
  assert.ok(ruleIds.has('T131-OPENAPI-ENUM-REMOVED'), 'should catch removed enum value refunded');
  assert.ok(ruleIds.has('T131-OPENAPI-REQ-REQUIRED-ADDED'), 'should catch newly required request field region');
  assert.ok(ruleIds.has('T131-OPENAPI-PARAM-REQUIRED-ADDED'), 'should catch newly required header X-Request-Signature');

  // Verify raw multi-document YAML separated by --- produces equivalent findings
  const multiDocRes = run(BASELINE_OAS_YAML + '\n---\n' + CANDIDATE_BREAKING_OAS_YAML);
  assert.equal(multiDocRes.case.gate, 'Blocked');
  assert.equal(multiDocRes.findings.length, res.findings.length);
});

test('T131 absorbed T140 Mock Auditor catches stale mock missing required field, carrying deleted property, type mismatch, and removed enum', () => {
  const staleMock = JSON.stringify({
    endpoint: 'POST /v2/orders',
    status: 201,
    body: {
      orderId: 'ord_stale_1',
      id: 'ord_stale_1',
      totalCents: 2500,
      status: 'refunded',
      currency: 'USD'
    }
  });

  const combined = diffOpenApiSpecs(BASELINE_OAS_YAML, CANDIDATE_BREAKING_OAS_YAML, staleMock);
  assert.equal(combined.case.gate, 'Blocked');
  assert.ok(combined.mockAudit && combined.mockAudit.mocksChecked === 1);
  assert.ok(combined.mockAudit.phantomCount >= 1);
  assert.ok(combined.mockAudit.missingRequiredCount >= 1);
  assert.ok(combined.mockAudit.typeMismatchCount >= 1);

  const mockRuleIds = new Set(combined.findings.filter(f => f.meta === 'mock-drift').map(f => f.ruleId));
  assert.ok(mockRuleIds.has('T131-MOCK-PHANTOM-FIELD'), 'should flag stale/deleted orderId in mock');
  assert.ok(mockRuleIds.has('T131-MOCK-MISSING-REQUIRED'), 'should flag missing required verifiedAt in mock');
  assert.ok(mockRuleIds.has('T131-MOCK-TYPE-MISMATCH'), 'should flag totalCents integer vs string');
  assert.ok(mockRuleIds.has('T131-MOCK-ENUM-INVALID'), 'should flag removed enum value refunded in mock');

  // Direct standalone T140 mock audit helper against candidate spec
  const direct = auditMockAgainstSpec(CANDIDATE_BREAKING_OAS_YAML, staleMock);
  assert.ok(direct.issueCount >= 4);
});

test('T131 compatible additive OpenAPI 3.1 YAML diff + valid mock reaches Ready', () => {
  const validMock = JSON.stringify({
    endpoint: 'POST /v2/orders',
    status: 201,
    body: {
      orderId: 'ord_ok_77',
      totalCents: 1999,
      status: 'paid',
      currency: 'USD',
      auditTrailId: 'aud_01'
    }
  });

  const res = run({
    baselineYaml: BASELINE_OAS_YAML,
    candidateYaml: CANDIDATE_COMPATIBLE_OAS_YAML,
    mockJson: validMock
  });
  assert.equal(res.case.gate, 'Ready');
  assert.equal(res.findings.length, 0);
  assert.ok(res.domainRows.length >= 4);
  assert.equal(res.mockAudit.issueCount, 0);

  // Also test built-in Wave 1.5 presets
  assert.equal(run(SPEC.presets[2].input).case.gate, 'Blocked');
  assert.equal(run(SPEC.presets[3].input).case.gate, 'Ready');
});

test('T131 analyzeArtifact, toSarif (2.1.0), toMarkdown, and TOOL_META satisfy Wave 1.5 contract', async () => {
  assert.equal(TOOL_META.id, 'T131');
  assert.equal(TOOL_META.slug, 'contract-harness');
  assert.equal(TOOL_META.version, '3.5.0');
  assert.deepEqual(TOOL_META.acceptedExtensions, ['.yaml', '.yml', '.json']);

  const enc = new TextEncoder();
  const staleMock = JSON.stringify({
    endpoint: 'POST /v2/orders',
    status: 201,
    body: { orderId: 'ord_1', id: 'ord_1', totalCents: 1200, status: 'refunded' }
  });

  // 1) 3-file analysis: [baseline.yaml, candidate.yaml, mock.json]
  const res3 = await analyzeArtifact([
    { name: 'specs/baseline.yaml', bytes: enc.encode(BASELINE_OAS_YAML) },
    { name: 'specs/candidate.yaml', bytes: enc.encode(CANDIDATE_BREAKING_OAS_YAML) },
    { name: 'tests/order.mock.json', bytes: enc.encode(staleMock) }
  ]);
  assert.equal(res3.summary.status, 'fail');
  assert.ok(res3.summary.errorCount >= 10);
  assert.equal(typeof res3.summary.durationMs, 'number');
  assert.ok(Array.isArray(res3.diagnostics) && res3.diagnostics.length === res3.summary.errorCount + res3.summary.warningCount + res3.summary.noteCount);
  assert.ok(res3.diagnostics.some(d => d.uri === 'specs/candidate.yaml' && d.startLine > 1));
  assert.ok(res3.diagnostics.some(d => d.uri === 'tests/order.mock.json' && d.ruleId === 'T131-MOCK-PHANTOM-FIELD'));
  assert.ok(res3.visualModel && Array.isArray(res3.visualModel.domainRows));
  assert.ok(res3.legacyResult && res3.legacyResult.case.id === 'CASE-T131');

  // 2) 2-file spec + mock analysis: [spec.yaml, mock.json]
  const resSpecMock = await analyzeArtifact([
    { name: 'specs/candidate.yaml', bytes: enc.encode(CANDIDATE_BREAKING_OAS_YAML) },
    { name: 'tests/order.mock.json', bytes: enc.encode(staleMock) }
  ]);
  assert.equal(resSpecMock.summary.status, 'fail');
  assert.ok(resSpecMock.diagnostics.every(d => d.ruleId.startsWith('T131-MOCK-')));

  // 3) OASIS SARIF 2.1.0 export
  const sarif = toSarif(res3, 'specs/candidate.yaml');
  assert.equal(sarif.version, '2.1.0');
  assert.equal(sarif.$schema, 'https://json.schemastore.org/sarif-2.1.0.json');
  assert.equal(sarif.runs.length, 1);
  assert.equal(sarif.runs[0].tool.driver.name, '@navigatorslab/t131-contract-harness');
  assert.equal(sarif.runs[0].tool.driver.version, '3.5.0');
  assert.ok(sarif.runs[0].tool.driver.rules.length >= 6);
  assert.equal(sarif.runs[0].results.length, res3.diagnostics.length);
  assert.ok(sarif.runs[0].results.every(r => r.locations[0].physicalLocation.region.startLine >= 1));

  // 4) PR Markdown export (works on both analyzeArtifact result and legacy run() result)
  const md = toMarkdown(res3, 'specs/candidate.yaml');
  assert.ok(md.includes('T131 · OpenAPI Contract & Mock Drift Harness (FAIL)'));
  assert.ok(md.includes('T131-OPENAPI-ENDPOINT-REMOVED'));
  assert.ok(md.includes('T131-MOCK-PHANTOM-FIELD'));
  assert.ok(md.includes('Compatibility Matrix'));

  const legacyMd = toMarkdown(run(SPEC.presets[1].input), 'provider.json');
  assert.ok(legacyMd.includes('(PASS)'));
  assert.ok(legacyMd.includes('Zero breaking wire diffs'));
});
