/* School Manager — offline PWA (vanilla JS, no dependencies) */
(() => {
  'use strict';

  const KEY = 'school-manager.v1';
  const DEFAULT_CLASSES = [
    'Nursery', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'
  ];

  /* ---------- helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const pad = (n) => String(n).padStart(2, '0');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const monthStr = () => todayStr().slice(0, 7);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const money = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-US');
  const fmtDate = (s) => {
    if (!s) return '';
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  };

  /* ---------- state ---------- */
  function defaults() {
    return { schoolName: 'My School', classes: DEFAULT_CLASSES.slice(), students: [], fees: [], attendance: {} };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const saved = JSON.parse(raw);
      const base = defaults();
      return {
        schoolName: typeof saved.schoolName === 'string' ? saved.schoolName : base.schoolName,
        classes: Array.isArray(saved.classes) && saved.classes.length ? saved.classes : base.classes,
        students: Array.isArray(saved.students) ? saved.students : [],
        fees: Array.isArray(saved.fees) ? saved.fees : [],
        attendance: saved.attendance && typeof saved.attendance === 'object' ? saved.attendance : {}
      };
    } catch (err) {
      return defaults();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      toast('Storage is full — please export a backup.');
    }
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  /* ---------- navigation ---------- */
  const VIEWS = ['home', 'students', 'attendance', 'fees', 'settings'];
  function go(view) {
    if (!VIEWS.includes(view)) return;
    VIEWS.forEach((v) => {
      $(`#view-${v}`).classList.toggle('active', v === view);
      const tab = $(`.tab[data-view="${v}"]`);
      if (tab) tab.classList.toggle('active', v === view);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- modal ---------- */
  function openModal(title, bodyHtml, onSubmit) {
    $('#modalTitle').textContent = title;
    const form = $('#modalForm');
    form.innerHTML =
      bodyHtml +
      '<div class="row-actions">' +
        '<button class="btn btn-primary" type="submit">Save</button>' +
        '<button class="btn" type="button" data-action="modal-close">Cancel</button>' +
      '</div>';
    $('#modal').classList.remove('hidden');
    form.onsubmit = (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      if (onSubmit(data) !== false) closeModal();
    };
    const first = form.querySelector('input, select');
    if (first) setTimeout(() => first.focus(), 60);
  }

  function closeModal() {
    $('#modal').classList.add('hidden');
    $('#modalForm').innerHTML = '';
  }

  /* ---------- stats ---------- */
  function attendanceStats(studentId) {
    let present = 0;
    let absent = 0;
    for (const record of Object.values(state.attendance)) {
      const mark = record[studentId];
      if (mark === 'P') present++;
      else if (mark === 'A') absent++;
    }
    const total = present + absent;
    return { present, absent, total, percent: total ? Math.round((present * 100) / total) : null };
  }

  function feesForStudent(studentId) {
    return state.fees.filter((f) => f.studentId === studentId);
  }

  function paidTotal(studentId) {
    return feesForStudent(studentId).reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  }

  /* ---------- select helpers ---------- */
  function fillSelect(el, html) {
    const current = el.value;
    el.innerHTML = html;
    if ([...el.options].some((o) => o.value === current)) el.value = current;
  }

  function renderSelects() {
    const classOpts = '<option value="">All classes</option>' +
      state.classes.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    fillSelect($('#classFilter'), classOpts);
    fillSelect($('#attClass'), classOpts);

    const studentOpts = '<option value="">All students</option>' +
      state.students.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
    fillSelect($('#feeStudent'), studentOpts);
  }

  /* ---------- students ---------- */
  function filteredStudents() {
    const term = $('#studentSearch').value.trim().toLowerCase();
    const cls = $('#classFilter').value;
    return state.students.filter((s) => {
      if (cls && s.className !== cls) return false;
      if (!term) return true;
      return [s.name, s.roll, s.phone, s.className]
        .some((v) => String(v ?? '').toLowerCase().includes(term));
    });
  }

  function renderStudents() {
    const list = $('#studentList');
    const rows = filteredStudents();
    $('#studentEmpty').classList.toggle('hidden', rows.length > 0);
    $('#studentEmpty').textContent = state.students.length
      ? 'No student matches this filter.'
      : 'No students yet. Tap “+ Add”.';

    list.innerHTML = rows.map((s) => {
      const att = attendanceStats(s.id);
      const paid = paidTotal(s.id);
      return `
        <div class="item">
          <div class="item-main">
            <strong>${esc(s.name)}</strong>
            <span class="muted">${esc(s.className || 'No class')} · Roll ${esc(s.roll || '—')}</span>
            <span class="muted">${s.phone ? esc(s.phone) + ' · ' : ''}Att ${att.percent === null ? '–' : att.percent + '%'} · Paid ${money(paid)}</span>
          </div>
          <div class="item-actions">
            <button class="icon-btn" data-action="student-edit" data-id="${esc(s.id)}" title="Edit">✏️</button>
            <button class="icon-btn" data-action="student-del" data-id="${esc(s.id)}" title="Delete">🗑️</button>
          </div>
        </div>`;
    }).join('');
  }

  function studentModal(id) {
    const s = id ? state.students.find((x) => x.id === id) : null;
    if (id && !s) return;
    openModal(s ? 'Edit student' : 'Add student', `
      <label class="field"><span>Name *</span><input name="name" required maxlength="60" value="${esc(s?.name || '')}" /></label>
      <label class="field"><span>Class</span>
        <select name="className">
          ${state.classes.map((c) => `<option value="${esc(c)}" ${s?.className === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </label>
      <label class="field"><span>Roll no</span><input name="roll" maxlength="20" value="${esc(s?.roll || '')}" /></label>
      <label class="field"><span>Phone</span><input name="phone" type="tel" maxlength="25" value="${esc(s?.phone || '')}" /></label>
      <label class="field"><span>Monthly fee (Rs)</span><input name="fee" type="number" min="0" step="1" value="${s?.fee ?? ''}" /></label>
    `, (data) => {
      const name = String(data.name || '').trim();
      if (!name) { toast('Name is required'); return false; }
      const patch = {
        name,
        className: String(data.className || ''),
        roll: String(data.roll || '').trim(),
        phone: String(data.phone || '').trim(),
        fee: Number(data.fee) || 0
      };
      if (s) Object.assign(s, patch);
      else state.students.push({ id: uid(), ...patch });
      saveState();
      render();
      toast(s ? 'Student updated' : 'Student added');
    });
  }

  function deleteStudent(id) {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    if (!confirm(`Delete ${s.name}? Their attendance and fee records will also be removed.`)) return;
    state.students = state.students.filter((x) => x.id !== id);
    state.fees = state.fees.filter((f) => f.studentId !== id);
    for (const record of Object.values(state.attendance)) delete record[id];
    saveState();
    render();
    toast('Student deleted');
  }

  /* ---------- attendance ---------- */
  function attRecord(date) {
    if (!state.attendance[date]) state.attendance[date] = {};
    return state.attendance[date];
  }

  function attStudents() {
    const cls = $('#attClass').value;
    return state.students.filter((s) => !cls || s.className === cls);
  }

  function renderAttendance() {
    const date = $('#attDate').value || todayStr();
    const record = state.attendance[date] || {};
    const rows = attStudents();
    const list = $('#attList');

    let present = 0;
    let absent = 0;
    let leave = 0;

    list.innerHTML = rows.map((s) => {
      const mark = record[s.id] || '';
      if (mark === 'P') present++;
      else if (mark === 'A') absent++;
      else if (mark === 'L') leave++;
      return `
        <div class="item">
          <div class="item-main">
            <strong>${esc(s.name)}</strong>
            <span class="muted">${esc(s.className || 'No class')} · Roll ${esc(s.roll || '—')}</span>
          </div>
          <div class="seg">
            <button type="button" class="${mark === 'P' ? 'on-P' : ''}" data-action="att-mark" data-id="${esc(s.id)}" data-value="P" title="Present">P</button>
            <button type="button" class="${mark === 'A' ? 'on-A' : ''}" data-action="att-mark" data-id="${esc(s.id)}" data-value="A" title="Absent">A</button>
            <button type="button" class="${mark === 'L' ? 'on-L' : ''}" data-action="att-mark" data-id="${esc(s.id)}" data-value="L" title="Leave">L</button>
          </div>
        </div>`;
    }).join('');

    $('#attEmpty').classList.toggle('hidden', rows.length > 0);
    $('#attP').textContent = present + ' P';
    $('#attA').textContent = absent + ' A';
    $('#attL').textContent = leave + ' L';
  }

  function markAttendance(id, value) {
    const date = $('#attDate').value || todayStr();
    const record = attRecord(date);
    if (record[id] === value) delete record[id];
    else record[id] = value;
    saveState();
    renderAttendance();
    renderHome();
  }

  function markAll(value) {
    const date = $('#attDate').value || todayStr();
    const record = attRecord(date);
    for (const s of attStudents()) record[s.id] = value;
    saveState();
    renderAttendance();
    renderHome();
    toast(value === 'P' ? 'All marked present' : 'All marked absent');
  }

  function clearAttendance() {
    const date = $('#attDate').value || todayStr();
    const record = state.attendance[date];
    if (record) {
      for (const s of attStudents()) delete record[s.id];
    }
    saveState();
    renderAttendance();
    renderHome();
  }

  /* ---------- fees ---------- */
  function renderFees() {
    const filter = $('#feeStudent').value;
    const rows = state.fees
      .filter((f) => !filter || f.studentId === filter)
      .slice()
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));

    $('#feeEmpty').classList.toggle('hidden', rows.length > 0);

    $('#feeList').innerHTML = rows.map((f) => {
      const student = state.students.find((s) => s.id === f.studentId);
      return `
        <div class="item">
          <div class="item-main">
            <strong>${esc(student ? student.name : 'Deleted student')}</strong>
            <span class="muted">${fmtDate(f.date)}${f.note ? ' · ' + esc(f.note) : ''}</span>
          </div>
          <div class="item-actions">
            <span class="amount">${money(f.amount)}</span>
            <button class="icon-btn" data-action="fee-del" data-id="${esc(f.id)}" title="Delete">🗑️</button>
          </div>
        </div>`;
    }).join('');
  }

  function feeModal() {
    if (!state.students.length) { toast('Add a student first'); return; }
    const options = state.students
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}${s.className ? ' — ' + esc(s.className) : ''}</option>`)
      .join('');
    const preselected = $('#feeStudent').value;
    openModal('Record payment', `
      <label class="field"><span>Student</span><select name="studentId">${options}</select></label>
      <label class="field"><span>Amount (Rs) *</span><input name="amount" type="number" min="1" step="1" required /></label>
      <label class="field"><span>Date</span><input name="date" type="date" value="${todayStr()}" /></label>
      <label class="field"><span>Note</span><input name="note" maxlength="60" placeholder="e.g. December fee" /></label>
    `, (data) => {
      const amount = Number(data.amount);
      if (!amount || amount <= 0) { toast('Enter a valid amount'); return false; }
      state.fees.push({
        id: uid(),
        studentId: data.studentId,
        amount,
        date: data.date || todayStr(),
        note: String(data.note || '').trim()
      });
      saveState();
      render();
      toast('Payment recorded');
    });
    if (preselected) $('#modalForm select[name="studentId"]').value = preselected;
  }

  function deleteFee(id) {
    state.fees = state.fees.filter((f) => f.id !== id);
    saveState();
    render();
    toast('Payment deleted');
  }

  /* ---------- home ---------- */
  function renderHome() {
    const date = todayStr();
    const record = state.attendance[date] || {};
    const marks = Object.values(record);
    const present = marks.filter((m) => m === 'P').length;
    const absent = marks.filter((m) => m === 'A').length;
    const leave = marks.filter((m) => m === 'L').length;
    const total = present + absent;

    $('#statStudents').textContent = String(state.students.length);
    $('#statPresent').textContent = String(present);
    $('#statPercent').textContent = total ? Math.round((present * 100) / total) + '%' : '–';

    const month = monthStr();
    const monthFees = state.fees
      .filter((f) => String(f.date).startsWith(month))
      .reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
    $('#statFees').textContent = money(monthFees);

    const glance = $('#homeAttendance');
    if (!marks.length) {
      glance.className = 'empty';
      glance.textContent = 'No attendance marked yet today. Tap “Take attendance”.';
    } else {
      glance.className = 'chips';
      glance.innerHTML = `
        <span class="chip ok">${present} present</span>
        <span class="chip bad">${absent} absent</span>
        <span class="chip warn">${leave} leave</span>`;
    }

    const recent = state.fees
      .slice()
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 4);
    const recentEl = $('#homeFees');
    if (!recent.length) {
      recentEl.innerHTML = '<p class="empty">No payments yet.</p>';
    } else {
      recentEl.innerHTML = recent.map((f) => {
        const student = state.students.find((s) => s.id === f.studentId);
        return `
          <div class="item">
            <div class="item-main">
              <strong>${esc(student ? student.name : 'Deleted student')}</strong>
              <span class="muted">${fmtDate(f.date)}${f.note ? ' · ' + esc(f.note) : ''}</span>
            </div>
            <span class="amount">${money(f.amount)}</span>
          </div>`;
      }).join('');
    }
  }

  /* ---------- settings ---------- */
  function renderSettings() {
    $('#schoolNameInput').value = state.schoolName;
    $('#classesInput').value = state.classes.join(', ');
  }

  function saveSettings() {
    const name = $('#schoolNameInput').value.trim();
    const classes = $('#classesInput').value
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .filter((c, i, arr) => arr.indexOf(c) === i);

    state.schoolName = name || 'My School';
    if (classes.length) state.classes = classes;
    saveState();
    render();
    toast('Settings saved');
  }

  function exportBackup() {
    const payload = { app: 'school-manager', version: 1, exportedAt: new Date().toISOString(), state };
    const json = JSON.stringify(payload, null, 2);
    const filename = `school-backup-${todayStr()}.json`;

    // Inside the Android APK, hand the file to the native Downloads saver.
    if (window.AndroidBridge && typeof window.AndroidBridge.saveBackup === 'function') {
      try {
        window.AndroidBridge.saveBackup(json, filename);
        toast('Backup saved to Downloads');
      } catch (err) {
        toast('Backup failed');
      }
      return;
    }

    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `school-backup-${todayStr()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast('Backup downloaded');
  }

  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = parsed && parsed.state ? parsed.state : parsed;
        if (!incoming || !Array.isArray(incoming.students)) throw new Error('Not a School Manager backup');
        if (!confirm('Import this backup? Current data will be replaced.')) return;
        state = {
          schoolName: typeof incoming.schoolName === 'string' ? incoming.schoolName : 'My School',
          classes: Array.isArray(incoming.classes) && incoming.classes.length ? incoming.classes : DEFAULT_CLASSES.slice(),
          students: incoming.students,
          fees: Array.isArray(incoming.fees) ? incoming.fees : [],
          attendance: incoming.attendance && typeof incoming.attendance === 'object' ? incoming.attendance : {}
        };
        saveState();
        render();
        toast('Backup imported');
      } catch (err) {
        toast('Invalid backup file');
      }
    };
    reader.readAsText(file);
  }

  function resetAll() {
    if (!confirm('Delete ALL students, attendance and fee records? This cannot be undone.')) return;
    if (!confirm('Are you absolutely sure? Export a backup first if needed.')) return;
    state = defaults();
    saveState();
    render();
    toast('All data deleted');
  }

  /* ---------- render all ---------- */
  function render() {
    $('#schoolName').textContent = state.schoolName || 'School Manager';
    $('#todayLabel').textContent = new Date().toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    renderSelects();
    renderHome();
    renderStudents();
    renderAttendance();
    renderFees();
    renderSettings();
    document.title = (state.schoolName || 'School Manager') + ' — School Manager';
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id;

    switch (action) {
      case 'go': go(el.dataset.view); break;
      case 'student-new': studentModal(null); break;
      case 'student-edit': studentModal(id); break;
      case 'student-del': deleteStudent(id); break;
      case 'att-mark': markAttendance(id, el.dataset.value); break;
      case 'att-all': markAll(el.dataset.value); break;
      case 'att-clear': clearAttendance(); break;
      case 'fee-new': feeModal(); break;
      case 'fee-del': deleteFee(id); break;
      case 'save-settings': saveSettings(); break;
      case 'export': exportBackup(); break;
      case 'reset': resetAll(); break;
      case 'modal-close': closeModal(); break;
    }
  });

  $('#modal').addEventListener('click', (event) => {
    if (event.target === $('#modal')) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal();
  });

  $('#studentSearch').addEventListener('input', renderStudents);
  $('#classFilter').addEventListener('change', renderStudents);
  $('#attClass').addEventListener('change', renderAttendance);
  $('#attDate').addEventListener('change', renderAttendance);
  $('#feeStudent').addEventListener('change', renderFees);
  $('#importFile').addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) importBackup(file);
    event.target.value = '';
  });

  /* ---------- PWA install ---------- */
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    $('#installBtn').classList.remove('hidden');
  });

  $('#installBtn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (err) { /* ignore */ }
    deferredPrompt = null;
    $('#installBtn').classList.add('hidden');
  });

  window.addEventListener('appinstalled', () => {
    $('#installBtn').classList.add('hidden');
    toast('App installed on this device');
  });

  /* ---------- init ---------- */
  $('#attDate').value = todayStr();
  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
