(function () {
  'use strict';
  var L = window.TermsLogic;
  var state = {
    invoices: L.SAMPLE_INVOICES.map(function (x) { return Object.assign({}, x); }),
    targetDays: 30, discountPct: 2, earlyDays: 10,
    lang: 'english', sender: '', msgId: L.SAMPLE_INVOICES[0].id,
  };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = 100;

  function opts() { return { targetDays: state.targetDays, discountPct: state.discountPct, earlyDays: state.earlyDays }; }
  function verdictPill(r) {
    var map = {
      'worth-it': ['good', 'Worth offering'],
      'expensive': ['bad', 'Expensive — negotiate days instead'],
      'borderline': ['mid', 'Borderline'],
      'no-gain': ['none', 'No days gained'],
    };
    var m = map[r.verdict] || map.none;
    return '<span class="pill ' + m[0] + '">' + m[1] + '</span>';
  }
  function dayColour(days) {
    // sage-green (short wait) -> brass -> rust (long wait), as CSS hex
    var t = Math.min(1, Math.max(0, (days - 15) / 105));
    var stops = [[127, 176, 138], [201, 162, 75], [198, 90, 53]];
    var a = t < 0.5 ? stops[0] : stops[1], b = t < 0.5 ? stops[1] : stops[2], k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    var c = a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); });
    return { css: 'rgb(' + c.join(',') + ')', rgb: c };
  }

  /* ---------- ledger inputs (rebuilt only on add/remove/reset, so typing keeps focus) ---------- */
  function renderLedger() {
    $('rows').innerHTML = state.invoices.map(function (inv, i) {
      return '<tr data-i="' + i + '">' +
        '<td><input class="buyer-in" data-k="buyer" type="text" maxlength="60" value="' + esc(inv.buyer) + '" aria-label="Buyer name"></td>' +
        '<td><input data-k="amount" type="number" min="0" step="10000" value="' + inv.amount + '" aria-label="Invoice amount rupees"></td>' +
        '<td><input data-k="termsDays" type="number" min="0" max="365" step="1" value="' + inv.termsDays + '" aria-label="Current terms days"></td>' +
        '<td><input data-k="marginPct" type="number" min="0" max="100" step="0.5" value="' + inv.marginPct + '" aria-label="Margin percent"></td>' +
        '<td><input data-k="costCapitalPct" type="number" min="0" max="60" step="0.5" value="' + inv.costCapitalPct + '" aria-label="Cost of capital percent"></td>' +
        '<td class="wait-cell" data-wait>—</td>' +
        '<td><button type="button" class="remove-btn" data-remove="' + i + '" aria-label="Remove ' + esc(inv.buyer) + '">✕</button></td></tr>';
    }).join('');
    $('msgBuyer').innerHTML = state.invoices.map(function (inv) {
      return '<option value="' + esc(inv.id) + '"' + (inv.id === state.msgId ? ' selected' : '') + '>' + esc(inv.buyer) + '</option>';
    }).join('');
  }

  /* ---------- outputs ---------- */
  var gap = null; // three.js handle
  function render() {
    var p = L.analysePortfolio(state.invoices, opts());
    var t = p.totals;
    $('kpiLocked').textContent = L.formatINR(t.locked);
    $('kpiLockedSub').textContent = 'locked across ' + t.buyerCount + ' buyer' + (t.buyerCount === 1 ? '' : 's') + ' · ' + L.formatINRFull(t.locked);
    $('kpiWait').textContent = L.formatINR(t.costOfWaiting);
    $('kpiDays').textContent = t.weightedDays + ' days';
    $('kpiFreed').textContent = L.formatINR(t.cashPulledForward);
    $('kpiFreedSub').textContent = 'arrives earlier at ' + state.targetDays + '-day terms';
    $('kpiSaved').textContent = L.formatINR(t.interestSaved);
    $('kpiWorst').innerHTML = p.worst
      ? 'Biggest drag: <strong>' + esc(p.worst.buyer) + '</strong> — ' + L.formatINR(p.worst.locked) +
        ' for ' + p.worst.termsDays + ' days costs ' + L.formatINRFull(p.worst.costOfWaiting) +
        (p.worst.marginEatenPct != null ? ', eating ' + p.worst.marginEatenPct + '% of your margin on it.' : '.')
      : 'Add a buyer to see the drag.';
    document.querySelectorAll('.target-echo').forEach(function (e) { e.textContent = state.targetDays; });
    document.querySelectorAll('.discount-echo').forEach(function (e) { e.textContent = state.discountPct; });

    // wait cells inside ledger
    document.querySelectorAll('#rows tr').forEach(function (tr, i) {
      var cell = tr.querySelector('[data-wait]');
      if (cell && p.rows[i]) cell.textContent = L.formatINR(p.rows[i].costOfWaiting);
    });

    $('truthRows').innerHTML = p.sortedByCost.map(function (r) {
      return '<tr><td class="buyer-name">' + esc(r.buyer) + '<br><small>' + r.termsDays + 'd terms · ' + r.marginPct + '% margin</small></td>' +
        '<td>' + L.formatINR(r.locked) + '</td>' +
        '<td><strong>' + L.formatINRFull(r.costOfWaiting) + '</strong><br><small>' + L.formatINRFull(r.costPerDay) + '/day</small></td>' +
        '<td>' + (r.marginEatenPct == null ? '—' : r.marginEatenPct + '%') + '<br><small>net ' + L.formatINR(r.netMarginAfterWait) + '</small></td>' +
        '<td>' + (r.daysSaved > 0 ? L.formatINR(r.cashPulledForward) + ' pulled forward<br><small>saves ' + L.formatINRFull(r.interestSaved) + '</small>' : 'already at target') + '</td>' +
        '<td>' + L.formatINR(r.steadyStateRelease) + '</td>' +
        '<td>' + (r.annualisedDiscountPct == null ? '—' : '<strong>' + r.annualisedDiscountPct + '% / yr</strong>') +
          '<br><small>costs ' + L.formatINR(r.discountAmount) + ', saves ' + L.formatINR(r.interestSavedByDiscount) + ' interest</small></td>' +
        '<td>' + verdictPill(r) + '</td></tr>';
    }).join('') || '<tr><td colspan="8">No buyers yet — add one above.</td></tr>';

    var w = p.worst;
    $('insight').innerHTML = w
      ? 'Read it plainly: at <strong>' + state.targetDays + '-day terms</strong> you pull <strong>' + L.formatINR(t.cashPulledForward) +
        '</strong> forward and save <strong>' + L.formatINRFull(t.interestSaved) + '</strong> per cycle. ' +
        'A ' + state.discountPct + '% discount to be paid in ' + state.earlyDays + ' days costs ' +
        (w.annualisedDiscountPct == null ? 'nothing measurable — no days are gained from your longest buyer' :
          '<strong>' + w.annualisedDiscountPct + '% annualised</strong> on ' + esc(w.buyer) + ' — compare that with your cost of capital before offering it') + '.'
      : 'Add a buyer to see the plain-English read.';

    // legend / 2D fallback bars
    var maxAmt = Math.max.apply(null, p.rows.map(function (r) { return r.amount; }).concat([1]));
    $('barLegend').innerHTML = p.rows.map(function (r) {
      var c = dayColour(r.termsDays).css;
      return '<li><span class="swatch" style="background:' + c + '"></span><span>' + esc(r.buyer) + '</span>' +
        '<span class="meta">' + L.formatINR(r.locked) + ' · ' + r.termsDays + 'd · wait ' + L.formatINR(r.costOfWaiting) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="display:block;width:' + Math.round(r.amount / maxAmt * 100) + '%;background:' + c + '"></span></span></li>';
    }).join('');

    // message
    var row = p.rows.filter(function (r) { return r.id === state.msgId; })[0] || p.rows[0];
    if (row) state.msgId = row.id;
    $('letterText').textContent = row ? L.negotiationMessage(row, state.lang, state.sender) : 'Add a buyer first.';
    $('letterMeta').textContent = row ? (row.termsDays + 'd → ' + state.targetDays + 'd · ' + (state.lang === 'hinglish' ? 'Hinglish' : 'English')) : '';

    if (gap) gap.update(p.rows);
  }

  /* ---------- events ---------- */
  $('rows').addEventListener('input', function (e) {
    var tr = e.target.closest('tr'); if (!tr) return;
    var inv = state.invoices[+tr.dataset.i]; if (!inv) return;
    var k = e.target.dataset.k;
    inv[k] = k === 'buyer' ? e.target.value : (parseFloat(e.target.value) || 0);
    if (k === 'buyer') { // keep select labels fresh without rebuilding ledger inputs
      var sel = $('msgBuyer');
      if (sel.options[+tr.dataset.i]) sel.options[+tr.dataset.i].textContent = inv.buyer;
    }
    render();
  });
  $('rows').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-remove]'); if (!btn) return;
    state.invoices.splice(+btn.dataset.remove, 1);
    renderLedger(); render();
  });
  $('addBtn').addEventListener('click', function () {
    state.invoices.push({ id: 'inv-' + (++uid), buyer: 'New buyer', amount: 500000, termsDays: 60, marginPct: 15, costCapitalPct: 13 });
    renderLedger(); render();
    var inputs = document.querySelectorAll('#rows .buyer-in');
    if (inputs.length) { inputs[inputs.length - 1].focus(); inputs[inputs.length - 1].select(); }
  });
  $('resetBtn').addEventListener('click', function () {
    state.invoices = L.SAMPLE_INVOICES.map(function (x) { return Object.assign({}, x); });
    state.msgId = state.invoices[0].id;
    renderLedger(); render();
  });
  function bindRange(id, key, labelId) {
    $(id).addEventListener('input', function (e) {
      state[key] = parseFloat(e.target.value);
      $(labelId).textContent = e.target.value;
      if (key === 'targetDays') document.querySelectorAll('[data-target]').forEach(function (b) {
        b.classList.toggle('on', +b.dataset.target === state.targetDays);
      });
      render();
    });
  }
  bindRange('targetDays', 'targetDays', 'targetDaysVal');
  bindRange('discountPct', 'discountPct', 'discountVal');
  bindRange('earlyDays', 'earlyDays', 'earlyVal');
  document.querySelectorAll('[data-target]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.targetDays = +b.dataset.target;
      $('targetDays').value = state.targetDays;
      $('targetDaysVal').textContent = state.targetDays;
      document.querySelectorAll('[data-target]').forEach(function (x) { x.classList.toggle('on', x === b); });
      render();
    });
  });
  $('msgBuyer').addEventListener('change', function (e) { state.msgId = e.target.value; render(); });
  $('msgSender').addEventListener('input', function (e) { state.sender = e.target.value; render(); });
  function setLang(lang) {
    state.lang = lang;
    $('langEn').classList.toggle('on', lang === 'english');
    $('langHi').classList.toggle('on', lang === 'hinglish');
    render();
  }
  $('langEn').addEventListener('click', function () { setLang('english'); });
  $('langHi').addEventListener('click', function () { setLang('hinglish'); });
  $('copyBtn').addEventListener('click', function () {
    var text = $('letterText').textContent;
    function done() { $('copyStatus').textContent = 'Copied — paste it into email or WhatsApp.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) { $('copyStatus').textContent = 'Copy failed — select the letter text manually.'; }
      ta.remove();
    }
  });
  $('downloadBtn').addEventListener('click', function () {
    var blob = new Blob([$('letterText').textContent], { type: 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'termssetu-negotiation-message.txt'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    $('copyStatus').textContent = 'Downloaded as termssetu-negotiation-message.txt';
  });

  /* ---------- Three.js cashflow-gap bars ----------
     Height = locked amount. Depth + colour = days waited. Updates live. */
  function initGap() {
    var canvas = $('gapCanvas');
    if (!window.THREE) { $('canvasFallback').hidden = false; return null; }
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
    catch (e) { $('canvasFallback').hidden = false; return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 4.6, 9.2); camera.lookAt(0, 1.15, 0);
    scene.add(new THREE.AmbientLight(0xf3ead8, 0.75));
    var key = new THREE.DirectionalLight(0xe6c87a, 1.15); key.position.set(4, 8, 5); scene.add(key);
    var fill = new THREE.DirectionalLight(0x7fb08a, 0.45); fill.position.set(-6, 3, -2); scene.add(fill);

    var group = new THREE.Group(); scene.add(group);
    // ledger floor: brass ruled grid
    var grid = new THREE.GridHelper(11, 22, 0xc9a24b, 0x1e4d39);
    grid.material.transparent = true; grid.material.opacity = 0.5; grid.position.y = 0; group.add(grid);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 6),
      new THREE.MeshStandardMaterial({ color: 0x0a2e22, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; group.add(floor);
    // target-terms brass line across the back
    var lineMat = new THREE.LineBasicMaterial({ color: 0xe6c87a, transparent: true, opacity: 0.85 });
    var lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-5.2, 0.02, -1.9), new THREE.Vector3(5.2, 0.02, -1.9)]);
    group.add(new THREE.Line(lineGeo, lineMat));

    var bars = []; // {mesh, cap, targetH, row}
    function clearBars() {
      bars.forEach(function (b) {
        group.remove(b.mesh); group.remove(b.cap);
        b.mesh.geometry.dispose(); b.mesh.material.dispose();
        b.cap.geometry.dispose(); b.cap.material.dispose();
      });
      bars = [];
    }
    function update(rows) {
      clearBars();
      var maxAmt = Math.max.apply(null, rows.map(function (r) { return r.amount; }).concat([1]));
      var n = Math.max(rows.length, 1);
      var spacing = Math.min(2.1, 9.4 / n);
      rows.forEach(function (r, i) {
        var h = 0.25 + (r.amount / maxAmt) * 3.1;
        var depth = 0.45 + Math.min(1, r.termsDays / 120) * 1.55; // deeper = longer wait
        var c = dayColour(r.termsDays).rgb;
        var mesh = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(1.25, spacing * 0.62), 1, depth),
          new THREE.MeshStandardMaterial({ color: new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255), roughness: 0.38, metalness: 0.22 }));
        mesh.position.set((i - (n - 1) / 2) * spacing, 0, (depth - 1.2) * 0.35);
        mesh.scale.y = reduced ? h : 0.01;
        mesh.position.y = mesh.scale.y / 2;
        mesh.userData.row = r;
        group.add(mesh);
        var cap = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(1.33, spacing * 0.66), 0.07, depth + 0.08),
          new THREE.MeshStandardMaterial({ color: 0xe6c87a, roughness: 0.3, metalness: 0.65 }));
        cap.position.set(mesh.position.x, mesh.scale.y + 0.035, mesh.position.z);
        group.add(cap);
        bars.push({ mesh: mesh, cap: cap, targetH: h, row: r });
      });
      if (reduced) draw(0);
    }
    function resize() {
      // Buffer sized from the CANVAS element itself, never a wrapper.
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    var visible = true, raf = null, start = performance.now();
    function draw(now) {
      var t = (now - start) / 1000;
      bars.forEach(function (b) {
        if (!reduced) {
          b.mesh.scale.y += (b.targetH - b.mesh.scale.y) * 0.09;
          b.mesh.position.y = b.mesh.scale.y / 2;
          b.cap.position.y = b.mesh.scale.y + 0.035;
        }
      });
      group.rotation.y = reduced ? -0.32 : -0.32 + Math.sin(t * 0.35) * 0.14;
      renderer.render(scene, camera);
    }
    function loop(now) {
      if (!visible || document.hidden) { raf = null; return; }
      draw(now || performance.now());
      raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && visible && !document.hidden && !reduced) raf = requestAnimationFrame(loop); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        if (visible) { resize(); if (reduced) draw(0); else kick(); }
      }, { threshold: 0.05 }).observe(canvas);
    }
    document.addEventListener('visibilitychange', kick);
    window.addEventListener('resize', function () { resize(); if (reduced) draw(0); });

    // hover tooltip via raycast
    var ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), tip = $('tooltip');
    canvas.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(mouse, camera);
      var hit = ray.intersectObjects(bars.map(function (b) { return b.mesh; }))[0];
      if (hit) {
        var r = hit.object.userData.row;
        tip.hidden = false;
        tip.innerHTML = '<strong>' + esc(r.buyer) + '</strong><br>' + L.formatINR(r.locked) + ' locked · ' +
          r.termsDays + ' days<br>wait costs ' + L.formatINRFull(r.costOfWaiting);
        tip.style.left = Math.min(rect.width - 250, e.clientX - rect.left + 14) + 'px';
        tip.style.top = (e.clientY - rect.top + 12) + 'px';
      } else tip.hidden = true;
    });
    canvas.addEventListener('pointerleave', function () { tip.hidden = true; });

    resize();
    return { update: function (rows) { resize(); update(rows); kick(); } };
  }

  renderLedger();
  gap = initGap();
  render();
})();
