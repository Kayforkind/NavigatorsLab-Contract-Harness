/*
 * T131 Contract Harness — @bespoke-standalone-v3
 * Wave 1.5: Native OpenAPI 3.0/3.1 YAML/JSON Diff + Absorbed T140 Mock Drift Auditor + SARIF 2.1.0
 * Zero dependencies, zero parent imports, zero network calls.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Tool = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const TOOL_META = {
    id: 'T131',
    slug: 'contract-harness',
    title: 'OpenAPI Contract & Mock Drift Harness',
    version: '3.5.0',
    acceptedExtensions: ['.yaml', '.yml', '.json']
  };

  const OPENAPI_BASELINE_YAML = [
    'openapi: 3.1.0',
    'info:',
    '  title: Payouts Wire API',
    '  version: 1.4.0',
    'paths:',
    '  /v1/payouts:',
    '    post:',
    '      summary: Create payout',
    '      requestBody:',
    '        required: true',
    '        content:',
    '          application/json:',
    '            schema:',
    '              $ref: \'#/components/schemas/PayoutCreateRequest\'',
    '      responses:',
    '        \'201\':',
    '          description: Payout created',
    '          content:',
    '            application/json:',
    '              schema:',
    '                $ref: \'#/components/schemas/Payout\'',
    '        \'202\':',
    '          description: Queued for async review',
    '  /v1/payouts/{id}:',
    '    get:',
    '      summary: Fetch payout',
    '      parameters:',
    '        - name: id',
    '          in: path',
    '          required: true',
    '          schema:',
    '            type: string',
    '      responses:',
    '        \'200\':',
    '          description: Payout record',
    '          content:',
    '            application/json:',
    '              schema:',
    '                $ref: \'#/components/schemas/Payout\'',
    '    delete:',
    '      summary: Cancel queued payout',
    '      parameters:',
    '        - name: id',
    '          in: path',
    '          required: true',
    '          schema:',
    '            type: string',
    '      responses:',
    '        \'204\':',
    '          description: Cancelled',
    'components:',
    '  schemas:',
    '    PayoutCreateRequest:',
    '      type: object',
    '      required: [accountId, amountCents]',
    '      properties:',
    '        accountId:',
    '          type: string',
    '        amountCents:',
    '          type: integer',
    '    Payout:',
    '      type: object',
    '      required: [payoutId, amountCents, state]',
    '      properties:',
    '        payoutId:',
    '          type: string',
    '        amountCents:',
    '          type: integer',
    '        state:',
    '          type: string',
    '          enum: [queued, settled, failed]',
    '        currency:',
    '          type: string'
  ].join('\n');

  const OPENAPI_CANDIDATE_BREAKING_YAML = [
    'openapi: 3.1.0',
    'info:',
    '  title: Payouts Wire API',
    '  version: 2.0.0',
    'paths:',
    '  /v1/payouts:',
    '    post:',
    '      summary: Create payout',
    '      parameters:',
    '        - name: X-Idempotency-Key',
    '          in: header',
    '          required: true',
    '          schema:',
    '            type: string',
    '      requestBody:',
    '        required: true',
    '        content:',
    '          application/json:',
    '            schema:',
    '              $ref: \'#/components/schemas/PayoutCreateRequest\'',
    '      responses:',
    '        \'201\':',
    '          description: Payout created',
    '          content:',
    '            application/json:',
    '              schema:',
    '                $ref: \'#/components/schemas/Payout\'',
    '  /v1/payouts/{id}:',
    '    get:',
    '      summary: Fetch payout',
    '      parameters:',
    '        - name: id',
    '          in: path',
    '          required: true',
    '          schema:',
    '            type: string',
    '      responses:',
    '        \'200\':',
    '          description: Payout record',
    '          content:',
    '            application/json:',
    '              schema:',
    '                $ref: \'#/components/schemas/Payout\'',
    'components:',
    '  schemas:',
    '    PayoutCreateRequest:',
    '      type: object',
    '      required: [accountId, amountCents, sourceRegion]',
    '      properties:',
    '        accountId:',
    '          type: string',
    '        amountCents:',
    '          type: integer',
    '        sourceRegion:',
    '          type: string',
    '    Payout:',
    '      type: object',
    '      required: [id, amountCents, state, settledAt]',
    '      properties:',
    '        id:',
    '          type: string',
    '        amountCents:',
    '          type: string',
    '        state:',
    '          type: string',
    '          enum: [queued, settled]',
    '        currency:',
    '          type: string',
    '        settledAt:',
    '          type: string'
  ].join('\n');

  const OPENAPI_DRIFTED_MOCK_JSON = JSON.stringify({
    endpoint: 'POST /v1/payouts',
    status: 201,
    body: {
      payoutId: 'po_legacy_001',
      id: 'po_legacy_001',
      amountCents: 4900,
      state: 'failed',
      currency: 'USD'
    }
  }, null, 2);

  const OPENAPI_CANDIDATE_COMPATIBLE_YAML = [
    'openapi: 3.1.0',
    'info:',
    '  title: Payouts Wire API',
    '  version: 1.5.0',
    'paths:',
    '  /v1/payouts:',
    '    post:',
    '      summary: Create payout',
    '      parameters:',
    '        - name: X-Trace-Id',
    '          in: header',
    '          required: false',
    '          schema:',
    '            type: string',
    '      requestBody:',
    '        required: true',
    '        content:',
    '          application/json:',
    '            schema:',
    '              $ref: \'#/components/schemas/PayoutCreateRequest\'',
    '      responses:',
    '        \'201\':',
    '          description: Payout created',
    '          content:',
    '            application/json:',
    '              schema:',
    '                $ref: \'#/components/schemas/Payout\'',
    '        \'202\':',
    '          description: Queued for async review',
    '  /v1/payouts/{id}:',
    '    get:',
    '      summary: Fetch payout',
    '      parameters:',
    '        - name: id',
    '          in: path',
    '          required: true',
    '          schema:',
    '            type: string',
    '      responses:',
    '        \'200\':',
    '          description: Payout record',
    '          content:',
    '            application/json:',
    '              schema:',
    '                $ref: \'#/components/schemas/Payout\'',
    '    delete:',
    '      summary: Cancel queued payout',
    '      parameters:',
    '        - name: id',
    '          in: path',
    '          required: true',
    '          schema:',
    '            type: string',
    '      responses:',
    '        \'204\':',
    '          description: Cancelled',
    'components:',
    '  schemas:',
    '    PayoutCreateRequest:',
    '      type: object',
    '      required: [accountId, amountCents]',
    '      properties:',
    '        accountId:',
    '          type: string',
    '        amountCents:',
    '          type: integer',
    '        memo:',
    '          type: string',
    '    Payout:',
    '      type: object',
    '      required: [payoutId, amountCents, state]',
    '      properties:',
    '        payoutId:',
    '          type: string',
    '        amountCents:',
    '          type: integer',
    '        state:',
    '          type: string',
    '          enum: [queued, settled, failed, reversed]',
    '        currency:',
    '          type: string',
    '        traceId:',
    '          type: string'
  ].join('\n');

  const OPENAPI_VALID_MOCK_JSON = JSON.stringify({
    endpoint: 'POST /v1/payouts',
    status: 201,
    body: {
      payoutId: 'po_live_9001',
      amountCents: 4900,
      state: 'settled',
      currency: 'USD',
      traceId: 'tr_9921'
    }
  }, null, 2);

  const SPEC = {
    id: 'T131',
    slug: 'contract-harness',
    name: 'Contract Harness',
    category: 'testing-qa',
    categoryLabel: 'Testing & QA',
    accent: '#78c6a3',
    tier: 'major',
    score: 96,
    problem: 'Backend response renames, type changes, and enum removals ship green in isolated service repos and crash consumers in production',
    solution: 'Verifies consumer field/type/enum/status expectations directly against provider contracts locally without a hosted Pact broker',
    gap: 'Hosted contract brokers require SaaS credentials, webhooks, and CI token plumbing across repositories',
    mode: 'compare',
    modeLabel: 'Brokerless Consumer-Provider Contract Verifier',
    schemaLabel: 'Consumer Contract JSON / OpenAPI 3.1 YAML vs Provider Schema + Test Mocks',
    workflow: [
      'Paste or drop the Consumer JSON / Baseline OpenAPI 3.0–3.1 YAML on the left.',
      'Paste or drop the Provider JSON / Candidate OpenAPI 3.0–3.1 YAML on the right (plus optional MSW/JSON mock fixture).',
      'Check every status code, endpoint, response field type, required request key/param, enum variant, and drifted test mock.',
      'Export SARIF 2.1.0, PR Markdown, or signed JSON contract receipt before deploying.'
    ],
    compareLabels: [
      'Consumer / Baseline OpenAPI (YAML or JSON)',
      'Provider / Candidate OpenAPI (YAML or JSON)'
    ],
    presets: [
      {
        id: 'breaking-provider',
        label: 'Breaking Field Rename & Enum Drop (Seeded)',
        input: {
          before: '{\n  "endpoint": "POST /v1/payouts",\n  "expectedStatus": 201,\n  "requestSent": [\n    "accountId",\n    "amountCents"\n  ],\n  "responseRequired": {\n    "payoutId": "string",\n    "amountCents": "number",\n    "state": "enum:queued|settled|failed"\n  }\n}',
          after: '{\n  "endpoint": "POST /v1/payouts",\n  "status": 200,\n  "requestRequired": [\n    "accountId",\n    "amountCents",\n    "idempotencyKey"\n  ],\n  "responseFields": {\n    "id": "string",\n    "amountCents": "string",\n    "state": "enum:queued|settled"\n  }\n}'
        }
      },
      {
        id: 'compatible-provider',
        label: 'Backward-Compatible Evolution (Ready)',
        input: {
          before: '{\n  "endpoint": "POST /v1/payouts",\n  "expectedStatus": 201,\n  "requestSent": [\n    "accountId",\n    "amountCents"\n  ],\n  "responseRequired": {\n    "payoutId": "string",\n    "amountCents": "number",\n    "state": "enum:queued|settled"\n  }\n}',
          after: '{\n  "endpoint": "POST /v1/payouts",\n  "status": 201,\n  "requestRequired": [\n    "accountId",\n    "amountCents"\n  ],\n  "responseFields": {\n    "payoutId": "string",\n    "amountCents": "number",\n    "state": "enum:queued|settled|reversed",\n    "traceId": "string"\n  }\n}'
        }
      },
      {
        id: 'openapi-yaml-mock-drift',
        label: 'Raw OpenAPI 3.1 YAML Diff + Drifted Mock',
        input: {
          before: OPENAPI_BASELINE_YAML,
          after: OPENAPI_CANDIDATE_BREAKING_YAML,
          mockJson: OPENAPI_DRIFTED_MOCK_JSON
        }
      },
      {
        id: 'openapi-yaml-compatible',
        label: 'Compatible OpenAPI 3.1 + Valid Mock (Ready)',
        input: {
          before: OPENAPI_BASELINE_YAML,
          after: OPENAPI_CANDIDATE_COMPATIBLE_YAML,
          mockJson: OPENAPI_VALID_MOCK_JSON
        }
      }
    ],
    sample: {
      before: '{\n  "endpoint": "POST /v1/payouts",\n  "expectedStatus": 201,\n  "requestSent": [\n    "accountId",\n    "amountCents"\n  ],\n  "responseRequired": {\n    "payoutId": "string",\n    "amountCents": "number",\n    "state": "enum:queued|settled|failed"\n  }\n}',
      after: '{\n  "endpoint": "POST /v1/payouts",\n  "status": 200,\n  "requestRequired": [\n    "accountId",\n    "amountCents",\n    "idempotencyKey"\n  ],\n  "responseFields": {\n    "id": "string",\n    "amountCents": "string",\n    "state": "enum:queued|settled"\n  }\n}'
    },
    case: {
      id: 'CASE-T131',
      name: 'Contract Harness',
      failure: 'Backend response renames, type changes, and enum removals ship green in isolated service repos and crash consumers in production',
      objective: 'Verifies consumer field/type/enum/status expectations directly against provider contracts locally without a hosted Pact broker',
      gap: 'Hosted contract brokers require SaaS credentials, webhooks, and CI token plumbing across repositories',
      acceptance: [
        'Evidence exists for the stated objective: Verifies consumer field/type/enum/status expectations directly against provider contracts locally without a hosted Pact broker',
        'The open gap has an owner and a closure decision: Hosted contract brokers require SaaS credentials, webhooks, and CI token plumbing across repositories',
        'The exported result is reviewed and signed off by a human owner.'
      ]
    },
    auditMeta: {
      version: '3.5.0',
      scoreBreakdown: {
        problemWedge: 20,
        domainEngine: 25,
        actionableOutput: 19,
        validationSecurity: 17,
        isolatedE2EProof: 15
      },
      bespokeFeatures: [
        'Brokerless JSON & OpenAPI 3.0/3.1 YAML Contract Diff',
        'Dropped Field, Type Mutation & Enum Narrowing Guard',
        'Absorbed T140 Mock Drift Auditor (MSW/JSON Fixtures)',
        'OASIS SARIF 2.1.0 & PR Markdown Export'
      ],
      replacedFrom: null,
      discardReason: null
    }
  };

  const MAX_INPUT = 2000000;
  const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
  const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'];
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function fail(msg) { throw new Error(msg); }
  function clip(v, max) { return String(v == null ? '' : v).slice(0, max || 4000); }
  function safeSet(obj, key, val) {
    if (FORBIDDEN_KEYS.has(key)) return;
    Object.defineProperty(obj, key, { value: val, enumerable: true, writable: true, configurable: true });
  }

  function finding(severity, title, detail, meta, extra) {
    const base = {
      severity: SEVERITY_RANK[severity] == null ? 'medium' : severity,
      title: clip(title, 180),
      detail: clip(detail, 900),
      meta: clip(meta, 160)
    };
    if (extra && typeof extra === 'object') {
      if (extra.ruleId) base.ruleId = String(extra.ruleId);
      if (extra.uri) base.uri = String(extra.uri);
      if (Number.isInteger(extra.startLine) && extra.startLine > 0) base.startLine = extra.startLine;
      if (extra.fixPatch) base.fixPatch = clip(extra.fixPatch, 1000);
    }
    return base;
  }

  function gateOf(findings) {
    if (findings.some(f => f.severity === 'critical')) return 'Blocked';
    if (findings.some(f => f.severity === 'high')) return 'Review required';
    if (findings.some(f => f.severity === 'medium')) return 'Review';
    return 'Ready';
  }

  function finalize(summary, metrics, findings, extra) {
    const sorted = (findings || []).slice().sort((a, b) => (SEVERITY_RANK[a.severity] ?? 2) - (SEVERITY_RANK[b.severity] ?? 2)).slice(0, 120);
    const gate = gateOf(sorted);
    const mList = (metrics || []).slice(0, 5);
    mList.push({ label: 'Case gate', value: gate, tone: gate === 'Blocked' ? 'bad' : gate === 'Ready' ? 'good' : 'warn' });
    return Object.assign({
      summary: ('Case ' + SPEC.case.id + ' · ' + gate + ': ' + summary).slice(0, 1400),
      metrics: mList,
      findings: sorted,
      artifact: '',
      domainRows: [],
      domainColumns: [],
      tags: [SPEC.categoryLabel, SPEC.mode, 'bespoke-v3', 'wave-1.5'],
      case: Object.assign({}, SPEC.case, { gate })
    }, extra || {});
  }

  // =========================================================================
  // ZERO-DEPENDENCY OPENAPI 3.0/3.1 YAML SUBSET PARSER (with line tracking)
  // =========================================================================

  function stripInlineComment(str) {
    let inSingle = false;
    let inDouble = false;
    let escaped = false;
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inDouble) {
        if (escaped) { escaped = false; continue; }
        if (ch === '\\') { escaped = true; continue; }
        if (ch === '"') inDouble = false;
        continue;
      }
      if (inSingle) {
        if (ch === '\'') {
          if (str[i + 1] === '\'') { i++; continue; }
          inSingle = false;
        }
        continue;
      }
      if (ch === '"') { inDouble = true; continue; }
      if (ch === '\'') { inSingle = true; continue; }
      if (ch === '[' || ch === '{') { depth++; continue; }
      if (ch === ']' || ch === '}') { if (depth > 0) depth--; continue; }
      if (ch === '#' && depth === 0) {
        if (i === 0) {
          if (str.length === 1 || /\s/.test(str[1])) return '';
        } else if (/\s/.test(str[i - 1])) {
          return str.slice(0, i).trimEnd();
        }
      }
    }
    return str.trimEnd();
  }

  function findMappingColon(str) {
    let inSingle = false;
    let inDouble = false;
    let escaped = false;
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inDouble) {
        if (escaped) { escaped = false; continue; }
        if (ch === '\\') { escaped = true; continue; }
        if (ch === '"') inDouble = false;
        continue;
      }
      if (inSingle) {
        if (ch === '\'') {
          if (str[i + 1] === '\'') { i++; continue; }
          inSingle = false;
        }
        continue;
      }
      if (ch === '"') { inDouble = true; continue; }
      if (ch === '\'') { inSingle = true; continue; }
      if (ch === '[' || ch === '{') { depth++; continue; }
      if (ch === ']' || ch === '}') { if (depth > 0) depth--; continue; }
      if (ch === ':' && depth === 0) {
        const next = str[i + 1];
        if (next === undefined || next === ' ' || next === '\t') {
          return i;
        }
      }
    }
    return -1;
  }

  function unquoteYamlString(str) {
    if (str.length >= 2 && str[0] === '\'' && str[str.length - 1] === '\'') {
      return str.slice(1, -1).replace(/''/g, '\'');
    }
    if (str.length >= 2 && str[0] === '"' && str[str.length - 1] === '"') {
      try {
        return JSON.parse(str);
      } catch (_) {
        return str.slice(1, -1)
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '\r')
          .replace(/\\t/g, '\t')
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\');
      }
    }
    return str;
  }

  function parseScalar(raw) {
    const s = String(raw).trim();
    if (s === '') return null;
    if ((s[0] === '\'' && s[s.length - 1] === '\'' && s.length >= 2) ||
        (s[0] === '"' && s[s.length - 1] === '"' && s.length >= 2)) {
      return unquoteYamlString(s);
    }
    if (s === 'null' || s === 'Null' || s === 'NULL' || s === '~') return null;
    if (s === 'true' || s === 'True' || s === 'TRUE') return true;
    if (s === 'false' || s === 'False' || s === 'FALSE') return false;
    if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(s)) {
      const n = Number(s);
      if (Number.isFinite(n)) return n;
    }
    return s;
  }

  function parseFlowCollection(str, lineNo) {
    let i = 0;
    const len = str.length;

    function skipWs() {
      while (i < len && (str[i] === ' ' || str[i] === '\t' || str[i] === '\n' || str[i] === '\r')) i++;
    }

    function readQuoted(quote) {
      const start = i;
      i++;
      let out = '';
      while (i < len) {
        const ch = str[i];
        if (quote === '\'') {
          if (ch === '\'') {
            if (str[i + 1] === '\'') { out += '\''; i += 2; continue; }
            i++;
            return out;
          }
          out += ch;
          i++;
        } else {
          if (ch === '\\' && i + 1 < len) {
            const nxt = str[i + 1];
            if (nxt === 'n') out += '\n';
            else if (nxt === 'r') out += '\r';
            else if (nxt === 't') out += '\t';
            else out += nxt;
            i += 2;
            continue;
          }
          if (ch === '"') {
            i++;
            return out;
          }
          out += ch;
          i++;
        }
      }
      fail('YAML syntax error (line ' + lineNo + '): unterminated string starting at column ' + (start + 1));
    }

    function readValue(stopChars) {
      skipWs();
      if (i >= len) fail('YAML syntax error (line ' + lineNo + '): unexpected end of flow expression.');
      const ch = str[i];
      if (ch === '[') return readArray();
      if (ch === '{') return readObject();
      if (ch === '\'' || ch === '"') return readQuoted(ch);
      const start = i;
      while (i < len && stopChars.indexOf(str[i]) === -1) i++;
      const token = str.slice(start, i).trim();
      return parseScalar(token);
    }

    function readArray() {
      i++; // '['
      const arr = [];
      skipWs();
      if (i < len && str[i] === ']') { i++; return arr; }
      while (i < len) {
        arr.push(readValue(',]'));
        skipWs();
        if (i < len && str[i] === ',') {
          i++;
          skipWs();
          if (i < len && str[i] === ']') { i++; return arr; }
        } else if (i < len && str[i] === ']') {
          i++;
          return arr;
        } else {
          fail('YAML syntax error (line ' + lineNo + '): expected "," or "]" in flow sequence.');
        }
      }
      fail('YAML syntax error (line ' + lineNo + '): unclosed "[" in flow sequence.');
    }

    function readObject() {
      i++; // '{'
      const obj = {};
      skipWs();
      if (i < len && str[i] === '}') { i++; return obj; }
      while (i < len) {
        skipWs();
        let key;
        if (str[i] === '\'' || str[i] === '"') {
          key = readQuoted(str[i]);
        } else {
          const kStart = i;
          while (i < len && str[i] !== ':' && str[i] !== '}' && str[i] !== ',') i++;
          key = str.slice(kStart, i).trim();
        }
        skipWs();
        if (i >= len || str[i] !== ':') {
          fail('YAML syntax error (line ' + lineNo + '): expected ":" after key "' + key + '" in flow mapping.');
        }
        i++; // ':'
        const val = readValue(',}');
        if (key !== '') safeSet(obj, String(key), val);
        skipWs();
        if (i < len && str[i] === ',') {
          i++;
          skipWs();
          if (i < len && str[i] === '}') { i++; return obj; }
        } else if (i < len && str[i] === '}') {
          i++;
          return obj;
        } else {
          fail('YAML syntax error (line ' + lineNo + '): expected "," or "}" in flow mapping.');
        }
      }
      fail('YAML syntax error (line ' + lineNo + '): unclosed "{" in flow mapping.');
    }

    const val = readValue('');
    skipWs();
    if (i < len) {
      const trailing = stripInlineComment(str.slice(i));
      if (trailing.trim()) {
        fail('YAML syntax error (line ' + lineNo + '): unexpected trailing token "' + trailing.trim().slice(0, 32) + '".');
      }
    }
    return val;
  }

  function parseInlineValue(rest, lineNo) {
    const cleaned = stripInlineComment(rest).trim();
    if (cleaned === '') return null;
    if (cleaned[0] === '[' || cleaned[0] === '{') {
      return parseFlowCollection(cleaned, lineNo);
    }
    return parseScalar(cleaned);
  }

  function parseSimpleYaml(yamlText, lineMapOut) {
    if (typeof yamlText !== 'string') fail('YAML input must be a string.');
    const trimmed = yamlText.trim();
    if (!trimmed) fail('YAML input is empty.');
    if (yamlText.length > MAX_INPUT) fail('Input exceeds 2 MB safety cap.');

    // Fast path for strict JSON (valid subset of YAML 1.2)
    if (trimmed[0] === '{' || trimmed[0] === '[') {
      try {
        const parsedJson = JSON.parse(trimmed);
        return parsedJson;
      } catch (jsonErr) {
        // Only fall back to YAML flow parser if input contains unquoted keys or YAML features;
        // malformed JSON like "{bad" will still fail strictly in parseFlowCollection.
        if (trimmed.indexOf('\n') === -1) {
          return parseFlowCollection(trimmed, 1);
        }
        fail('Invalid JSON/YAML: ' + jsonErr.message);
      }
    }

    const rawLines = yamlText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const lines = rawLines.map((raw, idx) => {
      const expanded = raw.replace(/^\t+/, (m) => '  '.repeat(m.length));
      let indent = 0;
      while (indent < expanded.length && expanded[indent] === ' ') indent++;
      const content = expanded.slice(indent);
      return { raw: expanded, indent, content, lineNo: idx + 1 };
    });

    const state = {
      lines,
      pos: 0,
      pushed: [],
      lineMap: lineMapOut instanceof Map ? lineMapOut : null
    };

    function peekRaw() {
      if (state.pushed.length) return state.pushed[state.pushed.length - 1];
      return state.pos < state.lines.length ? state.lines[state.pos] : null;
    }

    function nextRaw() {
      if (state.pushed.length) return state.pushed.pop();
      return state.pos < state.lines.length ? state.lines[state.pos++] : null;
    }

    function isIgnorable(line) {
      if (!line) return false;
      const c = line.content.trim();
      if (c === '' || c[0] === '#') return true;
      if ((c === '---' || c === '...') && line.indent === 0) return true;
      return false;
    }

    function skipIgnorable() {
      while (true) {
        const l = peekRaw();
        if (!l || !isIgnorable(l)) break;
        nextRaw();
      }
    }

    function recordLine(pathStr, lineNo) {
      if (state.lineMap && pathStr && !state.lineMap.has(pathStr)) {
        state.lineMap.set(pathStr, lineNo);
      }
    }

    function readBlockScalar(header, parentIndent) {
      const style = header[0]; // '|' or '>'
      const chomp = header.includes('-') ? 'strip' : header.includes('+') ? 'keep' : 'clip';
      const collected = [];
      let blockIndent = null;

      while (state.pos < state.lines.length) {
        const line = state.lines[state.pos];
        if (line.content.trim() === '') {
          collected.push('');
          state.pos++;
          continue;
        }
        if (blockIndent === null) {
          if (line.indent <= parentIndent) break;
          blockIndent = line.indent;
        }
        if (line.indent < blockIndent) break;
        collected.push(line.raw.slice(blockIndent));
        state.pos++;
      }

      while (chomp !== 'keep' && collected.length > 0 && collected[collected.length - 1] === '') {
        collected.pop();
      }

      let result;
      if (style === '|') {
        result = collected.join('\n');
      } else {
        result = collected.reduce((acc, cur, idx) => {
          if (idx === 0) return cur;
          if (cur === '') return acc + '\n';
          if (collected[idx - 1] === '') return acc + cur;
          return acc + ' ' + cur;
        }, '');
      }
      if (chomp === 'clip' && collected.length > 0) result += '\n';
      return result;
    }

    function parseSequence(seqIndent, pathPrefix) {
      const arr = [];
      let idx = 0;
      while (true) {
        skipIgnorable();
        const line = peekRaw();
        if (!line || line.indent !== seqIndent) break;
        if (!(line.content === '-' || line.content.startsWith('- '))) break;
        nextRaw();

        const afterDash = line.content.slice(1);
        let leadingSpaces = 0;
        while (leadingSpaces < afterDash.length && afterDash[leadingSpaces] === ' ') leadingSpaces++;
        const rest = afterDash.slice(leadingSpaces);
        const itemCol = seqIndent + 1 + leadingSpaces;
        const itemPath = pathPrefix ? pathPrefix + '[' + idx + ']' : '[' + idx + ']';
        recordLine(itemPath, line.lineNo);

        const cleanedRest = stripInlineComment(rest).trim();
        if (cleanedRest === '') {
          skipIgnorable();
          const nxt = peekRaw();
          if (nxt && nxt.indent > seqIndent) {
            arr.push(parseBlock(nxt.indent, itemPath));
          } else {
            arr.push(null);
          }
        } else if (/^[|>][+-]?\d*$/.test(cleanedRest)) {
          arr.push(readBlockScalar(cleanedRest, seqIndent));
        } else if (cleanedRest[0] === '[' || cleanedRest[0] === '{') {
          arr.push(parseFlowCollection(cleanedRest, line.lineNo));
        } else if (findMappingColon(rest) !== -1) {
          state.pushed.push({ raw: line.raw, indent: itemCol, content: rest, lineNo: line.lineNo });
          arr.push(parseMapping(itemCol, itemPath));
        } else {
          arr.push(parseInlineValue(rest, line.lineNo));
        }
        idx++;
      }
      return arr;
    }

    function parseMapping(mapIndent, pathPrefix) {
      const obj = {};
      while (true) {
        skipIgnorable();
        const line = peekRaw();
        if (!line || line.indent !== mapIndent) break;
        if (line.content === '-' || line.content.startsWith('- ')) break;

        const colonIdx = findMappingColon(line.content);
        if (colonIdx === -1) {
          fail('YAML syntax error (line ' + line.lineNo + '): expected "key: value" mapping entry, got "' + line.content.slice(0, 48) + '".');
        }
        nextRaw();

        const rawKey = line.content.slice(0, colonIdx).trim();
        const key = String(unquoteYamlString(rawKey));
        const rawRest = line.content.slice(colonIdx + 1).trim();
        const cleanedRest = stripInlineComment(rawRest).trim();
        const childPath = pathPrefix ? pathPrefix + '.' + key : key;
        recordLine(childPath, line.lineNo);

        let value;
        if (/^[|>][+-]?\d*$/.test(cleanedRest)) {
          value = readBlockScalar(cleanedRest, mapIndent);
        } else if (cleanedRest === '') {
          skipIgnorable();
          const nxt = peekRaw();
          if (nxt && nxt.indent > mapIndent) {
            value = parseBlock(nxt.indent, childPath);
          } else if (nxt && nxt.indent === mapIndent && (nxt.content === '-' || nxt.content.startsWith('- '))) {
            value = parseSequence(mapIndent, childPath);
          } else {
            value = null;
          }
        } else {
          value = parseInlineValue(rawRest, line.lineNo);
        }

        safeSet(obj, key, value);
      }
      return obj;
    }

    function parseBlock(minIndent, pathPrefix) {
      skipIgnorable();
      const line = peekRaw();
      if (!line || line.indent < minIndent) return null;
      if (line.content === '-' || line.content.startsWith('- ')) {
        return parseSequence(line.indent, pathPrefix);
      }
      if (findMappingColon(line.content) !== -1) {
        return parseMapping(line.indent, pathPrefix);
      }
      nextRaw();
      return parseInlineValue(line.content, line.lineNo);
    }

    skipIgnorable();
    const first = peekRaw();
    if (!first) fail('YAML document contains no data.');
    const parsed = parseBlock(first.indent, '');
    skipIgnorable();
    const leftover = peekRaw();
    if (leftover) {
      fail('YAML syntax error (line ' + leftover.lineNo + '): unexpected indentation or token "' + leftover.content.slice(0, 40) + '".');
    }
    return parsed;
  }

  // =========================================================================
  // SOURCE LINE HELPERS & EXTERNAL FORMAT PARSING
  // =========================================================================

  function findLineInText(rawText, tokens) {
    if (typeof rawText !== 'string' || !rawText) return 1;
    const lines = rawText.replace(/\r\n/g, '\n').split('\n');
    const list = (Array.isArray(tokens) ? tokens : [tokens]).filter(Boolean).map(String);
    for (let t = 0; t < list.length; t++) {
      const needle = list[t];
      const quoted = '"' + needle + '"';
      const singleQuoted = '\'' + needle + '\'';
      const yamlKey = needle + ':';
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        if (l.includes(quoted) || l.includes(singleQuoted) || l.includes(yamlKey)) {
          return i + 1;
        }
      }
    }
    return 1;
  }

  function splitMultiDocYaml(rawText) {
    const normalized = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = normalized.split('\n');
    const docs = [];
    let buf = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (/^---\s*$/.test(l)) {
        const joined = buf.join('\n').trim();
        if (joined) docs.push(joined);
        buf = [];
      } else if (/^\.\.\.\s*$/.test(l)) {
        const joined = buf.join('\n').trim();
        if (joined) docs.push(joined);
        buf = [];
      } else {
        buf.push(l);
      }
    }
    const tail = buf.join('\n').trim();
    if (tail) docs.push(tail);
    return docs;
  }

  function isOpenApiObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    if (typeof obj.openapi === 'string' && obj.openapi.trim()) return true;
    if (typeof obj.swagger === 'string' && obj.swagger.trim()) return true;
    if (obj.paths && typeof obj.paths === 'object' && !Array.isArray(obj.paths)) return true;
    return false;
  }

  function isLegacyConsumerOrProvider(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    return (
      typeof obj.endpoint === 'string' ||
      obj.responseRequired != null ||
      obj.responseFields != null ||
      obj.requestSent != null ||
      obj.requestRequired != null ||
      obj.expectedStatus != null
    );
  }

  function isSampleEnvelope(obj) {
    return Boolean(obj && typeof obj === 'object' && obj.appId === 'T131' && obj.input && typeof obj.input === 'object');
  }

  function isPairEnvelope(obj) {
    return Boolean(
      obj && typeof obj === 'object' && !Array.isArray(obj) && (
        (typeof obj.before === 'string' && typeof obj.after === 'string') ||
        (typeof obj.baselineYaml === 'string' && typeof obj.candidateYaml === 'string') ||
        (typeof obj.baseline === 'string' && typeof obj.candidate === 'string')
      )
    );
  }

  function parseSingleDocument(rawText, label) {
    if (typeof rawText !== 'string' || !rawText.trim()) {
      fail((label || 'Document') + ' input is empty.');
    }
    if (rawText.length > MAX_INPUT) {
      fail((label || 'Document') + ' exceeds 2 MB limit.');
    }
    const trimmed = rawText.trim();
    const lineMap = new Map();
    let doc;
    let syntax = 'yaml';
    if (trimmed[0] === '{' || trimmed[0] === '[') {
      try {
        doc = JSON.parse(trimmed);
        syntax = 'json';
      } catch (err) {
        fail((label || 'Document') + ' JSON invalid: ' + err.message);
      }
    } else {
      doc = parseSimpleYaml(rawText, lineMap);
      syntax = 'yaml';
    }
    return { doc, syntax, lineMap, rawText };
  }

  function parseExternalFormat(rawText, filename) {
    if (typeof rawText !== 'string' || !rawText.trim()) {
      fail('Empty contract input' + (filename ? ' (' + filename + ')' : '') + '.');
    }
    const ext = filename ? String(filename).toLowerCase().slice(String(filename).lastIndexOf('.')) : '';
    const multiDocs = splitMultiDocYaml(rawText);

    if (multiDocs.length > 1) {
      const parsedDocs = multiDocs.map((part, idx) => {
        const res = parseSingleDocument(part, 'Document #' + (idx + 1));
        return Object.assign(res, {
          kind: isOpenApiObject(res.doc) ? 'openapi' : 'mock-or-json'
        });
      });
      const openApiDocs = parsedDocs.filter(d => d.kind === 'openapi');
      const otherDocs = parsedDocs.filter(d => d.kind !== 'openapi');
      return {
        format: 'multi-doc-yaml',
        kind: openApiDocs.length >= 2 ? 'openapi-pair' : (openApiDocs.length === 1 && otherDocs.length ? 'openapi-with-mock' : 'multi-doc'),
        filename: filename || 'bundle.yaml',
        docs: parsedDocs,
        input: openApiDocs.length >= 2
          ? {
            baselineYaml: openApiDocs[0].rawText,
            candidateYaml: openApiDocs[1].rawText,
            mockJson: otherDocs[0] ? otherDocs[0].rawText : ''
          }
          : (openApiDocs.length === 1 && otherDocs.length
            ? { before: openApiDocs[0].rawText, after: otherDocs[0].rawText }
            : { before: parsedDocs[0].rawText, after: parsedDocs[1].rawText })
      };
    }

    const single = parseSingleDocument(rawText, filename || 'Input');
    const doc = single.doc;

    if (isSampleEnvelope(doc)) {
      return {
        format: 'sample-envelope',
        kind: 'sample-envelope',
        filename: filename || 'sample.json',
        doc,
        lineMap: single.lineMap,
        input: doc.input
      };
    }

    if (isPairEnvelope(doc)) {
      return {
        format: 'contract-pair-json',
        kind: 'contract-pair',
        filename: filename || 'pair.json',
        doc,
        lineMap: single.lineMap,
        input: doc
      };
    }

    if (isOpenApiObject(doc)) {
      const versionStr = String(doc.openapi || doc.swagger || '3.0');
      const opCount = countOpenApiOperations(doc);
      return {
        format: single.syntax === 'json' || ext === '.json' ? 'openapi-json' : 'openapi-yaml',
        kind: 'openapi',
        openapiVersion: versionStr,
        operationCount: opCount,
        filename: filename || (single.syntax === 'json' ? 'openapi.json' : 'openapi.yaml'),
        doc,
        lineMap: single.lineMap,
        rawText
      };
    }

    if (isLegacyConsumerOrProvider(doc) && !doc.body && !doc.response && !doc.payload) {
      return {
        format: 'contract-json',
        kind: 'legacy-contract',
        filename: filename || 'contract.json',
        doc,
        lineMap: single.lineMap,
        rawText
      };
    }

    return {
      format: single.syntax === 'json' ? 'mock-json' : 'mock-yaml',
      kind: 'mock-fixture',
      filename: filename || 'mock.json',
      doc,
      lineMap: single.lineMap,
      rawText
    };
  }

  // =========================================================================
  // OPENAPI 3.0 / 3.1 SCHEMA RESOLUTION & PAIR DIFF ENGINE
  // =========================================================================

  function countOpenApiOperations(spec) {
    if (!spec || !spec.paths || typeof spec.paths !== 'object') return 0;
    let count = 0;
    Object.values(spec.paths).forEach((pathItem) => {
      if (!pathItem || typeof pathItem !== 'object') return;
      HTTP_METHODS.forEach((m) => {
        if (pathItem[m] && typeof pathItem[m] === 'object') count++;
      });
    });
    return count;
  }

  function decodeJsonPointerToken(tok) {
    return String(tok).replace(/~1/g, '/').replace(/~0/g, '~');
  }

  function resolvePointer(doc, refStr) {
    if (typeof refStr !== 'string' || !refStr.startsWith('#/')) {
      return { target: null, pointerPath: null };
    }
    const parts = refStr.slice(2).split('/').map(decodeJsonPointerToken);
    let cur = doc;
    for (let i = 0; i < parts.length; i++) {
      if (!cur || typeof cur !== 'object' || !Object.prototype.hasOwnProperty.call(cur, parts[i])) {
        return { target: null, pointerPath: parts.join('.') };
      }
      cur = cur[parts[i]];
    }
    return { target: cur, pointerPath: parts.join('.') };
  }

  function resolveSchema(doc, schema, seen, refMeta) {
    if (!schema || typeof schema !== 'object') return null;
    const visited = seen ? new Set(seen) : new Set();
    let current = schema;

    if (typeof current.$ref === 'string') {
      const refStr = current.$ref;
      if (visited.has(refStr)) return { type: 'object', _circularRef: refStr };
      visited.add(refStr);
      const resolved = resolvePointer(doc, refStr);
      if (!resolved.target || typeof resolved.target !== 'object') {
        if (refMeta && Array.isArray(refMeta.unresolved)) {
          refMeta.unresolved.push(refStr);
        }
        return { _unresolvedRef: refStr };
      }
      if (refMeta) refMeta.lastPointer = resolved.pointerPath;
      const merged = Object.assign({}, resolved.target);
      Object.keys(current).forEach((k) => {
        if (k !== '$ref') safeSet(merged, k, current[k]);
      });
      current = resolveSchema(doc, merged, visited, refMeta);
    }

    if (current && Array.isArray(current.allOf)) {
      const combined = { type: 'object', properties: {}, required: [] };
      const reqSet = new Set();
      current.allOf.forEach((sub) => {
        const rSub = resolveSchema(doc, sub, visited, refMeta);
        if (!rSub || typeof rSub !== 'object') return;
        if (rSub.type && !combined.type) combined.type = rSub.type;
        if (rSub.properties && typeof rSub.properties === 'object') {
          Object.keys(rSub.properties).forEach((pk) => {
            safeSet(combined.properties, pk, rSub.properties[pk]);
          });
        }
        if (Array.isArray(rSub.required)) {
          rSub.required.forEach((rk) => reqSet.add(String(rk)));
        }
        if (Array.isArray(rSub.enum) && !combined.enum) combined.enum = rSub.enum.slice();
        if (rSub.nullable) combined.nullable = true;
      });
      if (current.properties && typeof current.properties === 'object') {
        Object.keys(current.properties).forEach((pk) => {
          safeSet(combined.properties, pk, current.properties[pk]);
        });
      }
      if (Array.isArray(current.required)) {
        current.required.forEach((rk) => reqSet.add(String(rk)));
      }
      combined.required = Array.from(reqSet);
      if (current.nullable) combined.nullable = true;
      return combined;
    }

    return current;
  }

  function extractSchemaTypes(schema) {
    const types = new Set();
    if (!schema || typeof schema !== 'object') return types;
    if (Array.isArray(schema.type)) {
      schema.type.forEach((t) => { if (typeof t === 'string') types.add(t.toLowerCase()); });
    } else if (typeof schema.type === 'string') {
      types.add(schema.type.toLowerCase());
    } else if (schema.properties && typeof schema.properties === 'object') {
      types.add('object');
    } else if (schema.items && typeof schema.items === 'object') {
      types.add('array');
    }
    if (schema.nullable === true) types.add('null');
    return types;
  }

  function formatSchemaType(schema) {
    if (!schema || typeof schema !== 'object') return 'any';
    if (Array.isArray(schema.enum) && schema.enum.length > 0) {
      return 'enum:' + schema.enum.map(String).join('|');
    }
    const types = Array.from(extractSchemaTypes(schema));
    if (!types.length) return 'any';
    const base = types.join(' | ');
    if (types.length === 1 && types[0] === 'array' && schema.items) {
      return 'array<' + formatSchemaType(schema.items) + '>';
    }
    return base;
  }

  function isResponseTypeCompatible(baseSchema, candSchema) {
    const bTypes = extractSchemaTypes(baseSchema);
    const cTypes = extractSchemaTypes(candSchema);
    if (!bTypes.size || !cTypes.size) return true;
    // Every type candidate may emit must be accepted by a consumer built against baseline
    for (const ct of cTypes) {
      if (bTypes.has(ct)) continue;
      // Narrowing number -> integer in response is wire-compatible (all ints are numbers)
      if (ct === 'integer' && bTypes.has('number')) continue;
      return false;
    }
    return true;
  }

  function isRequestTypeCompatible(baseSchema, candSchema) {
    const bTypes = extractSchemaTypes(baseSchema);
    const cTypes = extractSchemaTypes(candSchema);
    if (!bTypes.size || !cTypes.size) return true;
    // Every type a consumer might send under baseline must still be accepted by candidate
    for (const bt of bTypes) {
      if (cTypes.has(bt)) continue;
      // Widening integer -> number in request is wire-compatible
      if (bt === 'integer' && cTypes.has('number')) continue;
      return false;
    }
    return true;
  }

  function extractJsonMediaSchema(contentObj) {
    if (!contentObj || typeof contentObj !== 'object') return null;
    if (contentObj['application/json'] && contentObj['application/json'].schema) {
      return contentObj['application/json'].schema;
    }
    const keys = Object.keys(contentObj);
    const jsonKey = keys.find(k => k.toLowerCase().includes('json'));
    if (jsonKey && contentObj[jsonKey] && contentObj[jsonKey].schema) {
      return contentObj[jsonKey].schema;
    }
    if (keys.length && contentObj[keys[0]] && contentObj[keys[0]].schema) {
      return contentObj[keys[0]].schema;
    }
    return null;
  }

  function extractOperations(spec) {
    const ops = new Map();
    if (!spec || !spec.paths || typeof spec.paths !== 'object') return ops;

    Object.entries(spec.paths).forEach(([routePath, pathItem]) => {
      if (!pathItem || typeof pathItem !== 'object') return;
      const pathParams = Array.isArray(pathItem.parameters) ? pathItem.parameters : [];

      HTTP_METHODS.forEach((method) => {
        const op = pathItem[method];
        if (!op || typeof op !== 'object') return;
        const epKey = method.toUpperCase() + ' ' + routePath;

        // Merge path-level + operation-level parameters
        const paramMap = new Map();
        pathParams.concat(Array.isArray(op.parameters) ? op.parameters : []).forEach((rawP) => {
          const p = rawP && rawP.$ref ? resolveSchema(spec, rawP) : rawP;
          if (!p || typeof p !== 'object' || !p.name) return;
          const pKey = String(p.in || 'query') + ':' + String(p.name);
          paramMap.set(pKey, {
            name: String(p.name),
            in: String(p.in || 'query'),
            required: Boolean(p.required || p.in === 'path'),
            schema: p.schema ? resolveSchema(spec, p.schema) : { type: p.type || 'string' }
          });
        });

        // Request body
        let requestBody = null;
        if (op.requestBody && typeof op.requestBody === 'object') {
          const rb = op.requestBody.$ref ? resolveSchema(spec, op.requestBody) : op.requestBody;
          const rawRbSchema = rb && rb.content ? extractJsonMediaSchema(rb.content) : null;
          const refMeta = { lastPointer: null, unresolved: [] };
          requestBody = {
            required: Boolean(rb && rb.required),
            schema: rawRbSchema ? resolveSchema(spec, rawRbSchema, null, refMeta) : null,
            schemaPointer: refMeta.lastPointer,
            unresolvedRefs: refMeta.unresolved
          };
        }

        // Responses
        const responses = new Map();
        if (op.responses && typeof op.responses === 'object') {
          Object.entries(op.responses).forEach(([statusCode, rawResp]) => {
            const resp = rawResp && rawResp.$ref ? resolveSchema(spec, rawResp) : rawResp;
            const rawRespSchema = resp && resp.content ? extractJsonMediaSchema(resp.content) : null;
            const refMeta = { lastPointer: null, unresolved: [] };
            responses.set(String(statusCode), {
              status: String(statusCode),
              description: resp && resp.description ? String(resp.description) : '',
              schema: rawRespSchema ? resolveSchema(spec, rawRespSchema, null, refMeta) : null,
              schemaPointer: refMeta.lastPointer,
              unresolvedRefs: refMeta.unresolved
            });
          });
        }

        ops.set(epKey, {
          endpoint: epKey,
          method: method.toUpperCase(),
          path: routePath,
          parameters: paramMap,
          requestBody,
          responses
        });
      });
    });

    return ops;
  }

  function lookupLine(lineMap, rawText, pointerCandidates, fallbackTokens) {
    if (lineMap instanceof Map) {
      for (let i = 0; i < pointerCandidates.length; i++) {
        const key = pointerCandidates[i];
        if (key && lineMap.has(key)) return lineMap.get(key);
      }
    }
    return findLineInText(rawText, fallbackTokens);
  }

  function diffOpenApiSpecs(baselineInput, candidateInput, optionalMocks, options) {
    const opts = options || {};
    const baseParsed = typeof baselineInput === 'string'
      ? parseSingleDocument(baselineInput, 'Baseline OpenAPI')
      : { doc: baselineInput, lineMap: opts.baselineLineMap || new Map(), rawText: opts.baselineRaw || '' };
    const candParsed = typeof candidateInput === 'string'
      ? parseSingleDocument(candidateInput, 'Candidate OpenAPI')
      : { doc: candidateInput, lineMap: opts.candidateLineMap || new Map(), rawText: opts.candidateRaw || '' };

    const baseDoc = baseParsed.doc;
    const candDoc = candParsed.doc;
    if (!isOpenApiObject(baseDoc)) fail('Baseline input is not a valid OpenAPI 3.0/3.1 document.');
    if (!isOpenApiObject(candDoc)) fail('Candidate input is not a valid OpenAPI 3.0/3.1 document.');

    const baseUri = opts.baselineUri || 'baseline.openapi.yaml';
    const candUri = opts.candidateUri || 'candidate.openapi.yaml';
    const mockUri = opts.mockUri || 'mock.fixture.json';

    const baseOps = extractOperations(baseDoc);
    const candOps = extractOperations(candDoc);

    const findings = [];
    const domainRows = [];
    const additiveFields = [];
    const unreferencedFields = [];
    const removedPropsByEndpoint = new Map();
    let breaking = 0;

    function candLine(pointers, tokens) {
      return lookupLine(candParsed.lineMap, candParsed.rawText, pointers, tokens);
    }

    function baseLine(pointers, tokens) {
      return lookupLine(baseParsed.lineMap, baseParsed.rawText, pointers, tokens);
    }

    // Track unresolved $refs in candidate
    candOps.forEach((cOp) => {
      if (cOp.requestBody && cOp.requestBody.unresolvedRefs.length) {
        cOp.requestBody.unresolvedRefs.forEach((ref) => {
          findings.push(finding(
            'medium',
            'Unresolved $ref in requestBody on ' + cOp.endpoint + ': ' + ref,
            'Candidate OpenAPI schema references `' + ref + '`, which does not exist in `#/components`.',
            cOp.endpoint,
            {
              ruleId: 'T131-OPENAPI-UNRESOLVED-REF',
              uri: candUri,
              startLine: candLine(['paths.' + cOp.path + '.' + cOp.method.toLowerCase()], [ref, cOp.path]),
              fixPatch: 'Define the missing schema component at `' + ref + '` or fix the `$ref` pointer.'
            }
          ));
        });
      }
      cOp.responses.forEach((resp, status) => {
        if (resp.unresolvedRefs.length) {
          resp.unresolvedRefs.forEach((ref) => {
            findings.push(finding(
              'medium',
              'Unresolved $ref in response ' + status + ' on ' + cOp.endpoint + ': ' + ref,
              'Candidate OpenAPI response references `' + ref + '`, which does not exist in `#/components`.',
              cOp.endpoint,
              {
                ruleId: 'T131-OPENAPI-UNRESOLVED-REF',
                uri: candUri,
                startLine: candLine(['paths.' + cOp.path + '.' + cOp.method.toLowerCase()], [ref, cOp.path]),
                fixPatch: 'Add the missing schema definition at `' + ref + '`.'
              }
            ));
          });
        }
      });
    });

    function diffResponseSchema(bRaw, cRaw, ep, status, propPrefix, candSchemaPointer, depth) {
      if (depth > 8) return;
      const bSchema = resolveSchema(baseDoc, bRaw);
      const cSchema = resolveSchema(candDoc, cRaw);
      if (!bSchema || !cSchema) return;

      const bProps = bSchema.properties && typeof bSchema.properties === 'object' ? bSchema.properties : null;
      const cProps = cSchema.properties && typeof cSchema.properties === 'object' ? cSchema.properties : null;

      if (bProps && cProps) {
        let endpointMissingCount = 0;
        const removedSet = removedPropsByEndpoint.get(ep) || new Set();

        Object.entries(bProps).forEach(([propName, bPropRaw]) => {
          const fullProp = propPrefix ? (propPrefix + '.' + propName) : propName;
          const checkLabel = ep + ' [' + status + '] Res.' + fullProp;
          const bProp = resolveSchema(baseDoc, bPropRaw);
          const bTypeStr = formatSchemaType(bProp);

          if (!Object.prototype.hasOwnProperty.call(cProps, propName)) {
            breaking++;
            endpointMissingCount++;
            removedSet.add(fullProp);
            removedPropsByEndpoint.set(ep, removedSet);
            const ptr = candSchemaPointer ? candSchemaPointer + '.properties' : 'paths.' + ep.split(' ')[1];
            findings.push(finding(
              'critical',
              'Response property removed on ' + ep + ' [' + status + ']: ' + fullProp,
              'Baseline emits `' + fullProp + '` (' + bTypeStr + ') in HTTP ' + status + ', but candidate removed or renamed it.',
              ep,
              {
                ruleId: 'T131-OPENAPI-RES-FIELD-REMOVED',
                uri: candUri,
                startLine: candLine([ptr, 'paths.' + ep.split(' ')[1]], [propName, ep.split(' ')[1]]),
                fixPatch: 'Restore `' + fullProp + '` (or maintain a deprecated alias alongside the renamed field) until consumers migrate.'
              }
            ));
            domainRows.push({ check: checkLabel, consumer: bTypeStr, provider: 'MISSING', verdict: 'BREAKING' });
            return;
          }

          const cProp = resolveSchema(candDoc, cProps[propName]);
          const cTypeStr = formatSchemaType(cProp);
          const propPtr = candSchemaPointer ? candSchemaPointer + '.properties.' + propName : '';
          const lineNo = candLine([propPtr], [propName]);

          // Check enum removal first when both have enum
          if (Array.isArray(bProp && bProp.enum) && Array.isArray(cProp && cProp.enum)) {
            const cSet = new Set(cProp.enum.map(String));
            const dropped = bProp.enum.map(String).filter(v => !cSet.has(v));
            if (dropped.length) {
              breaking++;
              findings.push(finding(
                'high',
                'Response enum value(s) removed on ' + ep + ' Res.' + fullProp + ': ' + dropped.join(', '),
                'Baseline enum allowed `' + dropped.join(', ') + '` on `' + fullProp + '`, removed in candidate.',
                fullProp,
                {
                  ruleId: 'T131-OPENAPI-ENUM-REMOVED',
                  uri: candUri,
                  startLine: lineNo,
                  fixPatch: 'Keep `' + dropped.join(', ') + '` in `' + fullProp + '` enum until consumers stop handling those variants.'
                }
              ));
              domainRows.push({ check: checkLabel, consumer: bTypeStr, provider: cTypeStr, verdict: 'ENUM NARROWED' });
              return;
            }
          }

          if (!isResponseTypeCompatible(bProp, cProp)) {
            breaking++;
            findings.push(finding(
              'critical',
              'Response type changed incompatibly on ' + ep + ' Res.' + fullProp + ': ' + bTypeStr + ' -> ' + cTypeStr,
              'Candidate changed `' + fullProp + '` from `' + bTypeStr + '` to `' + cTypeStr + '`, breaking consumer deserialization.',
              fullProp,
              {
                ruleId: 'T131-OPENAPI-RES-TYPE-BREAK',
                uri: candUri,
                startLine: lineNo,
                fixPatch: 'Revert `' + fullProp + '` to `' + bTypeStr + '` or introduce a new versioned field.'
              }
            ));
            domainRows.push({ check: checkLabel, consumer: bTypeStr, provider: cTypeStr, verdict: 'TYPE BREAK' });
            return;
          }

          // Recurse into nested objects or array items
          if (bProp && cProp && bProp.properties && cProp.properties) {
            diffResponseSchema(bProp, cProp, ep, status, fullProp, propPtr, depth + 1);
          } else if (bProp && cProp && bProp.items && cProp.items) {
            diffResponseSchema(bProp.items, cProp.items, ep, status, fullProp + '[]', propPtr ? propPtr + '.items' : '', depth + 1);
          } else {
            domainRows.push({ check: checkLabel, consumer: bTypeStr, provider: cTypeStr, verdict: 'Compatible' });
          }
        });

        // Additive / potential rename fields in candidate
        Object.entries(cProps).forEach(([propName, cPropRaw]) => {
          if (!Object.prototype.hasOwnProperty.call(bProps, propName)) {
            const fullProp = propPrefix ? (propPrefix + '.' + propName) : propName;
            const cProp = resolveSchema(candDoc, cPropRaw);
            const entry = { field: ep + ' · ' + fullProp, type: formatSchemaType(cProp) };
            if (endpointMissingCount > 0) unreferencedFields.push(entry);
            else additiveFields.push(entry);
          }
        });
      } else if (bSchema.items && cSchema.items) {
        diffResponseSchema(bSchema.items, cSchema.items, ep, status, (propPrefix || 'body') + '[]', candSchemaPointer ? candSchemaPointer + '.items' : '', depth + 1);
      } else if (!isResponseTypeCompatible(bSchema, cSchema)) {
        breaking++;
        const bTypeStr = formatSchemaType(bSchema);
        const cTypeStr = formatSchemaType(cSchema);
        findings.push(finding(
          'critical',
          'Response body type changed on ' + ep + ' [' + status + ']: ' + bTypeStr + ' -> ' + cTypeStr,
          'Candidate changed response payload type from `' + bTypeStr + '` to `' + cTypeStr + '`.',
          ep,
          {
            ruleId: 'T131-OPENAPI-RES-TYPE-BREAK',
            uri: candUri,
            startLine: candLine([candSchemaPointer || ''], [ep.split(' ')[1]]),
            fixPatch: 'Preserve `' + bTypeStr + '` response schema for HTTP ' + status + '.'
          }
        ));
        domainRows.push({ check: ep + ' [' + status + '] Res.body', consumer: bTypeStr, provider: cTypeStr, verdict: 'TYPE BREAK' });
      }
    }

    function diffRequestSchema(bRaw, cRaw, ep, propPrefix, candSchemaPointer, depth) {
      if (depth > 8) return;
      const bSchema = resolveSchema(baseDoc, bRaw);
      const cSchema = resolveSchema(candDoc, cRaw);
      if (!cSchema) return;

      const bReq = new Set(Array.isArray(bSchema && bSchema.required) ? bSchema.required.map(String) : []);
      const cReq = Array.isArray(cSchema.required) ? cSchema.required.map(String) : [];
      const bProps = bSchema && bSchema.properties && typeof bSchema.properties === 'object' ? bSchema.properties : {};
      const cProps = cSchema.properties && typeof cSchema.properties === 'object' ? cSchema.properties : {};

      cReq.forEach((reqKey) => {
        if (!bReq.has(reqKey)) {
          breaking++;
          const fullProp = propPrefix ? (propPrefix + '.' + reqKey) : reqKey;
          const cProp = resolveSchema(candDoc, cProps[reqKey]);
          const propPtr = candSchemaPointer ? candSchemaPointer + '.properties.' + reqKey : '';
          findings.push(finding(
            'critical',
            'New required request field added on ' + ep + ': ' + fullProp,
            'Candidate requires `' + fullProp + '` (' + formatSchemaType(cProp) + ') in request body, breaking existing consumers that omit it.',
            ep,
            {
              ruleId: 'T131-OPENAPI-REQ-REQUIRED-ADDED',
              uri: candUri,
              startLine: candLine([candSchemaPointer ? candSchemaPointer + '.required' : '', propPtr], [reqKey]),
              fixPatch: 'Make `' + fullProp + '` optional with a server-side default before enforcing it as required.'
            }
          ));
          domainRows.push({
            check: ep + ' Req.' + fullProp,
            consumer: Object.prototype.hasOwnProperty.call(bProps, reqKey) ? 'optional' : '(omitted)',
            provider: 'required (' + formatSchemaType(cProp) + ')',
            verdict: 'BREAKING'
          });
        }
      });

      Object.entries(bProps).forEach(([propName, bPropRaw]) => {
        if (!Object.prototype.hasOwnProperty.call(cProps, propName)) return;
        const fullProp = propPrefix ? (propPrefix + '.' + propName) : propName;
        const bProp = resolveSchema(baseDoc, bPropRaw);
        const cProp = resolveSchema(candDoc, cProps[propName]);
        const propPtr = candSchemaPointer ? candSchemaPointer + '.properties.' + propName : '';

        if (Array.isArray(bProp && bProp.enum) && Array.isArray(cProp && cProp.enum)) {
          const cSet = new Set(cProp.enum.map(String));
          const dropped = bProp.enum.map(String).filter(v => !cSet.has(v));
          if (dropped.length) {
            breaking++;
            findings.push(finding(
              'high',
              'Request enum value(s) removed on ' + ep + ' Req.' + fullProp + ': ' + dropped.join(', '),
              'Candidate no longer accepts request enum value(s) `' + dropped.join(', ') + '` on `' + fullProp + '`.',
              fullProp,
              {
                ruleId: 'T131-OPENAPI-ENUM-REMOVED',
                uri: candUri,
                startLine: candLine([propPtr], [propName]),
                fixPatch: 'Continue accepting `' + dropped.join(', ') + '` on `' + fullProp + '` during deprecation window.'
              }
            ));
            domainRows.push({ check: ep + ' Req.' + fullProp, consumer: formatSchemaType(bProp), provider: formatSchemaType(cProp), verdict: 'ENUM NARROWED' });
          }
        } else if (!isRequestTypeCompatible(bProp, cProp)) {
          breaking++;
          findings.push(finding(
            'critical',
            'Request field type narrowed/changed on ' + ep + ' Req.' + fullProp + ': ' + formatSchemaType(bProp) + ' -> ' + formatSchemaType(cProp),
            'Candidate request schema rejects baseline `' + formatSchemaType(bProp) + '` payloads for `' + fullProp + '`.',
            fullProp,
            {
              ruleId: 'T131-OPENAPI-REQ-TYPE-BREAK',
              uri: candUri,
              startLine: candLine([propPtr], [propName]),
              fixPatch: 'Keep accepting `' + formatSchemaType(bProp) + '` on request field `' + fullProp + '`.'
            }
          ));
          domainRows.push({ check: ep + ' Req.' + fullProp, consumer: formatSchemaType(bProp), provider: formatSchemaType(cProp), verdict: 'TYPE BREAK' });
        } else if (bProp && cProp && bProp.properties && cProp.properties) {
          diffRequestSchema(bProp, cProp, ep, fullProp, propPtr, depth + 1);
        }
      });
    }

    // Compare every baseline operation against candidate
    baseOps.forEach((bOp, ep) => {
      const cOp = candOps.get(ep);
      if (!cOp) {
        breaking++;
        findings.push(finding(
          'critical',
          'Endpoint removed in candidate spec: ' + ep,
          'Baseline defines `' + ep + '`, which was removed from candidate OpenAPI paths.',
          ep,
          {
            ruleId: 'T131-OPENAPI-ENDPOINT-REMOVED',
            uri: candUri,
            startLine: candLine(['paths.' + bOp.path, 'paths'], [bOp.path, 'paths']),
            fixPatch: 'Restore `' + ep + '` or mark it `deprecated: true` with a migration timeline before deletion.'
          }
        ));
        domainRows.push({ check: ep, consumer: 'Endpoint defined', provider: 'REMOVED', verdict: 'BREAKING' });
        return;
      }

      const opPointer = 'paths.' + bOp.path + '.' + bOp.method.toLowerCase();

      // 1. Check required request parameters added or type broken
      cOp.parameters.forEach((cParam, pKey) => {
        const bParam = bOp.parameters.get(pKey);
        if (cParam.required && (!bParam || !bParam.required)) {
          breaking++;
          findings.push(finding(
            'critical',
            'New required request parameter on ' + ep + ': ' + cParam.name + ' (' + cParam.in + ')',
            'Candidate requires ' + cParam.in + ' parameter `' + cParam.name + '`, breaking consumers that do not send it.',
            ep,
            {
              ruleId: 'T131-OPENAPI-PARAM-REQUIRED-ADDED',
              uri: candUri,
              startLine: candLine([opPointer + '.parameters'], [cParam.name, bOp.path]),
              fixPatch: 'Set `required: false` on parameter `' + cParam.name + '` and provide a default value.'
            }
          ));
          domainRows.push({
            check: ep + ' Req.param.' + cParam.name + ' (' + cParam.in + ')',
            consumer: bParam ? 'optional' : '(omitted)',
            provider: 'required (' + formatSchemaType(cParam.schema) + ')',
            verdict: 'BREAKING'
          });
        } else if (bParam && !isRequestTypeCompatible(bParam.schema, cParam.schema)) {
          breaking++;
          findings.push(finding(
            'high',
            'Parameter type changed incompatibly on ' + ep + ': ' + cParam.name,
            'Parameter `' + cParam.name + '` (' + cParam.in + ') changed from `' + formatSchemaType(bParam.schema) + '` to `' + formatSchemaType(cParam.schema) + '`.',
            ep,
            {
              ruleId: 'T131-OPENAPI-PARAM-TYPE-BREAK',
              uri: candUri,
              startLine: candLine([opPointer + '.parameters'], [cParam.name]),
              fixPatch: 'Preserve parameter type `' + formatSchemaType(bParam.schema) + '` for `' + cParam.name + '`.'
            }
          ));
          domainRows.push({
            check: ep + ' Req.param.' + cParam.name,
            consumer: formatSchemaType(bParam.schema),
            provider: formatSchemaType(cParam.schema),
            verdict: 'TYPE BREAK'
          });
        }
      });

      // 2. Check requestBody requirements & fields
      if (cOp.requestBody && cOp.requestBody.required && (!bOp.requestBody || !bOp.requestBody.required)) {
        breaking++;
        findings.push(finding(
          'critical',
          'Request body became mandatory on ' + ep,
          'Candidate marks `requestBody.required: true` where baseline allowed omitting the body.',
          ep,
          {
            ruleId: 'T131-OPENAPI-REQ-BODY-REQUIRED',
            uri: candUri,
            startLine: candLine([opPointer + '.requestBody'], ['requestBody', bOp.path]),
            fixPatch: 'Keep `requestBody.required: false` for backward compatibility.'
          }
        ));
        domainRows.push({ check: ep + ' Req.body', consumer: 'optional', provider: 'required', verdict: 'BREAKING' });
      }
      if (cOp.requestBody && cOp.requestBody.schema) {
        diffRequestSchema(
          bOp.requestBody ? bOp.requestBody.schema : null,
          cOp.requestBody.schema,
          ep,
          '',
          cOp.requestBody.schemaPointer,
          0
        );
      }

      // 3. Check responses (status removals & response schema diffs)
      bOp.responses.forEach((bResp, status) => {
        const cResp = cOp.responses.get(status);
        if (!cResp) {
          breaking++;
          findings.push(finding(
            'high',
            'HTTP status code ' + status + ' removed on ' + ep,
            'Baseline declares HTTP `' + status + '` response on `' + ep + '`, removed in candidate spec.',
            'status-drift',
            {
              ruleId: 'T131-OPENAPI-STATUS-REMOVED',
              uri: candUri,
              startLine: candLine([opPointer + '.responses', opPointer], ['responses', bOp.path]),
              fixPatch: 'Retain HTTP ' + status + ' response definition on `' + ep + '`.'
            }
          ));
          domainRows.push({
            check: ep + ' HTTP Status ' + status,
            consumer: 'HTTP ' + status,
            provider: 'REMOVED',
            verdict: 'DRIFT (High)'
          });
          return;
        }

        if (bResp.schema && cResp.schema) {
          diffResponseSchema(bResp.schema, cResp.schema, ep, status, '', cResp.schemaPointer, 0);
        } else if (bResp.schema && !cResp.schema) {
          breaking++;
          findings.push(finding(
            'critical',
            'Response body schema removed on ' + ep + ' [' + status + ']',
            'Baseline returned a JSON payload for HTTP ' + status + ', but candidate omitted the response schema.',
            ep,
            {
              ruleId: 'T131-OPENAPI-RES-FIELD-REMOVED',
              uri: candUri,
              startLine: candLine([opPointer + '.responses.' + status], [status, bOp.path]),
              fixPatch: 'Restore the response JSON schema for HTTP ' + status + '.'
            }
          ));
          domainRows.push({ check: ep + ' [' + status + '] Res.body', consumer: formatSchemaType(bResp.schema), provider: 'MISSING', verdict: 'BREAKING' });
        } else {
          domainRows.push({ check: ep + ' HTTP Status ' + status, consumer: 'HTTP ' + status, provider: 'HTTP ' + status, verdict: 'Compatible' });
        }
      });
    });

    // Record purely additive new endpoints in candidate
    candOps.forEach((cOp, ep) => {
      if (!baseOps.has(ep)) {
        additiveFields.push({ field: ep, type: 'New Endpoint' });
      }
    });

    // Absorbed T140 Mock Auditor pass if mocks provided
    let mockAudit = null;
    if (optionalMocks != null && String(typeof optionalMocks === 'string' ? optionalMocks : 'obj').trim() !== '') {
      mockAudit = auditMockAgainstSpec(candDoc, optionalMocks, {
        specLineMap: candParsed.lineMap,
        specRaw: candParsed.rawText,
        mockUri,
        removedPropsByEndpoint
      });
      mockAudit.findings.forEach((f) => findings.push(f));
      mockAudit.domainRows.forEach((r) => domainRows.push(r));
    }

    const totalOps = baseOps.size;
    const firstEp = baseOps.keys().next().value || candOps.keys().next().value || 'OpenAPI Spec';
    const epMetricVal = totalOps > 1 ? (firstEp + ' (+' + (totalOps - 1) + ' ops)') : firstEp;
    const mockIssues = mockAudit ? mockAudit.issueCount : 0;

    const metrics = [
      { label: 'Endpoint', value: epMetricVal },
      { label: 'Checks evaluated', value: String(domainRows.length) },
      { label: 'Breaking diffs', value: String(breaking), tone: breaking ? 'bad' : 'good' },
      mockAudit
        ? { label: 'Mock drift', value: String(mockIssues), tone: mockIssues ? 'bad' : 'good' }
        : { label: 'Additive fields', value: String(additiveFields.length), tone: 'good' }
    ];

    const summaryParts = [
      'Diffed OpenAPI ' + String(candDoc.openapi || baseDoc.openapi || '3.x') + ' across ' + totalOps + ' endpoint(s): ' + breaking + ' breaking wire change(s)'
    ];
    if (mockAudit) {
      summaryParts.push(mockIssues + ' mock drift issue(s) across ' + mockAudit.mocksChecked + ' mock fixture(s)');
    }

    return finalize(
      summaryParts.join(' and ') + '.',
      metrics,
      findings,
      {
        engineMode: 'openapi-diff',
        openapiVersion: String(candDoc.openapi || baseDoc.openapi || '3.1.0'),
        domainTitle: mockAudit
          ? 'OpenAPI 3.x Contract Diff & T140 Mock Drift Matrix'
          : 'OpenAPI 3.x Wire Contract Compatibility Matrix',
        domainColumns: [
          { key: 'check', label: 'Contract / Mock Path' },
          { key: 'consumer', label: 'Baseline / Mock' },
          { key: 'provider', label: 'Candidate OpenAPI' },
          { key: 'verdict', label: 'Verdict' }
        ],
        domainRows,
        additiveFields,
        unreferencedFields,
        mockAudit: mockAudit
          ? { mocksChecked: mockAudit.mocksChecked, issueCount: mockAudit.issueCount, phantomCount: mockAudit.phantomCount, missingRequiredCount: mockAudit.missingRequiredCount, typeMismatchCount: mockAudit.typeMismatchCount }
          : null,
        sourceMeta: { baselineUri: baseUri, candidateUri: candUri, mockUri: mockAudit ? mockUri : null }
      }
    );
  }

  // =========================================================================
  // ABSORBED T140 MOCK AUDITOR (MSW / JSON FIXTURES VS OPENAPI / PROVIDER)
  // =========================================================================

  function jsValueType(v) {
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
    return typeof v;
  }

  function valueMatchesSchemaType(val, schema) {
    const allowed = extractSchemaTypes(schema);
    if (!allowed.size) return true;
    const vt = jsValueType(val);
    if (allowed.has(vt)) return true;
    if (vt === 'integer' && allowed.has('number')) return true;
    return false;
  }

  function normalizeMockEntries(mockInput) {
    let rawText = '';
    let parsed = mockInput;
    if (typeof mockInput === 'string') {
      rawText = mockInput;
      const trimmed = mockInput.trim();
      if (!trimmed) return { entries: [], rawText: '' };
      try {
        parsed = JSON.parse(trimmed);
      } catch (err) {
        fail('Mock fixture JSON invalid: ' + err.message);
      }
    } else if (mockInput && typeof mockInput === 'object') {
      try { rawText = JSON.stringify(mockInput, null, 2); } catch (_) { rawText = ''; }
    } else {
      return { entries: [], rawText: '' };
    }

    const entries = [];
    const ENVELOPE_KEYS = new Set(['endpoint', 'method', 'path', 'status', 'statusCode', 'headers', 'body', 'response', 'payload', 'name', 'description']);
    function pushEnvelope(item, fallbackName) {
      if (!item || typeof item !== 'object') return;
      const ep = item.endpoint || (item.method && item.path ? (String(item.method).toUpperCase() + ' ' + item.path) : null);
      const status = item.status != null ? String(item.status) : (item.statusCode != null ? String(item.statusCode) : null);
      const hasBodyKey = Object.prototype.hasOwnProperty.call(item, 'body')
        || Object.prototype.hasOwnProperty.call(item, 'response')
        || Object.prototype.hasOwnProperty.call(item, 'payload');
      const rawBody = Object.prototype.hasOwnProperty.call(item, 'body')
        ? item.body
        : Object.prototype.hasOwnProperty.call(item, 'response')
          ? item.response
          : Object.prototype.hasOwnProperty.call(item, 'payload')
            ? item.payload
            : null;
      const keys = Object.keys(item);
      const isEnvelope = Boolean(ep) || (hasBodyKey && rawBody !== null && typeof rawBody === 'object' && keys.every((k) => ENVELOPE_KEYS.has(k)));
      if (isEnvelope) {
        entries.push({
          label: ep || fallbackName || 'Mock Fixture',
          endpoint: ep ? String(ep).trim() : null,
          status,
          body: hasBodyKey ? rawBody : item
        });
      } else {
        entries.push({
          label: fallbackName || 'Mock Fixture',
          endpoint: null,
          status: null,
          body: item
        });
      }
    }

    if (Array.isArray(parsed)) {
      parsed.forEach((item, i) => pushEnvelope(item, 'Mock #' + (i + 1)));
    } else if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.mocks)) {
        parsed.mocks.forEach((item, i) => pushEnvelope(item, 'Mock #' + (i + 1)));
      } else {
        const keys = Object.keys(parsed);
        const looksLikeEndpointMap = keys.length > 0 && keys.every(k => /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\//i.test(k));
        if (looksLikeEndpointMap) {
          keys.forEach((k) => {
            const val = parsed[k];
            if (val && typeof val === 'object' && (Object.prototype.hasOwnProperty.call(val, 'body') || Object.prototype.hasOwnProperty.call(val, 'response'))) {
              pushEnvelope(Object.assign({ endpoint: k }, val), k);
            } else {
              entries.push({ label: k, endpoint: k, status: null, body: val });
            }
          });
        } else {
          pushEnvelope(parsed, 'Mock Fixture');
        }
      }
    }

    return { entries, rawText };
  }

  function findBestMatchingOperation(ops, mockBody) {
    let best = null;
    let bestScore = -1;
    const mockKeys = mockBody && typeof mockBody === 'object' && !Array.isArray(mockBody) ? Object.keys(mockBody) : [];

    ops.forEach((op) => {
      const respEntries = Array.from(op.responses.entries());
      const preferred = respEntries.find(([st, r]) => st.startsWith('2') && r.schema) || respEntries.find(([, r]) => r.schema);
      if (!preferred) return;
      const [status, resp] = preferred;
      const schemaProps = resp.schema && resp.schema.properties ? Object.keys(resp.schema.properties) : [];
      const overlap = mockKeys.filter(k => schemaProps.includes(k)).length;
      if (overlap > bestScore) {
        bestScore = overlap;
        best = { op, status, resp };
      }
    });
    return best;
  }

  function auditMockAgainstSpec(specInput, mockInput, options) {
    const opts = options || {};
    const specParsed = typeof specInput === 'string'
      ? parseSingleDocument(specInput, 'OpenAPI Spec')
      : { doc: specInput, lineMap: opts.specLineMap || new Map(), rawText: opts.specRaw || '' };
    const doc = specParsed.doc;
    if (!isOpenApiObject(doc)) fail('Target specification must be a valid OpenAPI 3.0/3.1 document.');

    const { entries, rawText: mockRaw } = normalizeMockEntries(mockInput);
    const mockUri = opts.mockUri || 'mock.fixture.json';
    const removedByEp = opts.removedPropsByEndpoint instanceof Map ? opts.removedPropsByEndpoint : new Map();
    const ops = extractOperations(doc);

    const findings = [];
    const domainRows = [];
    let issueCount = 0;
    let phantomCount = 0;
    let missingRequiredCount = 0;
    let typeMismatchCount = 0;

    function validateNode(mockVal, rawSchema, ep, propPath, depth) {
      if (depth > 8) return;
      const schema = resolveSchema(doc, rawSchema);
      if (!schema || typeof schema !== 'object') return;

      const labelPrefix = 'Mock ' + ep + ' Res.';

      // Check primitive/container type mismatch
      if (!valueMatchesSchemaType(mockVal, schema)) {
        issueCount++;
        typeMismatchCount++;
        const mType = jsValueType(mockVal);
        const sType = formatSchemaType(schema);
        const fieldName = propPath || 'body';
        findings.push(finding(
          'critical',
          'Drifted mock type mismatch on ' + ep + ' Res.' + fieldName + ': mock `' + mType + '` vs schema `' + sType + '`',
          'Test mock supplies `' + mType + '` (`' + clip(JSON.stringify(mockVal), 60) + '`) for `' + fieldName + '`, but OpenAPI requires `' + sType + '`.',
          'mock-drift',
          {
            ruleId: 'T131-MOCK-TYPE-MISMATCH',
            uri: mockUri,
            startLine: findLineInText(mockRaw, [fieldName.split('.').pop()]),
            fixPatch: 'Update mock property `' + fieldName + '` to a valid `' + sType + '` value.'
          }
        ));
        domainRows.push({ check: labelPrefix + fieldName, consumer: 'mock:' + mType, provider: sType, verdict: 'TYPE BREAK' });
        return;
      }

      // Check enum validity on scalar
      if (Array.isArray(schema.enum) && schema.enum.length > 0 && mockVal !== null && typeof mockVal !== 'object') {
        const allowedSet = new Set(schema.enum.map(String));
        if (!allowedSet.has(String(mockVal))) {
          issueCount++;
          const fieldName = propPath || 'body';
          findings.push(finding(
            'high',
            'Drifted mock uses invalid/removed enum value on ' + ep + ' Res.' + fieldName + ': `' + String(mockVal) + '`',
            'Mock value `' + String(mockVal) + '` is not in candidate enum [' + schema.enum.join(', ') + '].',
            'mock-drift',
            {
              ruleId: 'T131-MOCK-ENUM-INVALID',
              uri: mockUri,
              startLine: findLineInText(mockRaw, [fieldName.split('.').pop(), String(mockVal)]),
              fixPatch: 'Replace mock value `' + String(mockVal) + '` with one of: ' + schema.enum.join(', ') + '.'
            }
          ));
          domainRows.push({
            check: labelPrefix + fieldName,
            consumer: 'mock:' + String(mockVal),
            provider: 'enum:' + schema.enum.join('|'),
            verdict: 'MOCK DRIFT'
          });
          return;
        }
      }

      // Object validation
      if (mockVal && typeof mockVal === 'object' && !Array.isArray(mockVal)) {
        const props = schema.properties && typeof schema.properties === 'object' ? schema.properties : null;
        const requiredList = Array.isArray(schema.required) ? schema.required.map(String) : [];
        const removedSet = removedByEp.get(ep) || new Set();

        if (props) {
          // 1. Phantom / stale mock fields not in candidate schema
          const allowExtra = schema.additionalProperties === true || (schema.additionalProperties && typeof schema.additionalProperties === 'object');
          Object.keys(mockVal).forEach((k) => {
            const childPath = propPath ? (propPath + '.' + k) : k;
            if (!Object.prototype.hasOwnProperty.call(props, k)) {
              if (!allowExtra) {
                issueCount++;
                phantomCount++;
                const wasRemoved = removedSet.has(childPath);
                findings.push(finding(
                  'critical',
                  (wasRemoved ? 'Stale mock carries removed field' : 'Phantom mock property missing from OpenAPI') + ' on ' + ep + ': `' + childPath + '`',
                  'Test mock defines `' + childPath + '` (' + jsValueType(mockVal[k]) + '), which does not exist in the candidate OpenAPI response schema.',
                  'mock-drift',
                  {
                    ruleId: 'T131-MOCK-PHANTOM-FIELD',
                    uri: mockUri,
                    startLine: findLineInText(mockRaw, [k]),
                    fixPatch: 'Remove stale property `' + childPath + '` from the test mock fixture.'
                  }
                ));
                domainRows.push({
                  check: labelPrefix + childPath,
                  consumer: 'mock:' + jsValueType(mockVal[k]),
                  provider: wasRemoved ? 'REMOVED' : 'PHANTOM',
                  verdict: 'MOCK DRIFT'
                });
              }
            } else {
              validateNode(mockVal[k], props[k], ep, childPath, depth + 1);
            }
          });

          // 2. Missing required fields from candidate schema
          requiredList.forEach((reqKey) => {
            const childPath = propPath ? (propPath + '.' + reqKey) : reqKey;
            if (!Object.prototype.hasOwnProperty.call(mockVal, reqKey)) {
              issueCount++;
              missingRequiredCount++;
              const reqSchema = resolveSchema(doc, props[reqKey]);
              const reqType = formatSchemaType(reqSchema);
              findings.push(finding(
                'critical',
                'Drifted mock missing required response field on ' + ep + ': `' + childPath + '`',
                'Candidate OpenAPI schema requires `' + childPath + '` (' + reqType + '), but the test mock fixture omits it.',
                'mock-drift',
                {
                  ruleId: 'T131-MOCK-MISSING-REQUIRED',
                  uri: mockUri,
                  startLine: findLineInText(mockRaw, ['body', ep]),
                  fixPatch: 'Add required field `' + childPath + '` (' + reqType + ') to the test mock fixture.'
                }
              ));
              domainRows.push({
                check: labelPrefix + childPath,
                consumer: '(missing in mock)',
                provider: 'required (' + reqType + ')',
                verdict: 'MOCK DRIFT'
              });
            }
          });
        }
        return;
      }

      // Array validation
      if (Array.isArray(mockVal) && schema.items) {
        mockVal.slice(0, 20).forEach((elItem, idx) => {
          validateNode(elItem, schema.items, ep, (propPath || 'body') + '[' + idx + ']', depth + 1);
        });
        return;
      }

      // Aligned leaf property
      if (propPath) {
        domainRows.push({
          check: labelPrefix + propPath,
          consumer: 'mock:' + jsValueType(mockVal),
          provider: formatSchemaType(schema),
          verdict: 'Compatible'
        });
      }
    }

    entries.forEach((entry) => {
      let targetOp = null;
      let targetStatus = entry.status;
      let targetResp = null;

      if (entry.endpoint) {
        const normalizedEp = entry.endpoint.replace(/\s+/g, ' ').trim();
        const matchKey = Array.from(ops.keys()).find(k => k.toLowerCase() === normalizedEp.toLowerCase());
        if (!matchKey) {
          issueCount++;
          findings.push(finding(
            'critical',
            'Drifted mock targets removed/unknown endpoint: ' + normalizedEp,
            'Test mock fixture stubs `' + normalizedEp + '`, which does not exist in candidate OpenAPI spec.',
            'mock-drift',
            {
              ruleId: 'T131-MOCK-ENDPOINT-REMOVED',
              uri: mockUri,
              startLine: findLineInText(mockRaw, [normalizedEp, 'endpoint']),
              fixPatch: 'Delete or update the stale mock handler for `' + normalizedEp + '`.'
            }
          ));
          domainRows.push({ check: 'Mock ' + normalizedEp, consumer: 'mock stub', provider: 'MISSING ENDPOINT', verdict: 'MOCK DRIFT' });
          return;
        }
        targetOp = ops.get(matchKey);
        if (targetStatus) {
          targetResp = targetOp.responses.get(targetStatus);
          if (!targetResp) {
            issueCount++;
            findings.push(finding(
              'high',
              'Drifted mock HTTP status ' + targetStatus + ' missing from OpenAPI on ' + targetOp.endpoint,
              'Mock fixture returns HTTP `' + targetStatus + '` for `' + targetOp.endpoint + '`, which is not declared in candidate OpenAPI responses.',
              'mock-drift',
              {
                ruleId: 'T131-MOCK-STATUS-MISMATCH',
                uri: mockUri,
                startLine: findLineInText(mockRaw, ['status', targetStatus]),
                fixPatch: 'Update mock HTTP status to one of: ' + Array.from(targetOp.responses.keys()).join(', ') + '.'
              }
            ));
            domainRows.push({ check: 'Mock ' + targetOp.endpoint + ' Status', consumer: 'mock:' + targetStatus, provider: Array.from(targetOp.responses.keys()).join('|') || 'NONE', verdict: 'DRIFT (High)' });
            return;
          }
        } else {
          const preferred = Array.from(targetOp.responses.entries()).find(([st, r]) => st.startsWith('2') && r.schema)
            || Array.from(targetOp.responses.entries()).find(([, r]) => r.schema);
          if (preferred) {
            targetStatus = preferred[0];
            targetResp = preferred[1];
          }
        }
      } else {
        const matched = findBestMatchingOperation(ops, entry.body);
        if (matched) {
          targetOp = matched.op;
          targetStatus = matched.status;
          targetResp = matched.resp;
        }
      }

      if (targetOp && targetResp && targetResp.schema) {
        validateNode(entry.body, targetResp.schema, targetOp.endpoint, '', 0);
      }
    });

    return {
      mocksChecked: entries.length,
      issueCount,
      phantomCount,
      missingRequiredCount,
      typeMismatchCount,
      findings,
      domainRows
    };
  }

  function auditMockAgainstLegacyProvider(prov, mockInput, mockUri) {
    const { entries, rawText: mockRaw } = normalizeMockEntries(mockInput);
    const findings = [];
    const domainRows = [];
    let issueCount = 0;
    const ep = String(prov.endpoint || 'API Endpoint');
    const provFields = prov.responseFields && typeof prov.responseFields === 'object' ? prov.responseFields : {};

    entries.forEach((entry) => {
      const body = entry.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) return;

      if (entry.status != null && prov.status != null && Number(entry.status) !== Number(prov.status)) {
        issueCount++;
        findings.push(finding(
          'high',
          'Drifted mock HTTP status on ' + ep + ': mock ' + entry.status + ' vs provider ' + prov.status,
          'Mock fixture stubs HTTP ' + entry.status + ' while provider returns HTTP ' + prov.status + '.',
          'mock-drift',
          {
            ruleId: 'T131-MOCK-STATUS-MISMATCH',
            uri: mockUri || 'mock.fixture.json',
            startLine: findLineInText(mockRaw, ['status', String(entry.status)]),
            fixPatch: 'Update mock fixture status to ' + prov.status + '.'
          }
        ));
        domainRows.push({ check: 'Mock ' + ep + ' Status', consumer: 'mock:' + entry.status, provider: String(prov.status), verdict: 'DRIFT (High)' });
      }

      Object.keys(body).forEach((k) => {
        if (!Object.prototype.hasOwnProperty.call(provFields, k)) {
          issueCount++;
          findings.push(finding(
            'critical',
            'Phantom mock property missing from provider on ' + ep + ': `' + k + '`',
            'Mock defines `' + k + '` (' + jsValueType(body[k]) + '), which provider does not serve.',
            'mock-drift',
            {
              ruleId: 'T131-MOCK-PHANTOM-FIELD',
              uri: mockUri || 'mock.fixture.json',
              startLine: findLineInText(mockRaw, [k]),
              fixPatch: 'Remove stale field `' + k + '` from test mock.'
            }
          ));
          domainRows.push({ check: 'Mock Res.' + k, consumer: 'mock:' + jsValueType(body[k]), provider: 'PHANTOM', verdict: 'MOCK DRIFT' });
        } else {
          const pType = String(provFields[k]);
          const val = body[k];
          const mType = jsValueType(val);
          if (pType.startsWith('enum:')) {
            const allowed = pType.slice(5).split('|').filter(Boolean);
            if (!allowed.includes(String(val))) {
              issueCount++;
              findings.push(finding(
                'high',
                'Drifted mock enum value on Res.' + k + ': `' + String(val) + '`',
                'Mock uses `' + String(val) + '`, which is not in provider enum `' + pType + '`.',
                'mock-drift',
                {
                  ruleId: 'T131-MOCK-ENUM-INVALID',
                  uri: mockUri || 'mock.fixture.json',
                  startLine: findLineInText(mockRaw, [k, String(val)]),
                  fixPatch: 'Update mock `' + k + '` to one of: ' + allowed.join(', ') + '.'
                }
              ));
              domainRows.push({ check: 'Mock Res.' + k, consumer: 'mock:' + String(val), provider: pType, verdict: 'MOCK DRIFT' });
            } else {
              domainRows.push({ check: 'Mock Res.' + k, consumer: 'mock:' + String(val), provider: pType, verdict: 'Compatible' });
            }
          } else {
            const matches = (pType === 'number' && (mType === 'number' || mType === 'integer')) || mType === pType;
            if (!matches) {
              issueCount++;
              findings.push(finding(
                'critical',
                'Drifted mock type mismatch on Res.' + k + ': mock `' + mType + '` vs provider `' + pType + '`',
                'Mock sets `' + k + '` as `' + mType + '`, while provider serves `' + pType + '`.',
                'mock-drift',
                {
                  ruleId: 'T131-MOCK-TYPE-MISMATCH',
                  uri: mockUri || 'mock.fixture.json',
                  startLine: findLineInText(mockRaw, [k]),
                  fixPatch: 'Update mock `' + k + '` to type `' + pType + '`.'
                }
              ));
              domainRows.push({ check: 'Mock Res.' + k, consumer: 'mock:' + mType, provider: pType, verdict: 'TYPE BREAK' });
            } else {
              domainRows.push({ check: 'Mock Res.' + k, consumer: 'mock:' + mType, provider: pType, verdict: 'Compatible' });
            }
          }
        }
      });

      Object.keys(provFields).forEach((pk) => {
        if (!Object.prototype.hasOwnProperty.call(body, pk)) {
          issueCount++;
          findings.push(finding(
            'critical',
            'Drifted mock missing provider response field: `' + pk + '`',
            'Provider serves `' + pk + '` (' + provFields[pk] + '), omitted from mock fixture.',
            'mock-drift',
            {
              ruleId: 'T131-MOCK-MISSING-REQUIRED',
              uri: mockUri || 'mock.fixture.json',
              startLine: findLineInText(mockRaw, ['body', ep]),
              fixPatch: 'Add `' + pk + '` (' + provFields[pk] + ') to the test mock fixture.'
            }
          ));
          domainRows.push({ check: 'Mock Res.' + pk, consumer: '(missing in mock)', provider: String(provFields[pk]), verdict: 'MOCK DRIFT' });
        }
      });
    });

    return { mocksChecked: entries.length, issueCount, findings, domainRows };
  }

  // =========================================================================
  // LEGACY CONSUMER-VS-PROVIDER ENGINE + UNIFIED RUN ENTRYPOINT
  // =========================================================================

  function runLegacyConsumerProvider(cons, prov, rawBefore, rawAfter, optionalMock, uris) {
    const findings = [];
    const domainRows = [];
    let breaking = 0;
    const ep = String(cons.endpoint || prov.endpoint || 'API Endpoint');
    const provUri = (uris && uris.providerUri) || 'provider-contract.json';

    if (cons.expectedStatus != null && prov.status != null && Number(cons.expectedStatus) !== Number(prov.status)) {
      breaking++;
      findings.push(finding(
        'high',
        'HTTP status code drift on ' + ep,
        'Consumer expects HTTP ' + cons.expectedStatus + ' but provider returns HTTP ' + prov.status + '.',
        'status-drift',
        {
          ruleId: 'T131-HTTP-STATUS-DRIFT',
          uri: provUri,
          startLine: findLineInText(rawAfter, ['status']),
          fixPatch: 'Align provider response status with consumer expectation HTTP ' + cons.expectedStatus + ' or version the endpoint.'
        }
      ));
      domainRows.push({ check: 'HTTP Status', consumer: String(cons.expectedStatus), provider: String(prov.status), verdict: 'DRIFT (High)' });
    }

    const sent = new Set(Array.isArray(cons.requestSent) ? cons.requestSent : []);
    const reqByProv = Array.isArray(prov.requestRequired) ? prov.requestRequired : [];
    reqByProv.forEach((reqKey) => {
      if (!sent.has(reqKey)) {
        breaking++;
        findings.push(finding(
          'critical',
          'New mandatory request field breaks consumer: ' + reqKey,
          'Provider requires "' + reqKey + '" in request payload, which consumer does not send.',
          ep,
          {
            ruleId: 'T131-REQ-REQUIRED-ADDED',
            uri: provUri,
            startLine: findLineInText(rawAfter, [reqKey, 'requestRequired']),
            fixPatch: 'Make `' + reqKey + '` optional with a server-side default until all consumers send it.'
          }
        ));
        domainRows.push({ check: 'Req.' + reqKey, consumer: '(omitted)', provider: 'required', verdict: 'BREAKING' });
      }
    });

    const respReq = cons.responseRequired && typeof cons.responseRequired === 'object' ? cons.responseRequired : {};
    const provFields = prov.responseFields && typeof prov.responseFields === 'object' ? prov.responseFields : {};
    Object.entries(respReq).forEach(([field, cTypeRaw]) => {
      const cType = String(cTypeRaw);
      const pType = provFields[field] != null ? String(provFields[field]) : null;
      if (pType == null) {
        breaking++;
        findings.push(finding(
          'critical',
          'Required consumer response field missing: ' + field,
          'Consumer reads `' + field + '` (' + cType + '), but provider omitted or renamed it.',
          ep,
          {
            ruleId: 'T131-RES-FIELD-REMOVED',
            uri: provUri,
            startLine: findLineInText(rawAfter, ['responseFields']),
            fixPatch: 'Restore `' + field + '` (' + cType + ') as an alias in the provider response payload.'
          }
        ));
        domainRows.push({ check: 'Res.' + field, consumer: cType, provider: 'MISSING', verdict: 'BREAKING' });
      } else if (cType.startsWith('enum:') && pType.startsWith('enum:')) {
        const cSet = cType.slice(5).split('|').filter(Boolean);
        const pSet = new Set(pType.slice(5).split('|').filter(Boolean));
        const dropped = cSet.filter(v => !pSet.has(v));
        if (dropped.length) {
          breaking++;
          findings.push(finding(
            'high',
            'Enum variant(s) removed on ' + field + ': ' + dropped.join(', '),
            'Consumer handles `' + dropped.join(', ') + '` which provider removed.',
            field,
            {
              ruleId: 'T131-RES-ENUM-REMOVED',
              uri: provUri,
              startLine: findLineInText(rawAfter, [field]),
              fixPatch: 'Retain enum variant(s) `' + dropped.join(', ') + '` on `' + field + '` until consumers migrate.'
            }
          ));
          domainRows.push({ check: 'Res.' + field, consumer: cType, provider: pType, verdict: 'ENUM NARROWED' });
        } else {
          domainRows.push({ check: 'Res.' + field, consumer: cType, provider: pType, verdict: 'Compatible' });
        }
      } else if (cType !== pType) {
        breaking++;
        findings.push(finding(
          'critical',
          'Wire type mutation on ' + field + ': ' + cType + ' -> ' + pType,
          'Provider changed `' + field + '` from ' + cType + ' to ' + pType + '.',
          field,
          {
            ruleId: 'T131-RES-TYPE-MUTATION',
            uri: provUri,
            startLine: findLineInText(rawAfter, [field]),
            fixPatch: 'Keep `' + field + '` serialized as `' + cType + '` or add a versioned sibling field.'
          }
        ));
        domainRows.push({ check: 'Res.' + field, consumer: cType, provider: pType, verdict: 'TYPE BREAK' });
      } else {
        domainRows.push({ check: 'Res.' + field, consumer: cType, provider: pType, verdict: 'Compatible' });
      }
    });

    let mockAudit = null;
    if (optionalMock && String(optionalMock).trim()) {
      mockAudit = auditMockAgainstLegacyProvider(prov, optionalMock, (uris && uris.mockUri) || 'mock.fixture.json');
      mockAudit.findings.forEach((f) => findings.push(f));
      mockAudit.domainRows.forEach((r) => domainRows.push(r));
    }

    const metrics = [
      { label: 'Endpoint', value: ep },
      { label: 'Checks evaluated', value: String(domainRows.length) },
      { label: 'Breaking diffs', value: String(breaking), tone: breaking ? 'bad' : 'good' },
      mockAudit
        ? { label: 'Mock drift', value: String(mockAudit.issueCount), tone: mockAudit.issueCount ? 'bad' : 'good' }
        : { label: 'Additive fields', value: String(Math.max(0, Object.keys(provFields).length - Object.keys(respReq).length)), tone: 'good' }
    ];

    return finalize(
      'Verified contract for ' + ep + ': ' + breaking + ' breaking/drift issue(s) across ' + domainRows.length + ' assertion(s)' +
        (mockAudit ? (' (' + mockAudit.issueCount + ' mock drift issue(s))') : '') + '.',
      metrics,
      findings,
      {
        engineMode: 'legacy-contract',
        domainTitle: mockAudit
          ? 'Consumer vs Provider Contract & Mock Drift Matrix'
          : 'Consumer vs Provider Contract Compatibility Matrix',
        domainColumns: [
          { key: 'check', label: 'Contract Path' },
          { key: 'consumer', label: 'Consumer Expects' },
          { key: 'provider', label: 'Provider Serves' },
          { key: 'verdict', label: 'Verdict' }
        ],
        domainRows,
        mockAudit: mockAudit ? { mocksChecked: mockAudit.mocksChecked, issueCount: mockAudit.issueCount } : null
      }
    );
  }

  function runSingleOpenApiWithMock(specParsed, mockRaw, uris) {
    const mockAudit = auditMockAgainstSpec(specParsed.doc, mockRaw, {
      specLineMap: specParsed.lineMap,
      specRaw: specParsed.rawText,
      mockUri: (uris && uris.mockUri) || 'mock.fixture.json'
    });
    const ops = extractOperations(specParsed.doc);
    const firstEp = ops.keys().next().value || 'OpenAPI Spec';
    const epMetricVal = ops.size > 1 ? (firstEp + ' (+' + (ops.size - 1) + ' ops)') : firstEp;

    return finalize(
      'Audited ' + mockAudit.mocksChecked + ' test mock fixture(s) against OpenAPI ' + String(specParsed.doc.openapi || '3.x') + ': ' + mockAudit.issueCount + ' drift issue(s) detected.',
      [
        { label: 'Endpoint', value: epMetricVal },
        { label: 'Checks evaluated', value: String(mockAudit.domainRows.length) },
        { label: 'Mock drift', value: String(mockAudit.issueCount), tone: mockAudit.issueCount ? 'bad' : 'good' },
        { label: 'Phantom keys', value: String(mockAudit.phantomCount), tone: mockAudit.phantomCount ? 'bad' : 'good' }
      ],
      mockAudit.findings,
      {
        engineMode: 'openapi-mock-audit',
        openapiVersion: String(specParsed.doc.openapi || '3.1.0'),
        domainTitle: 'T140 Mock Drift vs OpenAPI 3.x Schema Matrix',
        domainColumns: [
          { key: 'check', label: 'Mock Path' },
          { key: 'consumer', label: 'Mock Fixture' },
          { key: 'provider', label: 'OpenAPI Schema' },
          { key: 'verdict', label: 'Verdict' }
        ],
        domainRows: mockAudit.domainRows,
        mockAudit: {
          mocksChecked: mockAudit.mocksChecked,
          issueCount: mockAudit.issueCount,
          phantomCount: mockAudit.phantomCount,
          missingRequiredCount: mockAudit.missingRequiredCount,
          typeMismatchCount: mockAudit.typeMismatchCount
        }
      }
    );
  }

  function runSingleOpenApiSpec(specParsed, uri) {
    const ops = extractOperations(specParsed.doc);
    const findings = [];
    const domainRows = [];
    ops.forEach((op) => {
      let respCount = 0;
      op.responses.forEach((resp, status) => {
        respCount++;
        if (resp.unresolvedRefs.length) {
          resp.unresolvedRefs.forEach((ref) => {
            findings.push(finding(
              'medium',
              'Unresolved $ref on ' + op.endpoint + ' [' + status + ']: ' + ref,
              'Response references `' + ref + '`, which is missing from `#/components`.',
              op.endpoint,
              {
                ruleId: 'T131-OPENAPI-UNRESOLVED-REF',
                uri: uri || 'openapi.yaml',
                startLine: findLineInText(specParsed.rawText, [ref, op.path]),
                fixPatch: 'Define schema `' + ref + '` under `components.schemas`.'
              }
            ));
          });
        }
        domainRows.push({
          check: op.endpoint + ' [' + status + ']',
          consumer: 'HTTP ' + status,
          provider: resp.schema ? formatSchemaType(resp.schema) : (resp.description || 'empty body'),
          verdict: resp.unresolvedRefs.length ? 'DRIFT (Medium)' : 'Compatible'
        });
      });
      if (!respCount) {
        findings.push(finding(
          'medium',
          'Operation missing responses block: ' + op.endpoint,
          'OpenAPI operation `' + op.endpoint + '` declares zero response definitions.',
          op.endpoint,
          {
            ruleId: 'T131-OPENAPI-STATUS-REMOVED',
            uri: uri || 'openapi.yaml',
            startLine: findLineInText(specParsed.rawText, [op.path]),
            fixPatch: 'Add at least one 2xx response definition to `' + op.endpoint + '`.'
          }
        ));
      }
    });
    const firstEp = ops.keys().next().value || 'OpenAPI Spec';
    const epMetricVal = ops.size > 1 ? (firstEp + ' (+' + (ops.size - 1) + ' ops)') : firstEp;

    return finalize(
      'Validated OpenAPI ' + String(specParsed.doc.openapi || '3.x') + ' specification (' + ops.size + ' operation(s)): ' + findings.length + ' structural issue(s).',
      [
        { label: 'Endpoint', value: epMetricVal },
        { label: 'Checks evaluated', value: String(domainRows.length) },
        { label: 'Breaking diffs', value: '0', tone: 'good' },
        { label: 'Operations', value: String(ops.size), tone: 'good' }
      ],
      findings,
      {
        engineMode: 'openapi-single',
        openapiVersion: String(specParsed.doc.openapi || '3.1.0'),
        domainTitle: 'OpenAPI 3.x Surface Inventory',
        domainColumns: [
          { key: 'check', label: 'Operation / Status' },
          { key: 'consumer', label: 'Status' },
          { key: 'provider', label: 'Response Schema' },
          { key: 'verdict', label: 'Verdict' }
        ],
        domainRows
      }
    );
  }

  function runEngine(input, uris) {
    if (input == null) fail('Provide Consumer and Provider contracts or OpenAPI specs.');

    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!trimmed) fail('Contract input cannot be empty.');
      const parsedExt = parseExternalFormat(trimmed, (uris && uris.sourceUri) || 'contract-input');
      if (parsedExt.kind === 'sample-envelope' || parsedExt.kind === 'contract-pair' || parsedExt.kind === 'openapi-pair' || parsedExt.kind === 'openapi-with-mock') {
        return runEngine(parsedExt.input, uris);
      }
      if (parsedExt.kind === 'openapi') {
        return runSingleOpenApiSpec(
          { doc: parsedExt.doc, lineMap: parsedExt.lineMap, rawText: trimmed },
          (uris && uris.sourceUri) || parsedExt.filename
        );
      }
      fail('Provide two contracts (Consumer/Provider JSON or Baseline/Candidate OpenAPI YAML separated by ---).');
    }

    if (typeof input !== 'object' || Array.isArray(input)) {
      fail('Provide Consumer and Provider contracts.');
    }

    if (isSampleEnvelope(input)) {
      return runEngine(input.input, uris);
    }

    const beforeRaw = input.baselineYaml != null
      ? input.baselineYaml
      : input.baseline != null
        ? input.baseline
        : input.before;
    const afterRaw = input.candidateYaml != null
      ? input.candidateYaml
      : input.candidate != null
        ? input.candidate
        : input.after;
    const mockRaw = input.mockJson != null
      ? input.mockJson
      : input.mocks != null
        ? input.mocks
        : '';

    // Single spec + mock mode
    if ((beforeRaw == null || String(beforeRaw).trim() === '') && input.spec != null && mockRaw) {
      const specP = typeof input.spec === 'string'
        ? parseSingleDocument(input.spec, 'OpenAPI Spec')
        : { doc: input.spec, lineMap: new Map(), rawText: '' };
      return runSingleOpenApiWithMock(specP, mockRaw, uris);
    }

    if (typeof beforeRaw !== 'string' || typeof afterRaw !== 'string') {
      fail('Both contracts must be YAML or JSON strings.');
    }
    if (!beforeRaw.trim() || !afterRaw.trim()) {
      fail('Both Consumer/Baseline and Provider/Candidate inputs are required.');
    }
    if (beforeRaw.length > MAX_INPUT || afterRaw.length > MAX_INPUT) {
      fail('Contract input exceeds 2 MB.');
    }

    const left = parseSingleDocument(beforeRaw, 'Consumer / Baseline');
    const right = parseSingleDocument(afterRaw, 'Provider / Candidate');

    if (!left.doc || typeof left.doc !== 'object' || Array.isArray(left.doc)) {
      fail('Consumer / Baseline contract must be a JSON or YAML object.');
    }
    if (!right.doc || typeof right.doc !== 'object' || Array.isArray(right.doc)) {
      fail('Provider / Candidate contract must be a JSON or YAML object.');
    }

    const leftIsOpenApi = isOpenApiObject(left.doc);
    const rightIsOpenApi = isOpenApiObject(right.doc);

    if (leftIsOpenApi && rightIsOpenApi) {
      return diffOpenApiSpecs(left.doc, right.doc, mockRaw || null, {
        baselineLineMap: left.lineMap,
        baselineRaw: beforeRaw,
        candidateLineMap: right.lineMap,
        candidateRaw: afterRaw,
        baselineUri: (uris && uris.baselineUri) || 'baseline.openapi.yaml',
        candidateUri: (uris && uris.candidateUri) || 'candidate.openapi.yaml',
        mockUri: (uris && uris.mockUri) || 'mock.fixture.json'
      });
    }

    if (leftIsOpenApi && !rightIsOpenApi) {
      return runSingleOpenApiWithMock(left, afterRaw, { mockUri: (uris && uris.mockUri) || (uris && uris.candidateUri) || 'mock.fixture.json' });
    }
    if (!leftIsOpenApi && rightIsOpenApi) {
      return runSingleOpenApiWithMock(right, beforeRaw, { mockUri: (uris && uris.mockUri) || (uris && uris.baselineUri) || 'mock.fixture.json' });
    }

    return runLegacyConsumerProvider(left.doc, right.doc, beforeRaw, afterRaw, mockRaw || null, {
      providerUri: (uris && uris.candidateUri) || (uris && uris.sourceUri) || 'provider-contract.json',
      mockUri: (uris && uris.mockUri) || 'mock.fixture.json'
    });
  }

  // =========================================================================
  // WAVE 1.5 ASYNC ARTIFACT ANALYZER + OASIS SARIF 2.1.0 + PR MARKDOWN
  // =========================================================================

  function decodeFileEntry(entry, index) {
    if (typeof entry === 'string') {
      return { name: 'artifact-' + (index + 1), text: entry };
    }
    if (!entry || typeof entry !== 'object') {
      fail('Invalid file entry at index ' + index + '.');
    }
    const name = String(entry.name || entry.filename || ('artifact-' + (index + 1)));
    if (typeof entry.text === 'string') return { name, text: entry.text };
    if (typeof entry.content === 'string') return { name, text: entry.content };
    if (entry.bytes != null) {
      if (typeof TextDecoder !== 'undefined') {
        const view = entry.bytes instanceof Uint8Array ? entry.bytes : new Uint8Array(entry.bytes);
        return { name, text: new TextDecoder('utf-8').decode(view) };
      }
      if (typeof Buffer !== 'undefined') {
        return { name, text: Buffer.from(entry.bytes).toString('utf8') };
      }
    }
    fail('File entry "' + name + '" has neither text nor bytes.');
  }

  function findingsToDiagnostics(findings, fallbackUri) {
    return (findings || []).map((f, idx) => {
      const rawSev = String(f.severity || 'medium').toLowerCase();
      const severity = (rawSev === 'critical' || rawSev === 'high' || rawSev === 'error')
        ? 'error'
        : (rawSev === 'low' || rawSev === 'info' || rawSev === 'note')
          ? 'note'
          : 'warning';
      return {
        ruleId: f.ruleId || ('T131-' + String(idx + 1).padStart(3, '0')),
        title: f.title || 'Contract Harness finding',
        severity,
        uri: f.uri || fallbackUri || 'contract-input',
        startLine: Number.isInteger(f.startLine) && f.startLine > 0 ? f.startLine : 1,
        message: f.detail || f.message || f.title || 'Contract incompatibility detected.',
        fixPatch: f.fixPatch || null
      };
    });
  }

  async function analyzeArtifact(files, options) {
    const t0 = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
    const list = Array.isArray(files) ? files : (files != null ? [files] : []);
    if (!list.length) fail('analyzeArtifact requires 1 to 3 input files.');

    const decoded = list.slice(0, 3).map((f, i) => decodeFileEntry(f, i));
    let legacyResult;
    let defaultUri = decoded[0].name;

    if (decoded.length === 1) {
      legacyResult = runEngine(decoded[0].text, { sourceUri: decoded[0].name, candidateUri: decoded[0].name });
    } else if (decoded.length === 2) {
      const p0 = parseExternalFormat(decoded[0].text, decoded[0].name);
      const p1 = parseExternalFormat(decoded[1].text, decoded[1].name);
      if (p0.kind === 'openapi' && p1.kind === 'openapi') {
        defaultUri = decoded[1].name;
        legacyResult = diffOpenApiSpecs(p0.doc, p1.doc, null, {
          baselineLineMap: p0.lineMap,
          baselineRaw: decoded[0].text,
          candidateLineMap: p1.lineMap,
          candidateRaw: decoded[1].text,
          baselineUri: decoded[0].name,
          candidateUri: decoded[1].name
        });
      } else if (p0.kind === 'openapi' && p1.kind !== 'openapi') {
        defaultUri = decoded[1].name;
        legacyResult = runSingleOpenApiWithMock(
          { doc: p0.doc, lineMap: p0.lineMap, rawText: decoded[0].text },
          decoded[1].text,
          { mockUri: decoded[1].name }
        );
      } else if (p1.kind === 'openapi' && p0.kind !== 'openapi') {
        defaultUri = decoded[0].name;
        legacyResult = runSingleOpenApiWithMock(
          { doc: p1.doc, lineMap: p1.lineMap, rawText: decoded[1].text },
          decoded[0].text,
          { mockUri: decoded[0].name }
        );
      } else {
        defaultUri = decoded[1].name;
        legacyResult = runEngine(
          { before: decoded[0].text, after: decoded[1].text },
          { baselineUri: decoded[0].name, candidateUri: decoded[1].name }
        );
      }
    } else {
      // 3 files: identify OpenAPI specs vs mock fixture
      const parsedAll = decoded.map(d => Object.assign({ file: d }, parseExternalFormat(d.text, d.name)));
      const openApis = parsedAll.filter(p => p.kind === 'openapi');
      const mocks = parsedAll.filter(p => p.kind !== 'openapi');

      if (openApis.length >= 2) {
        const base = openApis[0];
        const cand = openApis[1];
        const mock = mocks[0] || parsedAll[2];
        defaultUri = cand.file.name;
        legacyResult = diffOpenApiSpecs(base.doc, cand.doc, mock.file.text, {
          baselineLineMap: base.lineMap,
          baselineRaw: base.file.text,
          candidateLineMap: cand.lineMap,
          candidateRaw: cand.file.text,
          baselineUri: base.file.name,
          candidateUri: cand.file.name,
          mockUri: mock.file.name
        });
      } else {
        defaultUri = decoded[1].name;
        legacyResult = runEngine(
          { before: decoded[0].text, after: decoded[1].text, mockJson: decoded[2].text },
          { baselineUri: decoded[0].name, candidateUri: decoded[1].name, mockUri: decoded[2].name }
        );
      }
    }

    const diagnostics = findingsToDiagnostics(legacyResult.findings, defaultUri);
    const errorCount = diagnostics.filter(d => d.severity === 'error').length;
    const warningCount = diagnostics.filter(d => d.severity === 'warning').length;
    const noteCount = diagnostics.length - errorCount - warningCount;
    const gate = legacyResult && legacyResult.case ? legacyResult.case.gate : 'Ready';
    const status = errorCount > 0 || String(gate).toLowerCase() === 'blocked' ? 'fail' : 'pass';
    const t1 = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
    const durationMs = Math.max(0, Math.round((t1 - t0) * 100) / 100);

    return {
      summary: {
        status,
        errorCount,
        warningCount,
        noteCount,
        durationMs,
        gate,
        text: legacyResult.summary
      },
      diagnostics,
      visualModel: {
        mode: legacyResult.engineMode || 'compare',
        metrics: legacyResult.metrics || [],
        domainTitle: legacyResult.domainTitle || '',
        domainColumns: legacyResult.domainColumns || [],
        domainRows: legacyResult.domainRows || [],
        mockAudit: legacyResult.mockAudit || null,
        case: legacyResult.case || null
      },
      legacyResult
    };
  }

  function normalizeForExport(result, sourceUri) {
    if (result && Array.isArray(result.diagnostics)) {
      const diags = result.diagnostics.map((d) => Object.assign({}, d, { uri: d.uri || sourceUri || 'contract-input' }));
      return {
        summary: result.summary || {
          status: diags.some(d => d.severity === 'error') ? 'fail' : 'pass',
          errorCount: diags.filter(d => d.severity === 'error').length,
          warningCount: diags.filter(d => d.severity === 'warning').length
        },
        diagnostics: diags,
        legacyResult: result.legacyResult || null
      };
    }
    const legacy = result || { findings: [], metrics: [], domainRows: [], case: { id: SPEC.case.id, gate: 'Ready' } };
    const diags = findingsToDiagnostics(legacy.findings || [], sourceUri || 'contract-input');
    const errorCount = diags.filter(d => d.severity === 'error').length;
    const warningCount = diags.filter(d => d.severity === 'warning').length;
    const gate = legacy.case && legacy.case.gate ? legacy.case.gate : 'Ready';
    return {
      summary: {
        status: errorCount > 0 || gate === 'Blocked' ? 'fail' : 'pass',
        errorCount,
        warningCount,
        gate,
        text: legacy.summary || ''
      },
      diagnostics: diags,
      legacyResult: legacy
    };
  }

  function toSarif(result, sourceUri) {
    const normalized = normalizeForExport(result, sourceUri);
    const rulesMap = new Map();
    normalized.diagnostics.forEach((d) => {
      if (!rulesMap.has(d.ruleId)) {
        rulesMap.set(d.ruleId, {
          id: d.ruleId,
          shortDescription: { text: d.title || d.ruleId },
          help: { text: d.fixPatch ? ('Suggested fix:\n' + d.fixPatch) : d.message }
        });
      }
    });

    return {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: '@navigatorslab/' + TOOL_META.id.toLowerCase() + '-' + TOOL_META.slug,
              version: TOOL_META.version,
              informationUri: 'https://navigatorslab.com/#catalog',
              rules: Array.from(rulesMap.values())
            }
          },
          results: normalized.diagnostics.map((d) => ({
            ruleId: d.ruleId,
            level: d.severity === 'error' ? 'error' : d.severity === 'warning' ? 'warning' : 'note',
            message: { text: d.message },
            locations: [
              {
                physicalLocation: {
                  artifactLocation: { uri: d.uri || sourceUri || 'contract-input' },
                  region: { startLine: Math.max(1, d.startLine || 1) }
                }
              }
            ]
          }))
        }
      ]
    };
  }

  function toMarkdown(result, sourceUri) {
    const normalized = normalizeForExport(result, sourceUri);
    const status = String(normalized.summary.status || 'pass').toUpperCase();
    const legacy = normalized.legacyResult;
    const gate = (legacy && legacy.case && legacy.case.gate) || normalized.summary.gate || (status === 'FAIL' ? 'Blocked' : 'Ready');
    const lines = [
      '### ' + TOOL_META.id + ' · ' + TOOL_META.title + ' (' + status + ')',
      '',
      '- **Case Gate:** `' + gate + '` (`' + SPEC.case.id + '`) · **Errors:** ' + (normalized.summary.errorCount || 0) + ' · **Warnings:** ' + (normalized.summary.warningCount || 0),
      '',
      '| Severity | Rule | Location | Finding |',
      '| :--- | :--- | :--- | :--- |'
    ];

    if (normalized.diagnostics.length) {
      normalized.diagnostics.slice(0, 40).forEach((d) => {
        const msg = String(d.message || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
        lines.push('| `' + String(d.severity || 'note').toUpperCase() + '` | `' + d.ruleId + '` | `' + (d.uri || sourceUri || 'input') + ':' + (d.startLine || 1) + '` | ' + msg + ' |');
      });
    } else {
      lines.push('| `PASS` | `-` | `-` | Zero breaking wire diffs or mock drifts detected. |');
    }

    if (legacy && Array.isArray(legacy.domainRows) && legacy.domainRows.length) {
      lines.push('');
      lines.push('#### Compatibility Matrix');
      lines.push('');
      lines.push('| Contract / Mock Path | Baseline / Consumer | Candidate / Provider | Verdict |');
      lines.push('| :--- | :--- | :--- | :--- |');
      legacy.domainRows.slice(0, 30).forEach((r) => {
        const esc = (v) => String(v == null ? '—' : v).replace(/\|/g, '\\|');
        lines.push('| `' + esc(r.check) + '` | `' + esc(r.consumer) + '` | `' + esc(r.provider) + '` | **' + esc(r.verdict) + '** |');
      });
    }

    lines.push('');
    lines.push('_Verified locally with T131 Contract Harness v' + TOOL_META.version + ' (OpenAPI 3.0/3.1 + T140 Mock Auditor, zero network)._');
    return lines.join('\n');
  }

  return {
    SPEC,
    TOOL_META,
    run: runEngine,
    parseSimpleYaml,
    parseExternalFormat,
    diffOpenApiSpecs,
    auditMockAgainstSpec,
    analyzeArtifact,
    toSarif,
    toMarkdown,
    version: TOOL_META.version
  };
});
