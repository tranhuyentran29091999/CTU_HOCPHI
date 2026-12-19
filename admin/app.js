/* Module Nhà trường – Phòng Tài chính ĐHCT */
(function () {
  const { fmt } = Store;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLORS = ['#2563eb', '#db2777', '#059669', '#d97706', '#7c3aed', '#0891b2', '#dc2626', '#4f46e5', '#65a30d', '#c026d3'];
  const colorOf = (id) => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  const avatar = (s, cls = '') => `<div class="av-s ${cls}" style="background:${colorOf(s.id)}">${fmt.initials(s.name)}</div>`;
  const STATUS = { paid: 'Đã thanh toán', unpaid: 'Chưa thanh toán', partial: 'Thanh toán một phần', carried: 'Đã chuyển nợ sang kỳ sau', none: 'Chưa phát sinh' };
  const badge = (st) => `<span class="badge ${st}">${STATUS[st]}</span>`;
  const typeBadge = (t) => (t === 'CH' ? '<span class="badge ch">Học viên CH</span>' : '<span class="badge dh">Sinh viên ĐH</span>');
  const icon = (n) => `<span class="material-symbols-outlined">${n}</span>`;

  let db = Store.load();
  let charts = [];
  const ui = { q: '', type: '', faculty: '', status: '', txq: '', txm: '' };

  // ---------- khung ----------
  function setHeader(title, crumb) {
    $('#title').textContent = title;
    $('#crumb').innerHTML = crumb || 'Phòng Tài chính';
    const t = Store.currentTerm(db);
    $('#termPill').innerHTML = `${icon('event')} ${t.status === 'open' ? 'Đang thu: ' : 'Kỳ gần nhất: '}${esc(t.name)}`;
    const c = $('#txCount');
    const today = db.transactions.filter((x) => new Date(x.time).toDateString() === new Date().toDateString()).length;
    c.hidden = !today;
    c.textContent = today;
  }

  function toast(msg, kind = 'ok') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.innerHTML = `${icon(kind === 'ok' ? 'check_circle' : 'info')}<div>${msg}</div>`;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }

  function modal(html, wide) {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${wide ? 'wide' : ''}">${html}</div>`;
    bg.addEventListener('click', (e) => {
      if (e.target === bg || e.target.closest('[data-close]')) bg.remove();
    });
    document.body.appendChild(bg);
    return bg;
  }

  function route() {
    charts.forEach((c) => c.destroy());
    charts = [];
    document.querySelectorAll('.modal-bg').forEach((m) => m.remove());
    const h = location.hash.replace(/^#\/?/, '');
    const [r, arg] = h.split('/');
    const name = r || 'dashboard';
    document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === (name === 'student' ? 'students' : name)));
    const v = $('#view');
    ({ dashboard, students, student: (el) => student(el, decodeURIComponent(arg || '')), terms, transactions, invoices }[name] || dashboard)(v);
    window.scrollTo(0, 0);
  }

  // ---------- tính toán ----------
  const studentById = (id) => db.students.find((s) => s.id === id);
  const billOf = (sid, tid) => db.bills.find((b) => b.studentId === sid && b.termId === tid);
  const debtOf = (sid) => Store.outstanding(db, sid);

  // ---------- TỔNG QUAN ----------
  function dashboard(v) {
    setHeader('Tổng quan');
    const term = Store.currentTerm(db);
    const bills = db.bills.filter((b) => b.termId === term.id);
    const due = bills.reduce((s, b) => s + b.total, 0);
    const paid = bills.reduce((s, b) => s + b.paid, 0);
    const totalDebt = db.students.reduce((s, x) => s + debtOf(x.id), 0);
    const nPaid = bills.filter((b) => b.status === 'paid').length;
    const pct = due ? Math.round((paid / due) * 100) : 0;
    const debtors = db.students.map((s) => ({ s, d: debtOf(s.id) })).filter((x) => x.d > 0).sort((a, b) => b.d - a.d);

    v.innerHTML = `
      <div class="grid g4">
        <div class="card kpi"><div class="lb">${icon('groups')} Sinh viên / Học viên</div><div class="v">${db.students.length}</div>
          <div class="s">${db.students.filter((s) => s.type === 'DH').length} SV đại học · ${db.students.filter((s) => s.type === 'CH').length} HV cao học</div></div>
        <div class="card kpi"><div class="lb">${icon('request_quote')} Phải thu ${esc(term.id)}</div><div class="v">${fmt.money(due)}</div>
          <div class="s">${bills.length} phiếu thu · hạn ${fmt.date(term.dueDate)}</div></div>
        <div class="card kpi"><div class="lb">${icon('payments')} Đã thu kỳ này</div><div class="v" style="color:var(--green)">${fmt.money(paid)}</div>
          <div class="bar"><i style="width:${pct}%"></i></div><div class="s">${pct}% · ${nPaid}/${bills.length} người đã đóng đủ</div></div>
        <div class="card kpi"><div class="lb">${icon('warning')} Tổng công nợ còn lại</div><div class="v" style="color:var(--red)">${fmt.money(totalDebt)}</div>
          <div class="s">${debtors.length} người còn nợ</div></div>
      </div>

      <div class="grid g21" style="margin-top:20px">
        <div class="card"><div class="hd"><h3>Tình hình thu theo khoa – ${esc(term.name)}</h3></div>
          <div class="bd" style="height:300px"><canvas id="cFac"></canvas></div></div>
        <div class="card"><div class="hd"><h3>Trạng thái thanh toán</h3></div>
          <div class="bd" style="height:300px"><canvas id="cSt"></canvas></div></div>
      </div>

      <div class="grid g2" style="margin-top:20px">
        <div class="card"><div class="hd"><h3>Giao dịch gần đây</h3><div class="sp"></div><a href="#/transactions" class="btn sm ghost">Xem tất cả</a></div>
          ${recentTx(8)}
        </div>
        <div class="card"><div class="hd"><h3>Công nợ cao nhất</h3><div class="sp"></div><a href="#/students" class="btn sm ghost">Danh sách</a></div>
          ${
            debtors.length
              ? `<table class="t"><tbody>${debtors
                  .slice(0, 8)
                  .map(
                    ({ s, d }) => `<tr class="click" data-go="#/student/${s.id}"><td><div class="name-cell">${avatar(s)}<div><b>${esc(s.name)}</b><div class="muted small">${s.id} · ${esc(s.faculty)}</div></div></div></td>
                    <td class="r" style="color:var(--red);font-weight:600">${fmt.money(d)}</td></tr>`
                  )
                  .join('')}</tbody></table>`
              : '<div class="empty">Không còn ai nợ học phí 🎉</div>'
          }
        </div>
      </div>`;

    // Biểu đồ
    if (window.Chart) {
      const facs = Store.FACULTIES;
      const byF = facs.map((f) => bills.filter((b) => studentById(b.studentId).faculty === f));
      charts.push(
        new Chart($('#cFac'), {
          type: 'bar',
          data: {
            labels: facs,
            datasets: [
              { label: 'Đã thu', data: byF.map((a) => a.reduce((s, b) => s + b.paid, 0)), backgroundColor: '#12805c', borderRadius: 4 },
              { label: 'Còn phải thu', data: byF.map((a) => a.reduce((s, b) => s + b.total - b.paid, 0)), backgroundColor: '#f4b4ae', borderRadius: 4 },
            ],
          },
          options: {
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${fmt.money(c.raw)}` } } },
            scales: { x: { stacked: true, grid: { display: false }, ticks: { font: { size: 11 } } }, y: { stacked: true, ticks: { callback: (v) => v / 1e6 + ' tr' } } },
          },
        })
      );
      const cnt = (st) => bills.filter((b) => b.status === st).length;
      charts.push(
        new Chart($('#cSt'), {
          type: 'doughnut',
          data: {
            labels: ['Đã thanh toán', 'Một phần', 'Chưa thanh toán'],
            datasets: [{ data: [cnt('paid'), cnt('partial'), cnt('unpaid')], backgroundColor: ['#12805c', '#e3a008', '#c0352b'], borderWidth: 0 }],
          },
          options: { maintainAspectRatio: false, cutout: '68%', plugins: { legend: { position: 'bottom' } } },
        })
      );
    }
    bindGo(v);
  }

  function recentTx(n, list) {
    const txs = (list || db.transactions.slice().sort((a, b) => new Date(b.time) - new Date(a.time))).slice(0, n);
    if (!txs.length) return '<div class="empty">Chưa có giao dịch</div>';
    return `<ul class="feed">${txs
      .map((t) => {
        const s = studentById(t.studentId);
        return `<li class="click" style="cursor:pointer" data-tx="${t.id}"><div class="dot pay">${icon(t.method === 'VietQR' ? 'qr_code_scanner' : 'payments')}</div>
          <div style="flex:1;min-width:0"><b>${esc(s.name)}</b> <span class="muted">· ${s.id}</span>
          <div class="muted small">${esc(t.method)} · ${fmt.dateTime(t.time)} · HĐ ${t.invoiceNo}</div></div>
          <div style="font-weight:600;color:var(--green)">+${fmt.money(t.amount)}</div></li>`;
      })
      .join('')}</ul>`;
  }

  function bindGo(root) {
    root.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('a,button,.qr-thumb')) return;
      location.hash = el.dataset.go;
    }));
    root.querySelectorAll('[data-tx]').forEach((el) => el.addEventListener('click', () => evidence(el.dataset.tx)));
    root.querySelectorAll('[data-qr]').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); showQr(el.dataset.qr); }));
  }

  // ---------- DANH SÁCH SV ----------
  function students(v) {
    setHeader('Sinh viên / Học viên');
    const term = Store.currentTerm(db);
    v.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <div class="search">${icon('search')}<input class="input" id="q" placeholder="Tìm theo tên, MSSV, email…" value="${esc(ui.q)}"></div>
          <select class="input" id="fType"><option value="">Tất cả loại</option><option value="DH">Sinh viên ĐH</option><option value="CH">Học viên CH</option></select>
          <select class="input" id="fFac"><option value="">Tất cả khoa</option>${Store.FACULTIES.map((f) => `<option>${esc(f)}</option>`).join('')}</select>
          <select class="input" id="fSt"><option value="">Mọi trạng thái (${esc(term.id)})</option><option value="paid">Đã thanh toán</option><option value="partial">Thanh toán một phần</option><option value="unpaid">Chưa thanh toán</option><option value="debt">Còn công nợ</option></select>
          <button class="btn" id="exportCsv">${icon('download')} Xuất CSV</button>
        </div>
        <div style="overflow:auto"><table class="t"><thead><tr>
          <th>Sinh viên / Học viên</th><th>Loại</th><th>Khoa · Ngành</th><th>Lớp</th><th class="r">Học phí ${esc(term.id)}</th><th class="r">Đã đóng</th><th class="r">Công nợ</th><th>Trạng thái</th><th>QR</th>
        </tr></thead><tbody id="rows"></tbody></table></div>
        <div class="toolbar" style="border-top:1px solid var(--line);border-bottom:0" id="sum"></div>
      </div>`;
    $('#fType').value = ui.type;
    $('#fFac').value = ui.faculty;
    $('#fSt').value = ui.status;
    const draw = () => {
      const q = ui.q.trim().toLowerCase();
      const list = db.students.filter((s) => {
        const b = billOf(s.id, term.id);
        if (q && !`${s.name} ${s.id} ${s.email}`.toLowerCase().includes(q) && !VietQR.sanitize(s.name).toLowerCase().includes(q)) return false;
        if (ui.type && s.type !== ui.type) return false;
        if (ui.faculty && s.faculty !== ui.faculty) return false;
        if (ui.status === 'debt') return debtOf(s.id) > 0;
        if (ui.status && (!b || b.status !== ui.status)) return false;
        return true;
      });
      $('#rows').innerHTML = list.length
        ? list
            .map((s) => {
              const b = billOf(s.id, term.id);
              const d = debtOf(s.id);
              return `<tr class="click" data-go="#/student/${s.id}">
            <td><div class="name-cell">${avatar(s)}<div><b>${esc(s.name)}</b><div class="muted small"><span class="mono">${s.id}</span> · ${esc(s.email)}</div></div></div></td>
            <td>${typeBadge(s.type)}</td>
            <td>${esc(s.faculty)}<div class="muted small">${esc(s.major)}</div></td>
            <td class="small">${esc(s.className)}</td>
            <td class="r">${b ? fmt.money(b.total) : '—'}</td>
            <td class="r">${b ? fmt.money(b.paid) : '—'}</td>
            <td class="r" style="font-weight:600;color:${d > 0 ? 'var(--red)' : 'var(--green)'}">${fmt.money(d)}</td>
            <td>${b ? badge(b.status) : badge('none')}</td>
            <td>${b ? `<div class="qr-thumb" data-qr="${b.id}" title="Xem QR">${VietQR.toSvg(b.qr, 1)}</div>` : ''}</td></tr>`;
            })
            .join('')
        : '<tr><td colspan="9" class="empty">Không có kết quả phù hợp</td></tr>';
      const tot = list.reduce((a, s) => a + debtOf(s.id), 0);
      $('#sum').innerHTML = `<span class="muted">Hiển thị <b>${list.length}</b> / ${db.students.length} người</span><span class="sp" style="flex:1"></span><span>Tổng công nợ: <b style="color:var(--red)">${fmt.money(tot)}</b></span>`;
      bindGo($('#rows'));
      return list;
    };
    let current = draw();
    $('#q').addEventListener('input', (e) => { ui.q = e.target.value; current = draw(); });
    $('#fType').addEventListener('change', (e) => { ui.type = e.target.value; current = draw(); });
    $('#fFac').addEventListener('change', (e) => { ui.faculty = e.target.value; current = draw(); });
    $('#fSt').addEventListener('change', (e) => { ui.status = e.target.value; current = draw(); });
    $('#exportCsv').addEventListener('click', () => {
      const head = ['MSSV', 'Ho ten', 'Email', 'Loai', 'Khoa', 'Nganh', 'Hoc phi ky', 'Da dong', 'Cong no', 'Trang thai'];
      const rows = current.map((s) => {
        const b = billOf(s.id, term.id);
        return [s.id, s.name, s.email, s.type, s.faculty, s.major, b ? b.total : '', b ? b.paid : '', debtOf(s.id), b ? STATUS[b.status] : ''];
      });
      const csv = '\ufeff' + [head, ...rows].map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = `cong-no-${term.id}.csv`;
      a.click();
    });
  }

  // ---------- HỒ SƠ 1 SV ----------
  function student(v, id) {
    const s = studentById(id);
    if (!s) { v.innerHTML = '<div class="empty">Không tìm thấy sinh viên</div>'; return; }
    setHeader(s.name, `<a href="#/students">Sinh viên / Học viên</a> › ${s.id}`);
    const bills = db.bills.filter((b) => b.studentId === s.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const txs = db.transactions.filter((t) => t.studentId === s.id).sort((a, b) => new Date(b.time) - new Date(a.time));
    const invs = db.invoices.filter((i) => i.studentId === s.id).sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));
    const cur = bills[0];
    const d = debtOf(s.id);
    const totalPaid = txs.reduce((a, t) => a + t.amount, 0);

    v.innerHTML = `
      <div class="grid g12">
        <div>
          <div class="card">
            <div class="profile">${avatar(s, 'big')}<h2>${esc(s.name)}</h2>
              <div class="muted" style="margin:4px 0 10px">${s.id}</div>${typeBadge(s.type)}</div>
            <dl class="kv">
              <dt>Email</dt><dd>${esc(s.email)}</dd>
              <dt>Khoa</dt><dd>${esc(s.faculty)}</dd>
              <dt>Ngành</dt><dd>${esc(s.major)}</dd>
              <dt>Lớp</dt><dd>${esc(s.className)}</dd>
              <dt>Khoá</dt><dd>${s.cohort}</dd>
              <dt>Giới tính</dt><dd>${s.gender}</dd>
              <dt>Ngày sinh</dt><dd>${s.dob}</dd>
              <dt>Quê quán</dt><dd>${esc(s.hometown)}</dd>
              <dt>Điện thoại</dt><dd>${s.phone}</dd>
              <dt>Miễn giảm</dt><dd>${s.discountRate ? `${s.discountRate * 100}% học phí` : 'Không'}</dd>
              <dt>Tình trạng</dt><dd>${s.status}</dd>
            </dl>
          </div>
          <div class="grid" style="grid-template-columns:1fr 1fr;margin-top:20px;gap:12px">
            <div class="card kpi"><div class="lb">Công nợ</div><div class="v" style="font-size:18px;color:${d > 0 ? 'var(--red)' : 'var(--green)'}">${fmt.money(d)}</div></div>
            <div class="card kpi"><div class="lb">Đã nộp (tích luỹ)</div><div class="v" style="font-size:18px">${fmt.money(totalPaid)}</div></div>
          </div>
        </div>

        <div style="min-width:0">
          ${cur ? currentBillCard(cur, s) : '<div class="card empty">Chưa phát sinh học phí</div>'}

          <div class="card" style="margin-top:20px">
            <div class="hd"><h3>Học phí qua các kỳ</h3></div>
            <table class="t"><thead><tr><th>Học kỳ</th><th class="r">Tín chỉ</th><th class="r">Phải nộp</th><th class="r">Đã nộp</th><th>Trạng thái</th><th>QR</th></tr></thead><tbody>
            ${bills
              .map(
                (b) => `<tr><td><b>${esc(b.termName)}</b><div class="muted small mono">${b.ref}</div></td><td class="r">${b.credits}</td>
                <td class="r">${fmt.money(b.total)}</td><td class="r">${fmt.money(b.paid)}</td>
                <td>${badge(b.status)}${b.carriedTo ? `<div class="muted small">→ ${b.carriedTo.split('-').slice(0, 3).join('-')}</div>` : ''}</td>
                <td><div class="qr-thumb" data-qr="${b.id}">${VietQR.toSvg(b.qr, 1)}</div></td></tr>`
              )
              .join('')}
            </tbody></table>
          </div>

          <div class="card" style="margin-top:20px">
            <div class="hd"><h3>Lịch sử giao dịch (chứng từ)</h3><div class="sp"></div><span class="muted small">${txs.length} giao dịch</span></div>
            ${
              txs.length
                ? `<table class="t"><thead><tr><th>Mã GD</th><th>Thời gian</th><th>Học kỳ</th><th>Hình thức</th><th class="r">Số tiền</th><th>Hoá đơn</th><th></th></tr></thead><tbody>
              ${txs
                .map(
                  (t) => `<tr><td class="mono">${t.id}</td><td>${fmt.dateTime(t.time)}</td><td>${t.termId}</td><td>${esc(t.method)}</td>
                  <td class="r" style="font-weight:600;color:var(--green)">${fmt.money(t.amount)}</td>
                  <td><a href="invoice.html?no=${t.invoiceNo}" target="_blank" class="mono">${t.invoiceNo}</a></td>
                  <td><button class="btn sm" data-tx="${t.id}">${icon('fact_check')} Chứng từ</button></td></tr>`
                )
                .join('')}</tbody></table>`
                : '<div class="empty">Chưa có giao dịch</div>'
            }
          </div>

          <div class="card" style="margin-top:20px">
            <div class="hd"><h3>Hoá đơn điện tử</h3></div>
            ${
              invs.length
                ? `<table class="t"><thead><tr><th>Ký hiệu · Số</th><th>Ngày lập</th><th class="r">Số tiền</th><th></th></tr></thead><tbody>
              ${invs
                .map(
                  (i) => `<tr><td class="mono">${i.series} · ${i.no}</td><td>${fmt.dateTime(i.issuedAt)}</td><td class="r">${fmt.money(i.amount)}</td>
                  <td class="r"><a class="btn sm" href="invoice.html?no=${i.no}" target="_blank">${icon('print')} Xem / In</a></td></tr>`
                )
                .join('')}</tbody></table>`
                : '<div class="empty">Chưa có hoá đơn</div>'
            }
          </div>
        </div>
      </div>`;
    bindGo(v);
    const r = $('#resend');
    if (r) r.addEventListener('click', () => {
      Store.resendEmail(cur.id);
      db = Store.load();
      toast(`Đã gửi lại email học phí tới <b>${esc(s.email)}</b>`);
    });
    const m = $('#manual');
    if (m) m.addEventListener('click', () => manualPay(cur, s));
  }

  function currentBillCard(b, s) {
    const remain = b.total - b.paid;
    return `<div class="card">
      <div class="hd"><h3>Phiếu thu ${esc(b.termName)}</h3>${badge(b.status)}<div class="sp"></div>
        ${remain > 0 && b.status !== 'carried' ? `<button class="btn sm" id="resend">${icon('forward_to_inbox')} Gửi lại email</button><button class="btn sm primary" id="manual">${icon('point_of_sale')} Ghi nhận thu</button>` : ''}
      </div>
      <div class="bd"><div class="qrbox">
        <div style="text-align:center"><div class="qrimg" data-qr="${b.id}" style="cursor:zoom-in">${VietQR.toSvg(b.qr, 4)}</div>
          <div class="small muted" style="margin-top:6px">VietQR · ${esc(db.school.bank.name)}</div></div>
        <div style="flex:1;min-width:0">
          <table class="lines">
            <tr><td>Học phí (${b.credits} TC × ${fmt.num(b.unitPrice)})</td><td>${fmt.money(b.tuition)}</td></tr>
            ${b.discount ? `<tr><td>Miễn giảm ${b.discountRate * 100}%</td><td style="color:var(--green)">−${fmt.money(b.discount)}</td></tr>` : ''}
            ${b.insurance ? `<tr><td>Bảo hiểm y tế</td><td>${fmt.money(b.insurance)}</td></tr>` : ''}
            ${b.prevDebt ? `<tr><td>Nợ kỳ trước chuyển sang</td><td style="color:var(--red)">${fmt.money(b.prevDebt)}</td></tr>` : ''}
            <tr class="total"><td>Tổng phải nộp</td><td>${fmt.money(b.total)}</td></tr>
            <tr><td>Đã nộp</td><td style="color:var(--green)">${fmt.money(b.paid)}</td></tr>
            <tr><td><b>Còn lại</b></td><td style="color:${remain > 0 ? 'var(--red)' : 'var(--green)'}"><b>${fmt.money(remain)}</b></td></tr>
          </table>
          <div class="muted small" style="margin-top:12px;line-height:1.7">
            Hạn nộp: <b>${fmt.date(b.dueDate)}</b> · Nội dung CK: <span class="mono">${esc(b.qrInfo)}</span><br>
            Mã QR gắn với: <b>${esc(s.email)}</b> · ${b.termId} · ${fmt.money(b.total)}
          </div>
        </div>
      </div></div></div>`;
  }

  function showQr(billId) {
    const b = db.bills.find((x) => x.id === billId);
    const s = studentById(b.studentId);
    const p = VietQR.parse(b.qr);
    modal(`<div class="hd"><h3>Mã QR – ${esc(s.name)} · ${b.termId}</h3><button class="btn ghost" data-close>${icon('close')}</button></div>
      <div class="bd"><div class="qrbox"><div class="qrimg" style="width:220px">${VietQR.toSvg(b.qr, 5)}</div>
      <div style="flex:1;min-width:0"><dl class="kv" style="border:0;padding:0;grid-template-columns:110px 1fr">
        <dt>Sinh viên</dt><dd>${esc(s.name)} (${s.id})</dd><dt>Email</dt><dd>${esc(s.email)}</dd>
        <dt>Học kỳ</dt><dd>${esc(b.termName)}</dd><dt>Số tiền</dt><dd>${fmt.money(p.amount)}</dd>
        <dt>Ngân hàng</dt><dd>${esc(db.school.bank.name)} (BIN ${p.bin})</dd><dt>Số TK</dt><dd class="mono">${p.account}</dd>
        <dt>Nội dung</dt><dd class="mono">${esc(p.info)}</dd><dt>CRC</dt><dd>${p.crc} ${p.valid ? '✅ hợp lệ' : '❌'}</dd>
      </dl></div></div>
      <div class="small muted" style="margin-top:14px">Payload EMVCo:</div><div class="mono small" style="word-break:break-all;background:#f6f8fc;padding:10px;border-radius:8px;margin-top:4px">${esc(b.qr)}</div></div>`);
  }

  function manualPay(b, s) {
    const remain = b.total - b.paid;
    const m = modal(`<div class="hd"><h3>Ghi nhận thu tiền – ${esc(s.name)}</h3><button class="btn ghost" data-close>${icon('close')}</button></div>
      <div class="bd">
        <div class="field"><label>Số tiền (còn lại ${fmt.money(remain)})</label><input class="input" id="mAmt" type="number" min="1000" step="1000" max="${remain}" value="${remain}"></div>
        <div class="field"><label>Hình thức</label><select class="input" id="mMet"><option>Tiền mặt tại quầy</option><option>Chuyển khoản (không qua QR)</option><option>Quẹt thẻ POS</option></select></div>
        <div class="field"><label>Ghi chú</label><input class="input" id="mNote" placeholder="VD: Biên lai giấy số …"></div>
      </div>
      <div class="ft"><button class="btn" data-close>Huỷ</button><button class="btn primary" id="mOk">${icon('check')} Xác nhận &amp; xuất hoá đơn</button></div>`);
    $('#mOk', m).addEventListener('click', () => {
      const amt = Math.min(Number($('#mAmt', m).value) || 0, remain);
      if (amt <= 0) return;
      const r = Store.pay(b.id, { amount: amt, method: $('#mMet', m).value, note: $('#mNote', m).value });
      m.remove();
      db = Store.load();
      lastTxCount = db.transactions.length;
      route();
      toast(`Đã ghi nhận ${fmt.money(amt)} và xuất hoá đơn số <b>${r.inv.no}</b>`);
    });
  }

  function evidence(txId) {
    const t = db.transactions.find((x) => x.id === txId);
    const s = studentById(t.studentId);
    const b = db.bills.find((x) => x.id === t.billId);
    const p = VietQR.parse(t.qr);
    modal(`<div class="hd"><h3>Chứng từ giao dịch ${t.id}</h3><button class="btn ghost" data-close>${icon('close')}</button></div>
      <div class="bd">
        <div style="display:flex;gap:16px;align-items:center;background:var(--green-soft);border-radius:10px;padding:14px 16px;margin-bottom:16px">
          <span class="material-symbols-outlined" style="font-size:36px;color:var(--green)">verified</span>
          <div><b style="font-size:20px;color:var(--green)">+${fmt.money(t.amount)}</b><div class="small">${esc(t.method)} · ${fmt.dateTime(t.time)}</div></div>
        </div>
        <dl class="kv" style="border:0;padding:0;grid-template-columns:150px 1fr">
          <dt>Người nộp</dt><dd>${esc(s.name)} · ${s.id}</dd>
          <dt>Email</dt><dd>${esc(s.email)}</dd>
          <dt>Học kỳ</dt><dd>${esc(b.termName)}</dd>
          <dt>Mã tham chiếu NH</dt><dd class="mono">${t.method === 'VietQR' ? t.bankRef : '—'}</dd>
          <dt>NH chuyển</dt><dd>${t.method === 'VietQR' ? `${esc(t.payerBank)} · ${esc(t.payerName)}` : '—'}</dd>
          <dt>TK nhận</dt><dd>${esc(db.school.bank.name)} · <span class="mono">${db.school.bank.account}</span></dd>
          <dt>Nội dung CK</dt><dd class="mono">${esc(t.content)}</dd>
          <dt>Đối soát QR</dt><dd>${p.amount === b.total && p.info === b.qrInfo ? '✅ Khớp mã QR đã phát hành' : '⚠️ Không khớp'} · CRC ${p.crc}</dd>
          ${t.note ? `<dt>Ghi chú</dt><dd>${esc(t.note)}</dd>` : ''}
          <dt>Hoá đơn</dt><dd><a href="invoice.html?no=${t.invoiceNo}" target="_blank">${t.invoiceNo} ↗</a></dd>
        </dl>
      </div>
      <div class="ft"><a class="btn" href="#/student/${s.id}" data-close>Hồ sơ sinh viên</a><a class="btn primary" href="invoice.html?no=${t.invoiceNo}" target="_blank">${icon('print')} In hoá đơn</a></div>`);
  }

  // ---------- HỌC KỲ & QR ----------
  function terms(v) {
    setHeader('Học kỳ & mã QR');
    const rows = db.terms
      .slice()
      .reverse()
      .map((t) => {
        const bills = db.bills.filter((b) => b.termId === t.id);
        const due = bills.reduce((s, b) => s + b.total, 0);
        const paid = bills.reduce((s, b) => s + b.paid, 0);
        const pct = due ? Math.round((paid / due) * 100) : 0;
        return `<tr><td><b>${esc(t.name)}</b><div class="muted small mono">${t.id}</div></td>
          <td>${fmt.date(t.openedAt)}</td><td>${fmt.date(t.dueDate)}</td><td class="r">${bills.length}</td>
          <td class="r">${fmt.money(due)}</td><td style="width:180px"><div class="bar" style="margin:0"><i style="width:${pct}%"></i></div><div class="small muted">${pct}% · ${fmt.money(paid)}</div></td>
          <td>${t.status === 'open' ? '<span class="badge paid">Đang thu</span>' : '<span class="badge none">Đã khoá sổ</span>'}</td></tr>`;
      })
      .join('');
    v.innerHTML = `
      <div class="card">
        <div class="hd"><h3>Mở đợt thu học phí mới</h3></div>
        <div class="bd">
          <p class="muted" style="margin-top:0">Khi mở học kỳ, hệ thống tự tính học phí cho từng người (tín chỉ × đơn giá, miễn giảm, BHYT, cộng dồn nợ kỳ trước), sinh <b>một mã VietQR riêng</b> chứa số tiền và nội dung chuyển khoản, rồi gửi email thông báo tới hộp thư sinh viên.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
            ${
              db.upcoming.length
                ? db.upcoming.map((u) => `<button class="btn primary" data-open="${u.id}">${icon('qr_code_2')} Mở ${esc(u.name)}</button>`).join('')
                : '<span class="muted">Không còn học kỳ nào để mở trong dữ liệu demo. Dùng “Đặt lại dữ liệu demo” để chạy lại.</span>'
            }
          </div>
          <div class="small muted" style="margin-top:12px">Đơn giá demo: ĐH ${fmt.money(Store.PRICE.DH)}/TC · Cao học ${fmt.money(Store.PRICE.CH)}/TC</div>
        </div>
      </div>
      <div class="card" style="margin-top:20px">
        <div class="hd"><h3>Các đợt thu</h3></div>
        <table class="t"><thead><tr><th>Học kỳ</th><th>Ngày mở</th><th>Hạn nộp</th><th class="r">Số phiếu</th><th class="r">Phải thu</th><th>Đã thu</th><th>Trạng thái</th></tr></thead><tbody>${rows}</tbody></table>
      </div>
      <div class="card" style="margin-top:20px">
        <div class="hd"><h3>Nhật ký hệ thống</h3></div>
        ${db.log.length ? `<ul class="feed">${db.log.slice(0, 15).map((l) => `<li><div class="dot ${l.type}">${icon(l.type === 'pay' ? 'payments' : l.type === 'term' ? 'qr_code_2' : 'mail')}</div><div><div>${esc(l.text)}</div><div class="muted small">${fmt.dateTime(l.time)}</div></div></li>`).join('')}</ul>` : '<div class="empty">Chưa có hoạt động mới trong phiên demo</div>'}
      </div>`;
    v.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => openTermFlow(b.dataset.open)));
  }

  function openTermFlow(termId) {
    const u = db.upcoming.find((x) => x.id === termId);
    const m = modal(`<div class="hd"><h3>Mở ${esc(u.name)}</h3><button class="btn ghost" data-close>${icon('close')}</button></div>
      <div class="bd" id="ob">
        <div class="field"><label>Hạn nộp học phí</label><input class="input" type="date" id="due" value="${u.dueDate}"></div>
        <div class="field"><label>Áp dụng cho</label><div>${db.students.length} sinh viên / học viên đang học</div></div>
        <div class="muted small">Sau khi xác nhận: sinh ${db.students.length} mã VietQR và gửi ${db.students.length} email thông báo.</div>
      </div>
      <div class="ft" id="of"><button class="btn" data-close>Huỷ</button><button class="btn primary" id="go">${icon('bolt')} Sinh QR &amp; gửi email</button></div>`, true);
    $('#go', m).addEventListener('click', () => {
      const res = Store.openTerm(termId, $('#due', m).value);
      db = Store.load();
      lastTxCount = db.transactions.length;
      $('#of', m).innerHTML = '';
      $('#ob', m).innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:8px"><b id="pl">Đang sinh mã QR…</b><span id="pc" class="muted">0/${res.bills.length}</span></div>
        <div class="progress"><i id="pb"></i></div><div class="qr-grid" id="qg" style="margin-top:16px;max-height:52vh;overflow:auto"></div>`;
      let i = 0;
      const tick = () => {
        if (i >= res.bills.length) {
          $('#pl', m).textContent = `Hoàn tất: ${res.bills.length} mã QR đã sinh và ${res.bills.length} email đã gửi`;
          $('#of', m).innerHTML = `<a class="btn" href="../gmail/index.html" target="_blank">${icon('mail')} Mở hộp thư SV</a><button class="btn primary" data-close>Xong</button>`;
          $('#of', m).querySelector('[data-close]').addEventListener('click', () => route());
          toast(`Đã mở <b>${esc(res.term.name)}</b> và gửi ${res.bills.length} email`);
          return;
        }
        const b = res.bills[i++];
        const s = studentById(b.studentId);
        $('#qg', m).insertAdjacentHTML('afterbegin', `<div class="qr-card">${VietQR.toSvg(b.qr, 2)}<b>${esc(s.name)}</b><span>${s.id} · ${fmt.money(b.total)}</span></div>`);
        $('#pb', m).style.width = (i / res.bills.length) * 100 + '%';
        $('#pc', m).textContent = `${i}/${res.bills.length}`;
        setTimeout(tick, 70);
      };
      tick();
    });
    m.addEventListener('click', (e) => { if (e.target === m) route(); });
  }

  // ---------- GIAO DỊCH ----------
  function transactions(v) {
    setHeader('Giao dịch');
    v.innerHTML = `<div class="card">
      <div class="toolbar">
        <div class="search">${icon('search')}<input class="input" id="tq" placeholder="Tìm mã GD, MSSV, tên, mã tham chiếu…" value="${esc(ui.txq)}"></div>
        <select class="input" id="tm"><option value="">Mọi hình thức</option><option>VietQR</option><option>Tiền mặt tại quầy</option><option>Chuyển khoản (không qua QR)</option><option>Quẹt thẻ POS</option></select>
      </div>
      <div style="overflow:auto"><table class="t"><thead><tr><th>Mã GD</th><th>Thời gian</th><th>Sinh viên</th><th>Học kỳ</th><th>Hình thức</th><th>Mã tham chiếu NH</th><th class="r">Số tiền</th><th>Hoá đơn</th></tr></thead><tbody id="trows"></tbody></table></div>
      <div class="toolbar" style="border-top:1px solid var(--line);border-bottom:0" id="tsum"></div></div>`;
    $('#tm').value = ui.txm;
    const draw = () => {
      const q = ui.txq.trim().toLowerCase();
      const list = db.transactions
        .filter((t) => {
          const s = studentById(t.studentId);
          if (ui.txm && t.method !== ui.txm) return false;
          return !q || `${t.id} ${t.studentId} ${s.name} ${t.bankRef} ${t.invoiceNo}`.toLowerCase().includes(q);
        })
        .sort((a, b) => new Date(b.time) - new Date(a.time));
      $('#trows').innerHTML = list.length
        ? list
            .map((t) => {
              const s = studentById(t.studentId);
              return `<tr class="click" data-tx="${t.id}"><td class="mono">${t.id}</td><td>${fmt.dateTime(t.time)}</td>
              <td><div class="name-cell">${avatar(s)}<div><b>${esc(s.name)}</b><div class="muted small">${s.id}</div></div></div></td>
              <td>${t.termId}</td><td>${esc(t.method)}</td><td class="mono">${t.method === 'VietQR' ? t.bankRef : '—'}</td>
              <td class="r" style="font-weight:600;color:var(--green)">${fmt.money(t.amount)}</td><td class="mono">${t.invoiceNo}</td></tr>`;
            })
            .join('')
        : '<tr><td colspan="8" class="empty">Không có giao dịch</td></tr>';
      $('#tsum').innerHTML = `<span class="muted">${list.length} giao dịch</span><span style="flex:1"></span><span>Tổng: <b style="color:var(--green)">${fmt.money(list.reduce((a, t) => a + t.amount, 0))}</b></span>`;
      bindGo($('#trows'));
    };
    draw();
    $('#tq').addEventListener('input', (e) => { ui.txq = e.target.value; draw(); });
    $('#tm').addEventListener('change', (e) => { ui.txm = e.target.value; draw(); });
  }

  // ---------- HOÁ ĐƠN ----------
  function invoices(v) {
    setHeader('Hoá đơn');
    const list = db.invoices.slice().sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));
    v.innerHTML = `<div class="card"><div class="hd"><h3>Hoá đơn điện tử đã xuất</h3><div class="sp"></div><span class="muted small">Hoá đơn tự sinh ngay khi giao dịch được ghi nhận</span></div>
      <div style="overflow:auto"><table class="t"><thead><tr><th>Ký hiệu · Số</th><th>Ngày lập</th><th>Người mua</th><th>Học kỳ</th><th class="r">Số tiền</th><th></th></tr></thead><tbody>
      ${list
        .map((i) => {
          const s = studentById(i.studentId);
          const b = db.bills.find((x) => x.id === i.billId);
          return `<tr><td class="mono">${i.series} · ${i.no}</td><td>${fmt.dateTime(i.issuedAt)}</td>
            <td><div class="name-cell">${avatar(s)}<div><a href="#/student/${s.id}"><b>${esc(s.name)}</b></a><div class="muted small">${s.id}</div></div></div></td>
            <td>${b.termId}</td><td class="r">${fmt.money(i.amount)}</td>
            <td class="r"><a class="btn sm" href="invoice.html?no=${i.no}" target="_blank">${icon('print')} Xem / In</a></td></tr>`;
        })
        .join('')}</tbody></table></div></div>`;
  }

  // ---------- đồng bộ giữa các tab ----------
  let lastTxCount = db.transactions.length;
  Store.onChange((fresh) => {
    db = fresh;
    const newTx = db.transactions.slice(lastTxCount);
    lastTxCount = db.transactions.length;
    if (document.querySelector('.modal-bg')) {
      setHeader($('#title').textContent, $('#crumb').innerHTML);
    } else {
      route();
    }
    newTx.forEach((t) => {
      const s = studentById(t.studentId);
      toast(`Nhận <b>${fmt.money(t.amount)}</b> từ ${esc(s.name)} qua ${esc(t.method)}. Đã xuất hoá đơn <b>${t.invoiceNo}</b>. <a href="#/student/${s.id}" style="color:#9ec5ff">Xem</a>`);
    });
  });

  $('#resetBtn').addEventListener('click', (e) => {
    e.preventDefault();
    if (!confirm('Đặt lại toàn bộ dữ liệu demo?')) return;
    db = Store.reset();
    lastTxCount = db.transactions.length;
    location.hash = '#/';
    route();
    toast('Đã đặt lại dữ liệu demo');
  });

  window.addEventListener('hashchange', route);
  route();
})();
