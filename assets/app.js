(function () {
  'use strict';

  const Tool = window.Tool;
  const spec = Tool.SPEC;

  const presetBar = document.getElementById('preset-bar');
  const fileDrop = document.getElementById('file-drop');
  const fileBaselineInput = document.getElementById('file-baseline');
  const fileCandidateInput = document.getElementById('file-candidate');
  const fileMockInput = document.getElementById('file-mock');
  const fields = document.getElementById('fields');
  const output = document.getElementById('result');
  const status = document.getElementById('status');
  const runBtn = document.getElementById('run');
  const sampleBtn = document.getElementById('load-sample');
  const clearBtn = document.getElementById('clear');
  const formatBtn = document.getElementById('format-json');

  let lastResult = null;
  let lastInput = null;
  let activeSeverity = 'all';
  let activeBridgeFilter = 'all';
  let activePresetId = null;
  let selectedRowKey = null;
  let mockDrawerOpen = false;
  let loadedNames = { before: null, after: null, mockJson: null };

  function el(tag, cls, txt) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (txt != null) node.textContent = txt;
    return node;
  }

  function setStatus(msg, tone) {
    status.textContent = msg;
    status.dataset.tone = tone || 'neutral';
  }

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'copy-buffer-offscreen';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_) {
      // Clipboard copy best-effort in restricted environments.
    }
    ta.remove();
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      if (file && typeof file.text === 'function') {
        file.text().then(resolve, reject);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read file: ' + (file && file.name ? file.name : 'unknown')));
      reader.readAsText(file);
    });
  }

  function splitEndpoint(rawEndpoint) {
    const clean = String(rawEndpoint || 'API Endpoint').trim();
    const match = clean.match(/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(.+)$/i);
    if (match) {
      return { method: match[1].toUpperCase(), route: match[2].trim(), full: clean };
    }
    return { method: 'SPEC', route: clean, full: clean };
  }

  function splitPathScope(checkStr) {
    const s = String(checkStr || '');
    if (s.startsWith('Mock ')) return { scope: 'MOCK', tagCls: 'scope-tag-mock', path: s.slice(5) };
    if (s.startsWith('Res.') || s.includes(' Res.')) return { scope: 'RES', tagCls: 'scope-tag-res', path: s };
    if (s.startsWith('Req.') || s.includes(' Req.')) return { scope: 'REQ', tagCls: 'scope-tag-req', path: s };
    if (s.toLowerCase().includes('status')) return { scope: 'HTTP', tagCls: 'scope-tag-http', path: s };
    if (/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+/i.test(s)) return { scope: 'API', tagCls: 'scope-tag-api', path: s };
    return { scope: 'WIRE', tagCls: 'scope-tag-http', path: s };
  }

  function classifyVerdict(verdictRaw) {
    const v = String(verdictRaw || '');
    const upper = v.toUpperCase();
    if (upper === 'MOCK DRIFT' || upper === 'PHANTOM KEY') {
      return {
        kind: 'mock-drift',
        badgeText: '✕ MOCK DRIFT',
        isBreaking: true,
        tone: 'magenta'
      };
    }
    if (upper === 'TYPE BREAK' || upper === 'TYPE DRIFT') {
      return {
        kind: 'type-break',
        badgeText: '✕ TYPE BREAK',
        isBreaking: true,
        tone: 'magenta'
      };
    }
    if (upper === 'BREAKING') {
      return {
        kind: 'breaking',
        badgeText: '✕ BREAKING',
        isBreaking: true,
        tone: 'magenta'
      };
    }
    if (upper === 'ENUM NARROWED') {
      return {
        kind: 'enum-narrowed',
        badgeText: '✕ ENUM NARROWED',
        isBreaking: true,
        tone: 'magenta'
      };
    }
    if (upper.startsWith('DRIFT')) {
      return {
        kind: 'drift',
        badgeText: '⚠ DRIFT',
        isBreaking: true,
        tone: 'amber'
      };
    }
    return {
      kind: 'compatible',
      badgeText: '✓ OK',
      isBreaking: false,
      tone: 'mint'
    };
  }

  function parseEnumVariants(val) {
    const str = String(val || '');
    if (!str.startsWith('enum:')) return null;
    return str.slice(5).split('|').filter(Boolean);
  }

  function inspectContracts(input, result) {
    if (result && (Array.isArray(result.additiveFields) || Array.isArray(result.unreferencedFields))) {
      return {
        additiveFields: result.additiveFields || [],
        unreferencedFields: result.unreferencedFields || []
      };
    }
    const info = { additiveFields: [], unreferencedFields: [] };
    if (!input || typeof input !== 'object') return info;
    try {
      const cons = JSON.parse(input.before);
      const prov = JSON.parse(input.after);
      const respReq = cons && cons.responseRequired && typeof cons.responseRequired === 'object'
        ? cons.responseRequired : {};
      const provFields = prov && prov.responseFields && typeof prov.responseFields === 'object'
        ? prov.responseFields : {};
      const missingConsumer = Object.keys(respReq).some((k) => provFields[k] == null);
      Object.entries(provFields).forEach(([field, typeVal]) => {
        if (respReq[field] == null) {
          if (missingConsumer) {
            info.unreferencedFields.push({ field, type: String(typeVal) });
          } else {
            info.additiveFields.push({ field, type: String(typeVal) });
          }
        }
      });
    } catch (_) {
      // Non-blocking supplementary metadata only.
    }
    return info;
  }

  function buildRowDiagnosis(row, meta) {
    const check = String(row.check || '');
    const cons = String(row.consumer || '');
    const prov = String(row.provider || '');

    if (meta.kind === 'mock-drift') {
      if (cons === '(missing in mock)') {
        return 'T140 Mock Drift: test mock fixture omits required candidate OpenAPI field `' + check + '` (' + prov + '). Update the mock fixture so tests exercise the real schema.';
      }
      return 'T140 Mock Drift: test mock fixture carries stale/invalid data for `' + check + '` (`' + cons + '` vs candidate `' + prov + '`). Sync mock fixture with the candidate schema.';
    }
    if (meta.kind === 'type-break') {
      return 'Breaking wire type mutation: baseline/mock expects ' + check + ' as `' + cons + '`, while candidate emits `' + prov + '`. Introduce a versioned field or keep dual-serialization.';
    }
    if (meta.kind === 'breaking' && (prov === 'MISSING' || prov === 'REMOVED')) {
      return 'Consumer/baseline depends on `' + check + '` (' + cons + '), which was removed or renamed in candidate. Restore an alias or deprecate before removing.';
    }
    if (meta.kind === 'breaking' && (cons === '(omitted)' || cons === 'optional')) {
      return 'Candidate made `' + check + '` mandatory on incoming requests, breaking existing consumers that omit it. Make the field/parameter optional with a server default first.';
    }
    if (meta.kind === 'enum-narrowed') {
      const cVars = parseEnumVariants(cons) || [];
      const pSet = new Set(parseEnumVariants(prov) || []);
      const dropped = cVars.filter((v) => !pSet.has(v));
      return 'Candidate narrowed `' + check + '` by removing variant(s): ' + (dropped.length ? dropped.join(', ') : 'unknown') + '. Consumers still handle those states.';
    }
    if (meta.kind === 'drift') {
      return 'HTTP status code drifted from `' + cons + '` to `' + prov + '`. Clients asserting strict status codes will treat valid responses as errors.';
    }
    const cVars = parseEnumVariants(cons);
    const pVars = parseEnumVariants(prov);
    if (cVars && pVars) {
      const cSet = new Set(cVars);
      const added = pVars.filter((v) => !cSet.has(v));
      if (added.length) {
        return 'Backward-compatible enum expansion on `' + check + '`: all consumer variants preserved, plus additive variant(s): ' + added.join(', ') + '.';
      }
    }
    return 'Verified compatible wire signature for `' + check + '` (`' + cons + '`).';
  }

  function currentSourceUri() {
    if (loadedNames.after) return loadedNames.after;
    if (loadedNames.before) return loadedNames.before;
    if (lastResult && lastResult.sourceMeta && lastResult.sourceMeta.candidateUri) {
      return lastResult.sourceMeta.candidateUri;
    }
    return 'contract-harness-input';
  }

  function buildPrSummaryMarkdown(result, input) {
    if (typeof Tool.toMarkdown === 'function') {
      return Tool.toMarkdown(result, currentSourceUri());
    }
    const epMetric = (result.metrics || []).find((m) => m.label === 'Endpoint');
    const ep = epMetric ? String(epMetric.value) : 'API Endpoint';
    const rows = result.domainRows || [];
    const breakingCount = rows.filter((r) => classifyVerdict(r.verdict).isBreaking).length;
    const statusBanner = breakingCount > 0 ? 'BREAKING CONTRACT' : 'BACKWARD COMPATIBLE';
    const lines = [
      '### T131 Contract Harness — `' + ep + '` · ' + statusBanner,
      '',
      '- **Case Gate:** `' + result.case.gate + '` (' + result.case.id + ')',
      '- **Assertions Checked:** ' + rows.length + ' | **Breaking / Drift:** ' + breakingCount,
      '',
      '| Contract Path | Baseline / Consumer | Candidate / Provider | Verdict |',
      '| --- | --- | --- | --- |'
    ];
    rows.forEach((r) => {
      lines.push('| `' + r.check + '` | `' + r.consumer + '` | `' + r.provider + '` | **' + r.verdict + '** |');
    });
    const extra = inspectContracts(input, result);
    if (extra.additiveFields.length) {
      lines.push('');
      lines.push('Additive non-breaking fields: ' + extra.additiveFields.map((a) => '`' + a.field + ': ' + a.type + '`').join(', '));
    }
    lines.push('');
    lines.push('_Verified locally with T131 Contract Harness (zero broker, zero network)._');
    return lines.join('\n');
  }

  function updatePaneBadge(key, rawText) {
    const pill = fields.querySelector('[data-json-pill="' + key + '"]');
    if (!pill) return;
    const trimmed = String(rawText || '').trim();
    if (!trimmed) {
      pill.textContent = key === 'mockJson' ? 'EMPTY · OPTIONAL' : 'EMPTY';
      pill.dataset.state = 'idle';
      return;
    }

    if (key === 'mockJson') {
      try {
        const parsed = JSON.parse(trimmed);
        if (!parsed || typeof parsed !== 'object') {
          pill.textContent = 'NEED JSON OBJ';
          pill.dataset.state = 'bad';
          return;
        }
        const target = parsed.body && typeof parsed.body === 'object' ? parsed.body : parsed;
        const count = Array.isArray(target) ? target.length : Object.keys(target).length;
        pill.textContent = 'MOCK JSON OK · ' + count + (Array.isArray(target) ? ' ITEMS' : ' KEYS');
        pill.dataset.state = 'ok';
      } catch (_) {
        pill.textContent = 'SYNTAX ERR';
        pill.dataset.state = 'bad';
      }
      return;
    }

    if (typeof Tool.parseExternalFormat === 'function') {
      try {
        const ext = Tool.parseExternalFormat(trimmed, loadedNames[key] || undefined);
        if (ext.kind === 'openapi') {
          const ver = String(ext.openapiVersion || '3.x').slice(0, 5);
          const fmt = ext.format === 'openapi-json' ? 'JSON' : 'YAML';
          pill.textContent = 'OPENAPI ' + ver + ' ' + fmt + ' · ' + (ext.operationCount || 0) + ' OPS';
          pill.dataset.state = 'ok';
          return;
        }
        if (ext.kind === 'legacy-contract') {
          const doc = ext.doc || {};
          const fieldMap = key === 'before' ? doc.responseRequired : doc.responseFields;
          const count = fieldMap && typeof fieldMap === 'object' ? Object.keys(fieldMap).length : Object.keys(doc).length;
          pill.textContent = 'JSON OK · ' + count + (fieldMap ? ' RES' : ' KEYS');
          pill.dataset.state = 'ok';
          return;
        }
        if (ext.kind === 'mock-fixture') {
          const doc = ext.doc || {};
          const count = Array.isArray(doc) ? doc.length : Object.keys(doc).length;
          pill.textContent = 'MOCK JSON · ' + count + ' KEYS';
          pill.dataset.state = 'ok';
          return;
        }
        pill.textContent = ext.format.toUpperCase();
        pill.dataset.state = 'ok';
        return;
      } catch (_) {
        pill.textContent = 'SYNTAX ERR';
        pill.dataset.state = 'bad';
        return;
      }
    }

    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        pill.textContent = 'NEED OBJECT';
        pill.dataset.state = 'bad';
        return;
      }
      pill.textContent = 'JSON OK · ' + Object.keys(parsed).length + ' KEYS';
      pill.dataset.state = 'ok';
    } catch (_) {
      pill.textContent = 'SYNTAX ERR';
      pill.dataset.state = 'bad';
    }
  }

  function syncPresetChips() {
    presetBar.querySelectorAll('[data-preset]').forEach((btn) => {
      const id = btn.getAttribute('data-preset');
      btn.classList.toggle('active', activePresetId != null && id === activePresetId);
    });
  }

  function renderPresets() {
    presetBar.replaceChildren();
    presetBar.appendChild(el('span', 'toolbar-label', 'Scenarios:'));
    (spec.presets || []).forEach((preset, idx) => {
      const id = preset.id || String(idx);
      const btn = el('button', 'chip-btn', preset.label);
      btn.type = 'button';
      btn.setAttribute('data-preset', id);
      btn.addEventListener('click', () => {
        loadedNames = { before: null, after: null, mockJson: null };
        applyInputData(preset.input, id);
        setStatus('Loaded scenario: ' + preset.label, 'neutral');
        execute();
      });
      presetBar.appendChild(btn);
    });
    syncPresetChips();
  }

  function wirePaneDrop(wrap, key) {
    wrap.addEventListener('dragover', (e) => {
      e.preventDefault();
      wrap.classList.add('is-drop-target');
    });
    wrap.addEventListener('dragleave', () => {
      wrap.classList.remove('is-drop-target');
    });
    wrap.addEventListener('drop', (e) => {
      e.preventDefault();
      wrap.classList.remove('is-drop-target');
      const droppedFiles = e.dataTransfer && e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
      if (!droppedFiles.length) return;
      if (droppedFiles.length > 1) {
        handleMultiFileDrop(droppedFiles);
        return;
      }
      loadSingleFileIntoSlot(droppedFiles[0], key);
    });
  }

  function setMockDrawerState(open) {
    mockDrawerOpen = Boolean(open);
    const mockField = fields.querySelector('.field-mock');
    if (!mockField) return;
    mockField.classList.toggle('is-collapsed', !mockDrawerOpen);
    const toggleBtn = mockField.querySelector('[data-mock-toggle]');
    if (toggleBtn) {
      toggleBtn.textContent = mockDrawerOpen ? 'Hide Mock' : '+ Add Mock Fixture';
      toggleBtn.setAttribute('aria-expanded', mockDrawerOpen ? 'true' : 'false');
    }
  }

  function applyInputData(data, presetId) {
    activePresetId = presetId || null;
    const hasMock = Boolean(data && data.mockJson != null && String(data.mockJson).trim());
    mockDrawerOpen = hasMock;
    fields.replaceChildren();

    const labels = spec.compareLabels || ['Consumer / Baseline OpenAPI (YAML or JSON)', 'Provider / Candidate OpenAPI (YAML or JSON)'];
    const configs = [
      { key: 'before', idx: 'C·01', idxCls: 'pane-index pane-index-consumer', label: labels[0] },
      { key: 'after', idx: 'P·02', idxCls: 'pane-index', label: labels[1] }
    ];

    configs.forEach((cfg) => {
      const wrap = el('div', 'field field-' + cfg.key);
      const head = el('div', 'field-head');
      const headLeft = el('div', 'field-head-left');
      const idxBadge = el('span', cfg.idxCls, cfg.idx);
      const lbl = el('label', 'field-label', cfg.label);
      lbl.htmlFor = 'field-' + cfg.key;
      headLeft.append(idxBadge, lbl);

      const pill = el('span', 'json-pill', 'JSON OK');
      pill.setAttribute('data-json-pill', cfg.key);
      head.append(headLeft, pill);

      const area = document.createElement('textarea');
      area.id = 'field-' + cfg.key;
      area.dataset.key = cfg.key;
      area.rows = 12;
      area.spellcheck = false;
      area.value = data && data[cfg.key] != null ? String(data[cfg.key]) : '';

      area.addEventListener('input', () => {
        activePresetId = null;
        syncPresetChips();
        updatePaneBadge(cfg.key, area.value);
      });

      wrap.append(head, area);
      wirePaneDrop(wrap, cfg.key);
      fields.appendChild(wrap);
      updatePaneBadge(cfg.key, area.value);
    });

    // Absorbed T140 Mock Auditor Drawer (M·03)
    const mockWrap = el('div', 'field field-mock' + (mockDrawerOpen ? '' : ' is-collapsed'));
    const mockHead = el('div', 'field-head');
    const mockHeadLeft = el('div', 'field-head-left');
    const mockIdx = el('span', 'pane-index pane-index-mock', 'M·03');
    const mockLbl = el('label', 'field-label', 'Optional Test Mock Fixture (JSON · T140 Auditor)');
    mockLbl.htmlFor = 'field-mockJson';
    mockHeadLeft.append(mockIdx, mockLbl);

    const mockHeadRight = el('div', 'field-head-right');
    const mockPill = el('span', 'json-pill', 'EMPTY · OPTIONAL');
    mockPill.setAttribute('data-json-pill', 'mockJson');
    const mockToggle = el('button', 'mock-toggle-btn', mockDrawerOpen ? 'Hide Mock' : '+ Add Mock Fixture');
    mockToggle.type = 'button';
    mockToggle.setAttribute('data-mock-toggle', '1');
    mockToggle.setAttribute('aria-expanded', mockDrawerOpen ? 'true' : 'false');
    mockToggle.addEventListener('click', () => {
      setMockDrawerState(!mockDrawerOpen);
    });
    mockHeadRight.append(mockPill, mockToggle);
    mockHead.append(mockHeadLeft, mockHeadRight);

    const mockBody = el('div', 'mock-body');
    const mockArea = document.createElement('textarea');
    mockArea.id = 'field-mockJson';
    mockArea.dataset.key = 'mockJson';
    mockArea.rows = 7;
    mockArea.spellcheck = false;
    mockArea.placeholder = '{"endpoint": "POST /v1/payouts", "status": 201, "body": { ... }}  or raw response JSON';
    mockArea.value = data && data.mockJson != null ? String(data.mockJson) : '';
    mockArea.addEventListener('input', () => {
      activePresetId = null;
      syncPresetChips();
      updatePaneBadge('mockJson', mockArea.value);
    });

    mockBody.appendChild(mockArea);
    mockWrap.append(mockHead, mockBody);
    wirePaneDrop(mockWrap, 'mockJson');
    fields.appendChild(mockWrap);
    updatePaneBadge('mockJson', mockArea.value);

    syncPresetChips();
  }

  function collectInput() {
    const beforeEl = fields.querySelector('[data-key="before"]');
    const afterEl = fields.querySelector('[data-key="after"]');
    const mockEl = fields.querySelector('[data-key="mockJson"]');
    const payload = {
      before: beforeEl ? beforeEl.value : '',
      after: afterEl ? afterEl.value : ''
    };
    const mockVal = mockEl ? mockEl.value : '';
    if (mockVal && mockVal.trim()) {
      payload.mockJson = mockVal;
    }
    return payload;
  }

  function setSlotText(key, text, filename) {
    const area = fields.querySelector('[data-key="' + key + '"]');
    if (!area) return;
    area.value = String(text || '');
    loadedNames[key] = filename || null;
    activePresetId = null;
    syncPresetChips();
    if (key === 'mockJson' && area.value.trim()) {
      setMockDrawerState(true);
    }
    updatePaneBadge(key, area.value);
  }

  function loadSingleFileIntoSlot(file, slotKey) {
    if (!file) return;
    readFileAsText(file).then((text) => {
      if (slotKey === 'before' && typeof Tool.parseExternalFormat === 'function') {
        try {
          const ext = Tool.parseExternalFormat(text, file.name);
          if (ext.kind === 'sample-envelope' || ext.kind === 'contract-pair' || ext.kind === 'openapi-pair') {
            const pair = ext.input || {};
            const beforeVal = pair.baselineYaml || pair.baseline || pair.before || '';
            const afterVal = pair.candidateYaml || pair.candidate || pair.after || '';
            const mockVal = pair.mockJson || pair.mocks || '';
            setSlotText('before', beforeVal, file.name);
            setSlotText('after', afterVal, file.name);
            if (mockVal) setSlotText('mockJson', mockVal, file.name);
            setStatus('Loaded multi-document bundle from ' + file.name + '.', 'good');
            execute();
            return;
          }
        } catch (_) {
          // Fall through to placing raw text in the chosen slot for validation feedback.
        }
      }
      setSlotText(slotKey, text, file.name);
      const slotLabel = slotKey === 'before' ? 'Baseline / Consumer' : slotKey === 'after' ? 'Candidate / Provider' : 'Mock Fixture';
      setStatus('Loaded ' + file.name + ' into ' + slotLabel + ' pane.', 'good');
      const cur = collectInput();
      if (cur.before.trim() && cur.after.trim()) {
        execute();
      }
    }).catch((err) => {
      setStatus(err.message || 'Failed to read local file.', 'bad');
    });
  }

  function handleMultiFileDrop(fileList) {
    const picked = Array.from(fileList || []).slice(0, 3);
    if (!picked.length) return;
    Promise.all(picked.map((f) => readFileAsText(f).then((text) => ({ name: f.name, text })))).then((items) => {
      if (items.length === 1) {
        const item = items[0];
        let kind = 'unknown';
        try {
          const ext = Tool.parseExternalFormat(item.text, item.name);
          kind = ext.kind;
          if (ext.kind === 'sample-envelope' || ext.kind === 'contract-pair' || ext.kind === 'openapi-pair') {
            const pair = ext.input || {};
            setSlotText('before', pair.baselineYaml || pair.baseline || pair.before || '', item.name);
            setSlotText('after', pair.candidateYaml || pair.candidate || pair.after || '', item.name);
            if (pair.mockJson || pair.mocks) setSlotText('mockJson', pair.mockJson || pair.mocks, item.name);
            setStatus('Loaded bundle from ' + item.name + '.', 'good');
            execute();
            return;
          }
        } catch (_) {
          // Route by extension fallback
        }
        if (kind === 'mock-fixture' || /mock|fixture/i.test(item.name)) {
          setSlotText('mockJson', item.text, item.name);
          setStatus('Loaded mock fixture ' + item.name + ' into M·03.', 'good');
        } else {
          const cur = collectInput();
          const targetSlot = !cur.before.trim() ? 'before' : 'after';
          setSlotText(targetSlot, item.text, item.name);
          setStatus('Loaded ' + item.name + ' into ' + (targetSlot === 'before' ? 'Baseline' : 'Candidate') + '.', 'good');
        }
        const curAfter = collectInput();
        if (curAfter.before.trim() && curAfter.after.trim()) execute();
        return;
      }

      const classified = items.map((it) => {
        let kind = 'unknown';
        try { kind = Tool.parseExternalFormat(it.text, it.name).kind; } catch (_) { kind = 'unknown'; }
        return Object.assign({}, it, { kind });
      });

      if (items.length === 2) {
        const openApis = classified.filter((c) => c.kind === 'openapi');
        const others = classified.filter((c) => c.kind !== 'openapi');
        if (openApis.length === 1 && others.length === 1) {
          setSlotText('before', openApis[0].text, openApis[0].name);
          setSlotText('after', others[0].text, others[0].name);
          setStatus('Loaded OpenAPI spec (' + openApis[0].name + ') + Mock fixture (' + others[0].name + ').', 'good');
        } else {
          setSlotText('before', items[0].text, items[0].name);
          setSlotText('after', items[1].text, items[1].name);
          setStatus('Loaded pair: ' + items[0].name + ' vs ' + items[1].name + '.', 'good');
        }
        execute();
        return;
      }

      // 3 files dropped: route 2 OpenAPI specs to before/after + mock to mockJson
      const openApis = classified.filter((c) => c.kind === 'openapi');
      const mocks = classified.filter((c) => c.kind !== 'openapi');
      if (openApis.length >= 2 && mocks.length >= 1) {
        setSlotText('before', openApis[0].text, openApis[0].name);
        setSlotText('after', openApis[1].text, openApis[1].name);
        setSlotText('mockJson', mocks[0].text, mocks[0].name);
        setStatus('Loaded OpenAPI pair + mock fixture (' + openApis[0].name + ', ' + openApis[1].name + ', ' + mocks[0].name + ').', 'good');
      } else {
        setSlotText('before', items[0].text, items[0].name);
        setSlotText('after', items[1].text, items[1].name);
        setSlotText('mockJson', items[2].text, items[2].name);
        setStatus('Loaded 3 local files into Baseline, Candidate, and Mock panes.', 'good');
      }
      execute();
    }).catch((err) => {
      setStatus(err.message || 'Could not read dropped files.', 'bad');
    });
  }

  function renderEmptyState(title, message) {
    output.replaceChildren();
    const box = el('div', 'empty-result');
    const mark = el('span', 'empty-mark', '◇');
    mark.setAttribute('aria-hidden', 'true');
    box.append(mark, el('h2', '', title), el('p', '', message));
    output.appendChild(box);
  }

  function buildEnumChipRow(variants, compareSet, mode) {
    const wrap = el('div', 'enum-tokens');
    variants.forEach((v) => {
      let cls = 'enum-chip';
      let label = v;
      if (mode === 'consumer' && compareSet && !compareSet.has(v)) {
        cls += ' enum-chip-dropped';
        label = '− ' + v;
      } else if (mode === 'provider' && compareSet && !compareSet.has(v)) {
        cls += ' enum-chip-added';
        label = '+ ' + v;
      }
      wrap.appendChild(el('span', cls, label));
    });
    return wrap;
  }

  function renderDomainPanel(result, input) {
    const panel = el('section', 'domain-panel');
    panel.setAttribute('data-domain-panel', spec.id);

    const allRows = result.domainRows || [];
    const cols = result.domainColumns || [];
    const epMetric = (result.metrics || []).find((m) => m.label === 'Endpoint');
    const epInfo = splitEndpoint(epMetric ? epMetric.value : 'API Endpoint');

    const counts = {
      breaking: 0,
      typeBreak: 0,
      enumNarrowed: 0,
      mockDrift: 0,
      drift: 0,
      compatible: 0
    };
    allRows.forEach((row) => {
      const m = classifyVerdict(row.verdict);
      if (m.kind === 'breaking') counts.breaking++;
      else if (m.kind === 'type-break') counts.typeBreak++;
      else if (m.kind === 'enum-narrowed') counts.enumNarrowed++;
      else if (m.kind === 'mock-drift') counts.mockDrift++;
      else if (m.kind === 'drift') counts.drift++;
      else counts.compatible++;
    });

    const totalBreaking = counts.breaking + counts.typeBreak + counts.enumNarrowed + counts.mockDrift + counts.drift;
    const isBreakingContract = totalBreaking > 0 || result.case.gate !== 'Ready';

    // 1. Endpoint Protocol Header Strip
    const masthead = el('div', 'protocol-masthead');
    const mastTop = el('div', 'masthead-top');

    const epGroup = el('div', 'endpoint-group');
    const methodBadgeText = result.openapiVersion && epInfo.method === 'SPEC'
      ? ('OAS ' + String(result.openapiVersion).slice(0, 3))
      : epInfo.method;
    epGroup.appendChild(el('span', 'http-method', methodBadgeText));
    const epText = el('div', 'endpoint-text');
    const caption = result.engineMode === 'openapi-diff'
      ? ('Audited OpenAPI ' + (result.openapiVersion || '3.x') + ' Wire Surface' + (result.mockAudit ? ' + T140 Mock Auditor' : ''))
      : result.engineMode === 'openapi-mock-audit'
        ? ('Audited T140 Test Mock vs OpenAPI ' + (result.openapiVersion || '3.x'))
        : 'Audited Protocol Endpoint';
    epText.append(
      el('span', 'endpoint-caption', caption),
      el('span', 'endpoint-route', epInfo.route)
    );
    epGroup.appendChild(epText);

    const compatPill = el('span', 'compat-pill ' + (isBreakingContract ? 'compat-pill-breaking' : 'compat-pill-ok'));
    const compatDot = el('span', 'compat-dot');
    compatDot.setAttribute('aria-hidden', 'true');
    compatPill.append(
      compatDot,
      el('span', '', isBreakingContract ? 'BREAKING CONTRACT' : 'BACKWARD COMPATIBLE')
    );

    mastTop.append(epGroup, compatPill);
    masthead.appendChild(mastTop);

    const breakdown = el('div', 'class-breakdown');
    breakdown.appendChild(el('span', 'breakdown-label', 'Diff Classes:'));

    const classSpecs = [
      { label: 'Breaking', count: counts.breaking, tone: 'is-magenta' },
      { label: 'Type Break', count: counts.typeBreak, tone: 'is-magenta' },
      { label: 'Enum Narrowed', count: counts.enumNarrowed, tone: 'is-magenta' }
    ];
    if (counts.mockDrift > 0 || result.mockAudit) {
      classSpecs.push({ label: 'Mock Drift', count: counts.mockDrift, tone: 'is-magenta' });
    }
    classSpecs.push(
      { label: 'Drift', count: counts.drift, tone: 'is-amber' },
      { label: 'Compatible', count: counts.compatible, tone: 'is-mint' }
    );

    classSpecs.forEach((cs) => {
      const pill = el('span', 'class-pill' + (cs.count > 0 ? ' ' + cs.tone : ''));
      pill.append(el('span', '', cs.label), el('span', 'pill-count', String(cs.count)));
      breakdown.appendChild(pill);
    });

    masthead.appendChild(breakdown);
    panel.appendChild(masthead);

    // 2. Quick Filter Pills + Copy PR Summary Toolbar
    const toolbar = el('div', 'bridge-toolbar');
    const filterGroup = el('div', 'bridge-filters');
    filterGroup.appendChild(el('span', 'toolbar-label', 'Filter:'));

    const allBtn = el('button', 'chip-btn' + (activeBridgeFilter === 'all' ? ' active-blue' : ''), 'All Paths (' + allRows.length + ')');
    allBtn.type = 'button';
    allBtn.setAttribute('data-bridge-filter', 'all');
    allBtn.addEventListener('click', () => {
      activeBridgeFilter = 'all';
      rerenderDomainPanelInPlace();
    });

    const brkBtn = el('button', 'chip-btn' + (activeBridgeFilter === 'breaking' ? ' active-magenta' : ''), 'Breaking Only (' + totalBreaking + ')');
    brkBtn.type = 'button';
    brkBtn.setAttribute('data-bridge-filter', 'breaking');
    brkBtn.addEventListener('click', () => {
      activeBridgeFilter = 'breaking';
      rerenderDomainPanelInPlace();
    });

    filterGroup.append(allBtn, brkBtn);

    const copyBtn = el('button', 'copy-btn', 'Copy PR Summary');
    copyBtn.type = 'button';
    copyBtn.setAttribute('data-copy-summary', '1');
    copyBtn.addEventListener('click', () => {
      const md = buildPrSummaryMarkdown(result, input);
      copyToClipboard(md).then(() => {
        copyBtn.textContent = '✓ Copied PR Summary';
        copyBtn.classList.add('is-copied');
        setStatus('Copied Markdown contract diff summary to clipboard.', 'good');
        setTimeout(() => {
          copyBtn.textContent = 'Copy PR Summary';
          copyBtn.classList.remove('is-copied');
        }, 2000);
      });
    });

    toolbar.append(filterGroup, copyBtn);
    panel.appendChild(toolbar);

    const visibleRows = activeBridgeFilter === 'breaking'
      ? allRows.filter((r) => classifyVerdict(r.verdict).isBreaking)
      : allRows;

    // 3. Interactive Wire-Schema Diff Bridge
    const bridge = el('div', 'wire-bridge');
    const wireHead = el('div', 'wire-head');
    const isOpenApi = result.engineMode === 'openapi-diff' || result.engineMode === 'openapi-mock-audit';
    wireHead.append(
      el('div', 'wire-head-cell', isOpenApi ? '01 · Baseline / Mock' : '01 · Consumer Expects'),
      el('div', 'wire-head-cell wire-head-mid', isOpenApi ? 'OpenAPI ⟷ Wire & Mock Bridge' : 'Consumer ⟷ Provider Bridge'),
      el('div', 'wire-head-cell', isOpenApi ? '02 · Candidate OpenAPI' : '02 · Provider Serves')
    );
    bridge.appendChild(wireHead);

    const wireRows = el('div', 'wire-rows');
    if (!visibleRows.length) {
      wireRows.appendChild(el('div', 'wire-empty',
        activeBridgeFilter === 'breaking'
          ? '✓ Zero breaking diffs or mock drifts — all evaluated paths are backward-compatible.'
          : 'No wire assertions produced for this contract pair.'
      ));
    } else {
      visibleRows.forEach((row, idx) => {
        const meta = classifyVerdict(row.verdict);
        const scope = splitPathScope(row.check);
        const rowKey = row.check + '::' + idx;
        const isSelected = selectedRowKey === rowKey;

        const item = el('div', 'wire-item' + (isSelected ? ' is-selected' : ''));
        item.dataset.verdictKind = meta.kind;

        const rowBtn = el('button', 'wire-row');
        rowBtn.type = 'button';
        rowBtn.setAttribute('aria-expanded', isSelected ? 'true' : 'false');

        const left = el('div', 'wire-side wire-consumer');
        left.appendChild(el('span', 'wire-side-label', isOpenApi ? '01 · Baseline / Mock' : '01 · Consumer Expects'));
        const leftPill = el('div', 'wire-pill');
        leftPill.append(
          el('span', 'scope-tag ' + scope.tagCls, scope.scope),
          el('span', 'wire-path', scope.path),
          el('span', 'wire-colon', ':'),
          el('span', 'wire-val', String(row.consumer))
        );
        left.appendChild(leftPill);

        const cEnum = parseEnumVariants(row.consumer);
        const pEnum = parseEnumVariants(row.provider);
        if (cEnum) {
          left.appendChild(buildEnumChipRow(cEnum, pEnum ? new Set(pEnum) : null, 'consumer'));
        }

        const mid = el('div', 'wire-connector');
        mid.dataset.tone = meta.tone;
        const track = el('div', 'wire-track');
        const lineL = el('span', 'wire-line');
        lineL.setAttribute('aria-hidden', 'true');
        const badge = el('span', 'bridge-badge bridge-badge-' + meta.tone, meta.badgeText);
        const lineR = el('span', 'wire-line');
        lineR.setAttribute('aria-hidden', 'true');
        const arrow = el('span', 'wire-arrow', '▸');
        arrow.setAttribute('aria-hidden', 'true');
        track.append(lineL, badge, lineR, arrow);
        mid.appendChild(track);

        const right = el('div', 'wire-side wire-provider');
        right.appendChild(el('span', 'wire-side-label', isOpenApi ? '02 · Candidate OpenAPI' : '02 · Provider Serves'));
        const rightPill = el('div', 'wire-pill tone-' + meta.tone);
        const provStr = String(row.provider);
        let provValCls = 'wire-val';
        if (provStr === 'MISSING' || provStr === 'REMOVED' || provStr === 'PHANTOM' || meta.tone === 'magenta') provValCls = 'wire-val-missing';
        else if (meta.tone === 'amber') provValCls = 'wire-val-amber';
        else if (meta.tone === 'mint') provValCls = 'wire-val-ok';

        rightPill.appendChild(el('span', provValCls, provStr));
        right.appendChild(rightPill);

        if (pEnum) {
          right.appendChild(buildEnumChipRow(pEnum, cEnum ? new Set(cEnum) : null, 'provider'));
        }

        rowBtn.append(left, mid, right);
        rowBtn.addEventListener('click', () => {
          selectedRowKey = isSelected ? null : rowKey;
          rerenderDomainPanelInPlace();
        });

        item.appendChild(rowBtn);

        if (isSelected) {
          const diag = el('div', 'wire-diagnosis');
          diag.append(
            el('strong', '', 'Wire Diagnosis'),
            el('span', '', buildRowDiagnosis(row, meta))
          );
          item.appendChild(diag);
        }

        wireRows.appendChild(item);
      });
    }
    bridge.appendChild(wireRows);

    const contractExtra = inspectContracts(input, result);
    if (contractExtra.additiveFields.length) {
      const strip = el('div', 'additive-strip');
      strip.appendChild(el('strong', '', '+' + contractExtra.additiveFields.length + ' Additive Provider Field(s) (Non-Breaking):'));
      contractExtra.additiveFields.slice(0, 12).forEach((a) => {
        strip.appendChild(el('span', 'additive-chip', a.field + ' : ' + a.type));
      });
      bridge.appendChild(strip);
    } else if (contractExtra.unreferencedFields.length) {
      const strip = el('div', 'additive-strip is-note');
      strip.appendChild(el('strong', '', 'Unreferenced Candidate Field(s) (Check for Rename):'));
      contractExtra.unreferencedFields.slice(0, 12).forEach((u) => {
        strip.appendChild(el('span', 'cap-pill', u.field + ' : ' + u.type));
      });
      bridge.appendChild(strip);
    }

    panel.appendChild(bridge);

    // 4. Structured Compatibility Matrix Table
    const matrixBlock = el('div', 'matrix-block');
    const matrixHead = el('div', 'matrix-head');
    matrixHead.append(
      el('h3', '', result.domainTitle || 'Consumer vs Provider Contract Compatibility Matrix'),
      el('span', 'matrix-count', visibleRows.length + ' of ' + allRows.length + ' row(s)')
    );
    matrixBlock.appendChild(matrixHead);

    if (cols.length && visibleRows.length) {
      const scroller = el('div', 'matrix-scroll');
      const tbl = el('table', 'domain-table');
      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      cols.forEach((c) => hr.appendChild(el('th', '', c.label)));
      thead.appendChild(hr);
      tbl.appendChild(thead);

      const tbody = document.createElement('tbody');
      visibleRows.forEach((r) => {
        const tr = document.createElement('tr');
        const meta = classifyVerdict(r.verdict);
        cols.forEach((c) => {
          const td = document.createElement('td');
          const val = r[c.key];
          if (c.key === 'verdict') {
            td.appendChild(el('span', 'verdict-cell-pill verdict-cell-' + meta.tone, String(val == null ? '—' : val)));
          } else {
            td.textContent = val == null ? '—' : String(val);
          }
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      scroller.appendChild(tbl);
      matrixBlock.appendChild(scroller);
    } else {
      matrixBlock.appendChild(el('div', 'wire-empty', 'No matrix rows match the active filter.'));
    }

    panel.appendChild(matrixBlock);
    return panel;
  }

  function rerenderDomainPanelInPlace() {
    if (!lastResult) return;
    const existing = output.querySelector('[data-domain-panel="' + spec.id + '"]');
    if (!existing) {
      renderResult(lastResult, lastInput);
      return;
    }
    const fresh = renderDomainPanel(lastResult, lastInput);
    existing.replaceWith(fresh);
  }

  function renderFindingsSection(result) {
    const frag = document.createDocumentFragment();

    const fHead = el('div', 'findings-section-head');
    fHead.appendChild(el('h3', '', 'Contract Audit Findings (' + (result.findings || []).length + ')'));
    frag.appendChild(fHead);

    const filterBar = el('div', 'sev-filter-bar');
    ['all', 'critical', 'high', 'medium', 'low'].forEach((sev) => {
      const cnt = sev === 'all'
        ? (result.findings || []).length
        : (result.findings || []).filter((f) => f.severity === sev).length;
      const b = el('button', 'chip-btn' + (activeSeverity === sev ? ' active' : ''), sev.toUpperCase() + ' (' + cnt + ')');
      b.type = 'button';
      b.setAttribute('data-severity', sev);
      b.addEventListener('click', () => {
        activeSeverity = sev;
        rerenderFindingsInPlace();
      });
      filterBar.appendChild(b);
    });
    frag.appendChild(filterBar);

    const wrap = el('div', 'findings');
    const filtered = activeSeverity === 'all'
      ? (result.findings || [])
      : (result.findings || []).filter((f) => f.severity === activeSeverity);

    if (!filtered.length) {
      const empty = el('div', 'finding-empty');
      empty.append(
        el('strong', '', 'Zero findings in this view.'),
        el('p', '', activeSeverity === 'all'
          ? 'All contract paths and test mock fixtures verified backward-compatible.'
          : 'No ' + activeSeverity.toUpperCase() + ' findings detected in this run.')
      );
      wrap.appendChild(empty);
    } else {
      filtered.forEach((item) => {
        const card = el('article', 'finding finding-' + item.severity);
        const fh = el('div', 'finding-head');
        fh.append(
          el('span', 'severity severity-' + item.severity, item.severity),
          el('h3', '', item.title)
        );
        card.append(fh, el('p', '', item.detail));
        if (item.fixPatch) {
          card.appendChild(el('div', 'finding-fix', 'Fix: ' + item.fixPatch));
        }
        if (item.ruleId || item.meta || item.uri) {
          const metaRow = el('div', 'finding-meta-row');
          if (item.ruleId) metaRow.appendChild(el('span', 'finding-rule-tag', item.ruleId));
          if (item.uri) metaRow.appendChild(el('small', '', item.uri + ':' + (item.startLine || 1)));
          if (item.meta) metaRow.appendChild(el('small', '', item.meta));
          card.appendChild(metaRow);
        }
        wrap.appendChild(card);
      });
    }
    frag.appendChild(wrap);
    return frag;
  }

  function rerenderFindingsInPlace() {
    if (!lastResult) return;
    const container = output.querySelector('[data-findings-host="1"]');
    if (!container) {
      renderResult(lastResult, lastInput);
      return;
    }
    container.replaceChildren(renderFindingsSection(lastResult));
  }

  function renderResult(result, input) {
    lastResult = result;
    lastInput = input;
    output.replaceChildren();

    const head = el('div', 'result-head');
    const left = el('div');
    left.append(
      el('p', 'eyebrow', 'CASE ' + result.case.id + ' · GATE: ' + String(result.case.gate).toUpperCase()),
      el('h2', '', 'Contract Verification Receipt')
    );
    head.appendChild(left);

    const btnWrap = el('div', 'actions');

    const mdBtn = el('button', 'button button-quiet', 'Copy PR Markdown');
    mdBtn.type = 'button';
    mdBtn.setAttribute('data-copy-markdown', '1');
    mdBtn.addEventListener('click', () => {
      const md = buildPrSummaryMarkdown(lastResult, lastInput);
      copyToClipboard(md).then(() => {
        mdBtn.textContent = '✓ Copied PR Markdown';
        setStatus('Copied PR Markdown verification report to clipboard.', 'good');
        setTimeout(() => {
          mdBtn.textContent = 'Copy PR Markdown';
        }, 2000);
      });
    });
    btnWrap.appendChild(mdBtn);

    const sarifBtn = el('button', 'button button-quiet', 'Export SARIF 2.1.0 ↓');
    sarifBtn.type = 'button';
    sarifBtn.setAttribute('data-export-sarif', '1');
    sarifBtn.addEventListener('click', () => {
      const sarifObj = typeof Tool.toSarif === 'function'
        ? Tool.toSarif(lastResult, currentSourceUri())
        : { version: '2.1.0', runs: [] };
      downloadBlob(
        spec.id.toLowerCase() + '-' + spec.slug + '.sarif.json',
        JSON.stringify(sarifObj, null, 2),
        'application/sarif+json'
      );
      setStatus('Exported OASIS SARIF 2.1.0 report (' + spec.id.toLowerCase() + '-' + spec.slug + '.sarif.json).', 'good');
    });
    btnWrap.appendChild(sarifBtn);

    const jsonBtn = el('button', 'button button-quiet', 'Export JSON ↓');
    jsonBtn.type = 'button';
    jsonBtn.setAttribute('data-export-json', '1');
    jsonBtn.addEventListener('click', () => {
      downloadBlob(
        spec.id.toLowerCase() + '-receipt.json',
        JSON.stringify({
          format: '500-standalone-v3-receipt',
          generatedAt: new Date().toISOString(),
          app: {
            id: spec.id,
            name: spec.name,
            mode: spec.mode,
            version: Tool.version || '3.5.0',
            auditedScore: spec.score
          },
          input: lastInput,
          result: lastResult
        }, null, 2),
        'application/json'
      );
      setStatus('Exported signed local JSON contract receipt.', 'good');
    });
    btnWrap.appendChild(jsonBtn);

    if (result.artifact) {
      const artBtn = el('button', 'button button-quiet', 'Download Artifact ↓');
      artBtn.type = 'button';
      artBtn.setAttribute('data-export-artifact', '1');
      artBtn.addEventListener('click', () => {
        const ext = result.artifactExt || '.md';
        downloadBlob(spec.id.toLowerCase() + '-artifact' + ext, result.artifact, 'text/plain;charset=utf-8');
        setStatus('Downloaded artifact (' + ext + ').', 'good');
      });
      btnWrap.appendChild(artBtn);
    }
    head.appendChild(btnWrap);
    output.appendChild(head);

    const summaryEl = el('p', 'summary', result.summary);
    summaryEl.dataset.gate = result.case.gate;
    output.appendChild(summaryEl);

    const mGrid = el('div', 'metrics');
    (result.metrics || []).forEach((m) => {
      const card = el('div', 'metric');
      const valCls = 'metric-value' + (m.tone ? ' ' + m.tone : '') + (m.label === 'Endpoint' ? ' metric-endpoint' : '');
      card.append(
        el('span', 'metric-label', m.label),
        el('strong', valCls, String(m.value))
      );
      mGrid.appendChild(card);
    });
    output.appendChild(mGrid);

    output.appendChild(renderDomainPanel(result, input));

    const findingsHost = el('div');
    findingsHost.setAttribute('data-findings-host', '1');
    findingsHost.appendChild(renderFindingsSection(result));
    output.appendChild(findingsHost);

    if (result.artifact) {
      const artSec = el('section', 'artifact');
      artSec.append(el('p', 'eyebrow', 'Generated Artifact'), el('pre', '', result.artifact));
      output.appendChild(artSec);
    }

    const tone = result.case.gate === 'Ready'
      ? 'good'
      : result.case.gate === 'Blocked' ? 'bad' : 'warn';
    setStatus(
      (result.findings || []).length + ' finding(s) · Case gate: ' + result.case.gate,
      tone
    );
  }

  function execute() {
    try {
      const input = collectInput();
      const uris = {
        baselineUri: loadedNames.before || undefined,
        candidateUri: loadedNames.after || undefined,
        mockUri: loadedNames.mockJson || undefined
      };
      const result = Tool.run(input, uris);
      activeSeverity = 'all';
      activeBridgeFilter = 'all';
      selectedRowKey = null;
      renderResult(result, input);
    } catch (err) {
      output.replaceChildren();
      const box = el('div', 'error-box');
      box.append(
        el('strong', '', 'Input validation blocked execution'),
        el('p', '', err.message || 'Invalid contract input.')
      );
      output.appendChild(box);
      setStatus('Validation error: ' + (err.message || 'check input'), 'bad');
    }
  }

  // Wire File Drop Bar & Individual File Pickers
  if (fileDrop) {
    fileDrop.addEventListener('dragover', (e) => {
      e.preventDefault();
      fileDrop.classList.add('is-dragover');
    });
    fileDrop.addEventListener('dragleave', () => {
      fileDrop.classList.remove('is-dragover');
    });
    fileDrop.addEventListener('drop', (e) => {
      e.preventDefault();
      fileDrop.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        handleMultiFileDrop(e.dataTransfer.files);
      }
    });
  }

  if (fileBaselineInput) {
    fileBaselineInput.addEventListener('change', () => {
      if (fileBaselineInput.files && fileBaselineInput.files[0]) {
        loadSingleFileIntoSlot(fileBaselineInput.files[0], 'before');
        fileBaselineInput.value = '';
      }
    });
  }

  if (fileCandidateInput) {
    fileCandidateInput.addEventListener('change', () => {
      if (fileCandidateInput.files && fileCandidateInput.files[0]) {
        loadSingleFileIntoSlot(fileCandidateInput.files[0], 'after');
        fileCandidateInput.value = '';
      }
    });
  }

  if (fileMockInput) {
    fileMockInput.addEventListener('change', () => {
      if (fileMockInput.files && fileMockInput.files[0]) {
        loadSingleFileIntoSlot(fileMockInput.files[0], 'mockJson');
        fileMockInput.value = '';
      }
    });
  }

  sampleBtn.addEventListener('click', () => {
    loadedNames = { before: null, after: null, mockJson: null };
    const firstPresetId = spec.presets && spec.presets[0] ? spec.presets[0].id : null;
    applyInputData(spec.sample, firstPresetId);
    execute();
    setStatus('Seeded sample loaded and verified.', 'neutral');
  });

  clearBtn.addEventListener('click', () => {
    activePresetId = null;
    loadedNames = { before: null, after: null, mockJson: null };
    syncPresetChips();
    fields.querySelectorAll('[data-key]').forEach((ctrl) => {
      if (ctrl.type === 'checkbox') ctrl.checked = false;
      else ctrl.value = '';
      updatePaneBadge(ctrl.dataset.key, '');
    });
    setMockDrawerState(false);
    renderEmptyState('Cleared.', 'Paste or drop Consumer/Provider JSON, OpenAPI 3.0/3.1 YAML, or a test mock fixture.');
    setStatus('Cleared input fields.', 'neutral');
  });

  if (formatBtn) {
    formatBtn.addEventListener('click', () => {
      const keys = ['before', 'after', 'mockJson'];
      let formatted = 0;
      let yamlSkipped = 0;
      let errPane = null;
      keys.forEach((k) => {
        const area = fields.querySelector('[data-key="' + k + '"]');
        if (!area || !area.value.trim()) return;
        const trimmed = area.value.trim();
        if (k !== 'mockJson' && trimmed[0] !== '{' && trimmed[0] !== '[') {
          yamlSkipped++;
          return;
        }
        try {
          area.value = JSON.stringify(JSON.parse(trimmed), null, 2);
          updatePaneBadge(k, area.value);
          formatted++;
        } catch (err) {
          const label = k === 'before' ? 'Baseline/Consumer' : k === 'after' ? 'Candidate/Provider' : 'Mock Fixture';
          errPane = label + ' JSON: ' + err.message;
        }
      });
      if (errPane) setStatus('Cannot format — ' + errPane, 'bad');
      else if (formatted && yamlSkipped) setStatus('Formatted ' + formatted + ' JSON pane(s); preserved ' + yamlSkipped + ' YAML pane(s).', 'good');
      else if (formatted) setStatus('Formatted ' + formatted + ' JSON pane(s).', 'good');
      else if (yamlSkipped) setStatus('YAML panes preserved as-is (Format JSON applies to JSON panes).', 'neutral');
      else setStatus('Nothing to format — paste JSON first.', 'neutral');
    });
  }

  runBtn.addEventListener('click', execute);

  fields.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      execute();
    }
  });

  renderPresets();
  const initialPresetId = spec.presets && spec.presets[0] ? spec.presets[0].id : null;
  applyInputData(spec.sample, initialPresetId);
  execute();
})();
