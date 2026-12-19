/* Module Sinh viên / Học viên – giao diện hộp thư kiểu Gmail */
(function () {
  const { fmt } = Store;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, cls = '') => `<span class="material-symbols-outlined ${cls}">${n}</span>`;
  const COLORS = ['#1a73e8', '#d93025', '#188038', '#e37400', '#9334e6', '#007b83', '#c5221f', '#3f51b5', '#5f6368', '#b31412'];
  const colorOf = (id) => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  const USER_KEY = 'ctu_gmail_user';
  const FILLER_KEY = 'ctu_gmail_filler';

  let db = Store.load();
  let me = db.students.find((s) => s.id === localStorage.getItem(USER_KEY)) || db.students[0];
  let state = { tab: 'primary', q: '' };
  let fillerState = JSON.parse(localStorage.getItem(FILLER_KEY) || '{}');

  // ---------- định dạng ngày kiểu Gmail ----------
  function listDate(iso) {
    const d = new Date(iso), n = new Date();
    if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    if (d.getFullYear() === n.getFullYear()) return `${d.getDate()} thg ${d.getMonth() + 1}`;
    return d.toLocaleDateString('vi-VN');
  }
  function fullDate(iso) {
    const d = new Date(iso);
    const diff = (Date.now() - d) / 1000;
    let ago = '';
    if (diff < 60) ago = 'vài giây trước';
    else if (diff < 3600) ago = `${Math.floor(diff / 60)} phút trước`;
    else if (diff < 86400) ago = `${Math.floor(diff / 3600)} giờ trước`;
    else if (diff < 86400 * 30) ago = `${Math.floor(diff / 86400)} ngày trước`;
    const wd = ['CN', 'Th 2', 'Th 3', 'Th 4', 'Th 5', 'Th 6', 'Th 7'][d.getDay()];
    return `${wd}, ${d.getDate()} thg ${d.getMonth() + 1}, ${d.getFullYear()}, ${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}${ago ? ` (${ago})` : ''}`;
  }

  // ---------- thư "cho có" để hộp thư trông thật ----------
  function fillers() {
    const now = Date.now();
    const day = 864e5;
    const list = [
      { id: 'F1', cat: 'primary', from: { name: 'Phòng Đào tạo', email: 'daotao@ctu.edu.vn' }, subject: 'Lịch thi cuối kỳ và hướng dẫn xem phòng thi', snippet: 'Các bạn sinh viên xem lịch thi chính thức trên hệ thống quản lý đào tạo trước ngày thi ít nhất 3 ngày…', ago: 1.3 * day,
        body: '<p>Chào các bạn,</p><p>Phòng Đào tạo thông báo lịch thi kết thúc học phần đã được cập nhật. Sinh viên đăng nhập hệ thống quản lý đào tạo để xem phòng thi, số báo danh và mang theo thẻ sinh viên khi dự thi.</p><p>Trân trọng,<br>Phòng Đào tạo – ĐHCT</p>' },
      { id: 'F2', cat: 'primary', from: { name: 'Trung tâm Học liệu', email: 'lrc@ctu.edu.vn' }, subject: 'Nhắc trả sách: "Cấu trúc dữ liệu và giải thuật"', snippet: 'Tài liệu bạn mượn sẽ đến hạn trả sau 3 ngày. Bạn có thể gia hạn trực tuyến…', ago: 2.6 * day,
        body: '<p>Bạn đang mượn 01 tài liệu sắp đến hạn trả. Vui lòng gia hạn trực tuyến hoặc trả tại quầy lưu hành tầng trệt.</p>' },
      { id: 'F3', cat: 'social', from: { name: 'Đoàn Thanh niên ĐHCT', email: 'doanthanhnien@ctu.edu.vn' }, subject: 'Đăng ký tình nguyện Xuân yêu thương 2027', snippet: 'Chiến dịch Xuân tình nguyện đã mở đăng ký, hạn chót ngày 25/12…', ago: 3.2 * day,
        body: '<p>Chiến dịch <b>Xuân yêu thương 2027</b> đã mở đăng ký. Các bạn đăng ký theo chi đoàn trước ngày 25/12.</p>' },
      { id: 'F4', cat: 'promo', from: { name: 'Hội Sinh viên', email: 'hoisinhvien@ctu.edu.vn' }, subject: 'Ưu đãi thẻ sinh viên tại nhà sách và quán cà phê quanh trường', snippet: 'Giảm 10–20% khi xuất trình thẻ sinh viên tại các đối tác của Hội…', ago: 4.5 * day,
        body: '<p>Xuất trình thẻ sinh viên để nhận ưu đãi 10–20% tại các đối tác của Hội Sinh viên.</p>' },
      { id: 'F5', cat: 'primary', from: { name: 'Cố vấn học tập', email: 'covan@ctu.edu.vn' }, subject: 'Họp lớp đầu học kỳ', snippet: 'Lớp mình họp vào 7g30 thứ Hai tuần sau tại phòng 101/C1, các em sắp xếp tham dự đầy đủ…', ago: 6 * day,
        body: '<p>Lớp mình họp vào 7g30 thứ Hai tuần sau tại phòng 101/C1. Nội dung: đăng ký học phần, học phí và hoạt động ngoại khoá.</p>' },
    ];
    return list.map((f) => ({
      ...f,
      filler: true,
      to: me.email,
      time: new Date(now - f.ago).toISOString(),
      read: (fillerState[me.id + f.id] ?? (f.id !== 'F1')),
      starred: !!fillerState[me.id + f.id + 's'],
      important: f.cat === 'primary' && f.id === 'F1',
    }));
  }

  function mails() {
    const real = db.emails.filter((m) => m.to === me.email).map((m) => ({ ...m, cat: 'primary' }));
    return real.concat(fillers()).sort((a, b) => new Date(b.time) - new Date(a.time));
  }

  function snippetOf(m) {
    if (m.filler) return m.snippet;
    const b = db.bills.find((x) => x.id === m.billId);
    if (m.kind === 'bill') return `Kính gửi ${me.name}, Phòng Tài chính thông báo học phí ${b.termName}: ${fmt.money(b.total)}. Hạn nộp ${fmt.date(b.dueDate)}. Quét mã QR đính kèm để thanh toán…`;
    const t = db.transactions.find((x) => x.id === m.txId);
    return `Hệ thống đã nhận ${fmt.money(t.amount)} lúc ${fmt.dateTime(t.time)}. Hoá đơn điện tử số ${m.invoiceNo} đã được xuất…`;
  }

  function setMail(m, patch) {
    if (m.filler) {
      if ('read' in patch) fillerState[me.id + m.id] = patch.read;
      if ('starred' in patch) fillerState[me.id + m.id + 's'] = patch.starred;
      localStorage.setItem(FILLER_KEY, JSON.stringify(fillerState));
    } else {
      Store.markEmail(m.id, patch);
      db = Store.load();
    }
  }

  // ---------- header / nav ----------
  function renderAccountBtn() {
    $('#accBtn').innerHTML = `<div class="avatar" style="background:${colorOf(me.id)}">${fmt.initials(me.name)}</div>`;
  }

  function renderNav() {
    const all = mails();
    const unread = all.filter((m) => !m.read && m.cat === 'primary').length;
    const starred = all.filter((m) => m.starred).length;
    const hp = all.filter((m) => !m.filler).length;
    const view = (location.hash.slice(1) || 'inbox').split('/')[0];
    const a = (id, ic, label, n) => `<a href="#${id}" class="${view === id ? 'active' : ''}">${icon(ic, view === id ? 'fill' : '')}${label}${n ? `<span class="n">${n}</span>` : ''}</a>`;
    $('#nav').innerHTML = `
      <button class="compose">${icon('edit')} Soạn thư</button>
      ${a('inbox', 'inbox', 'Hộp thư đến', unread || '')}
      ${a('starred', 'star', 'Có gắn dấu sao', '')}
      ${a('snoozed', 'schedule', 'Đã tạm ẩn', '')}
      ${a('important', 'label_important', 'Quan trọng', '')}
      ${a('sent', 'send', 'Đã gửi', '')}
      ${a('drafts', 'draft', 'Thư nháp', '')}
      ${a('more', 'expand_more', 'Thêm', '')}
      <h4>Nhãn <span class="material-symbols-outlined">add</span></h4>
      <a href="#hp" class="${view === 'hp' ? 'active' : ''}"><span class="lbl" style="background:#f4a261"></span>Học phí<span class="n">${hp || ''}</span></a>
      <a href="#inbox"><span class="lbl" style="background:#4285f4"></span>Đào tạo</a>
      <a href="#inbox"><span class="lbl" style="background:#34a853"></span>Hoạt động</a>`;
    document.title = `Hộp thư đến${unread ? ` (${unread})` : ''} - ${me.email} - Gmail`;
    void starred;
  }

  // ---------- danh sách ----------
  function renderList(view) {
    let list = mails();
    if (view === 'inbox') list = list.filter((m) => m.cat === state.tab);
    if (view === 'starred') list = list.filter((m) => m.starred);
    if (view === 'important') list = list.filter((m) => m.important);
    if (view === 'hp') list = list.filter((m) => !m.filler);
    if (['sent', 'drafts', 'snoozed', 'more'].includes(view)) list = [];
    const q = state.q.trim().toLowerCase();
    if (q) list = mails().filter((m) => `${m.subject} ${m.from.name} ${snippetOf(m)}`.toLowerCase().includes(q));

    const count = (cat) => mails().filter((m) => m.cat === cat && !m.read).length;
    const tabs = view === 'inbox' && !q
      ? `<div class="tabs">
          <div class="tab ${state.tab === 'primary' ? 'active' : ''}" data-tab="primary">${icon('inbox')} Chính</div>
          <div class="tab promo ${state.tab === 'promo' ? 'active' : ''}" data-tab="promo">${icon('sell')} Quảng cáo ${count('promo') ? `<span class="chip">${count('promo')} mới</span>` : ''}</div>
          <div class="tab ${state.tab === 'social' ? 'active' : ''}" data-tab="social">${icon('group')} Mạng xã hội ${count('social') ? `<span class="chip">${count('social')} mới</span>` : ''}</div>
        </div>`
      : '';

    $('#main').innerHTML = `
      <div class="toolbar">
        <div class="cb"></div><button class="ib sm">${icon('arrow_drop_down')}</button>
        <button class="ib" id="refresh" title="Làm mới">${icon('refresh')}</button>
        <button class="ib">${icon('more_vert')}</button>
        <div class="sp"></div>
        <span class="pg">${list.length ? `1–${list.length} trong số ${list.length}` : ''}</span>
        <button class="ib sm" disabled>${icon('chevron_left')}</button><button class="ib sm" disabled>${icon('chevron_right')}</button>
      </div>
      ${tabs}
      <div class="list">${
        list.length
          ? list
              .map(
                (m) => `<div class="row ${m.read ? '' : 'unread'} ${justArrived.has(m.id) ? 'new' : ''}" data-id="${m.id}">
            <div class="cb" style="width:16px;height:16px;margin:0 6px 0 16px"></div>
            <button class="ib sm star ${m.starred ? 'on' : ''}" data-star="${m.id}">${icon('star', m.starred ? 'fill' : '')}</button>
            <button class="ib sm imp ${m.important ? 'on' : ''}">${icon('label_important', m.important ? 'fill' : '')}</button>
            <div class="from">${esc(m.from.name)}</div>
            <div class="subj">${!m.filler ? '<span class="chiplbl hp">Học phí</span>' : ''}${esc(m.subject)} <span class="snip">- ${esc(snippetOf(m))}</span></div>
            ${m.kind === 'bill' ? `<span class="att">${icon('qr_code_2')}VietQR</span>` : m.kind === 'receipt' ? `<span class="att" style="color:#c5221f">${icon('picture_as_pdf')}HD_${m.invoiceNo}.pdf</span>` : ''}
            <div class="date">${listDate(m.time)}</div>
          </div>`
              )
              .join('')
          : `<div class="empty">${q ? 'Không có thư nào khớp với tìm kiếm của bạn.' : view === 'inbox' ? 'Không có thư mới trong mục này.' : 'Không có thư nào ở đây.'}</div>`
      }</div>`;

    $('#main').querySelectorAll('[data-tab]').forEach((t) => t.addEventListener('click', () => { state.tab = t.dataset.tab; render(); }));
    $('#main').querySelectorAll('.row').forEach((r) =>
      r.addEventListener('click', (e) => {
        const st = e.target.closest('[data-star]');
        if (st) {
          e.stopPropagation();
          const m = mails().find((x) => x.id === st.dataset.star);
          setMail(m, { starred: !m.starred });
          render();
          return;
        }
        location.hash = `m/${r.dataset.id}`;
      })
    );
    $('#refresh').addEventListener('click', () => { db = Store.load(); render(); });
    justArrived.clear();
  }

  // ---------- đọc thư ----------
  function renderMail(id) {
    const m = mails().find((x) => x.id === id);
    if (!m) { location.hash = 'inbox'; return; }
    if (!m.read) { setMail(m, { read: true }); renderNav(); }

    const fromColor = m.filler ? colorOf(m.from.email) : '#0b3a8c';
    const fromInit = m.filler ? m.from.name[0] : 'TC';
    $('#main').innerHTML = `
      <div class="toolbar">
        <button class="ib" id="back" title="Quay lại">${icon('arrow_back')}</button>
        <button class="ib">${icon('archive')}</button><button class="ib">${icon('report')}</button><button class="ib">${icon('delete')}</button>
        <span style="width:1px;height:20px;background:#ddd;margin:0 6px"></span>
        <button class="ib" id="unread" title="Đánh dấu là chưa đọc">${icon('mark_email_unread')}</button>
        <button class="ib">${icon('schedule')}</button><button class="ib">${icon('label')}</button><button class="ib">${icon('more_vert')}</button>
        <div class="sp"></div>
      </div>
      <div class="read">
        <div class="subject"><h2>${esc(m.subject)}</h2><span class="tagchip">Hộp thư đến ×</span>${!m.filler ? '<span class="tagchip" style="background:#fde7d6;color:#8a3b00">Học phí ×</span>' : ''}
          <div style="flex:1"></div><button class="ib">${icon('print')}</button><button class="ib">${icon('open_in_new')}</button></div>
        <div class="sender">
          <div class="avatar" style="background:${fromColor}">${esc(fromInit)}</div>
          <div class="who"><b>${esc(m.from.name)}</b> <span class="em">&lt;${esc(m.from.email)}&gt;</span>
            <div class="to">tới tôi ${icon('arrow_drop_down')}</div></div>
          <div class="when">${fullDate(m.time)} <button class="ib sm star ${m.starred ? 'on' : ''}" id="starOne">${icon('star', m.starred ? 'fill' : '')}</button>
            <button class="ib sm">${icon('mood')}</button><button class="ib sm">${icon('reply')}</button><button class="ib sm">${icon('more_vert')}</button></div>
        </div>
        <div class="body">${m.filler ? `<div style="max-width:640px;line-height:1.6">${m.body}</div>` : m.kind === 'bill' ? billBody(m) : receiptBody(m)}</div>
        <div class="replybar"><button>${icon('reply')} Trả lời</button><button>${icon('forward')} Chuyển tiếp</button></div>
      </div>`;
    $('#back').addEventListener('click', () => history.length > 1 ? history.back() : (location.hash = 'inbox'));
    $('#unread').addEventListener('click', () => { setMail(m, { read: false }); location.hash = 'inbox'; });
    $('#starOne').addEventListener('click', () => { setMail(m, { starred: !m.starred }); renderMail(id); renderNav(); });
    const pb = $('#payBtn');
    if (pb) pb.addEventListener('click', () => payFlow(pb.dataset.bill));
  }

  const emHead = () => `<div class="em-head"><div class="seal">CTU</div><div><b>TRƯỜNG ĐẠI HỌC CẦN THƠ</b><small>Phòng Tài chính · Thông báo tự động</small></div></div>`;
  const emFoot = () => `<div class="em-foot">Đây là email tự động từ hệ thống thu học phí. Vui lòng không trả lời email này.<br>Thắc mắc liên hệ Phòng Tài chính: ${esc(db.school.financeEmail)} · ${esc(db.school.address)}</div>`;

  function billBody(m) {
    const b = db.bills.find((x) => x.id === m.billId);
    const remain = b.total - b.paid;
    const bank = db.school.bank;
    let action;
    if (b.status === 'paid') action = `<span class="em-paid">${icon('check_circle')} Đã thanh toán ngày ${fmt.date(b.paidAt)}</span>`;
    else if (b.status === 'carried') action = `<span class="em-paid" style="background:#eef0f5;color:#5f6368">${icon('info')} Khoản này đã được cộng dồn vào học phí kỳ sau</span>`;
    else action = `<button class="em-btn" id="payBtn" data-bill="${b.id}">${icon('qr_code_scanner')} Thanh toán ${fmt.money(remain)} bằng VietQR</button>${b.status === 'partial' ? `<div style="font-size:12px;color:#b25e09;margin-top:8px">Bạn đã nộp ${fmt.money(b.paid)}, còn lại ${fmt.money(remain)}.</div>` : ''}`;
    // Nếu đã nộp một phần, QR mới cho phần còn lại
    const qr = b.status === 'partial' ? VietQR.build({ bin: bank.bin, account: bank.account, amount: remain, info: b.qrInfo }) : b.qr;
    return `<div class="em-wrap">${emHead()}<div class="em-body">
      <p>Kính gửi <b>${esc(me.name)}</b> (MSSV: ${me.id}),</p>
      <p>Phòng Tài chính Trường Đại học Cần Thơ thông báo học phí <b>${esc(b.termName)}</b> của bạn như sau:</p>
      <table class="em-lines">
        <tr><td>Học phí: ${b.credits} tín chỉ × ${fmt.num(b.unitPrice)} ₫</td><td>${fmt.money(b.tuition)}</td></tr>
        ${b.discount ? `<tr><td>Miễn giảm học phí (${b.discountRate * 100}%)</td><td style="color:#12805c">−${fmt.money(b.discount)}</td></tr>` : ''}
        ${b.insurance ? `<tr><td>Bảo hiểm y tế sinh viên</td><td>${fmt.money(b.insurance)}</td></tr>` : ''}
        ${b.prevDebt ? `<tr><td>Học phí còn nợ kỳ trước</td><td style="color:#c0352b">${fmt.money(b.prevDebt)}</td></tr>` : ''}
        <tr class="t"><td>Tổng số tiền phải nộp</td><td>${fmt.money(b.total)}</td></tr>
      </table>
      <div class="em-qr">
        <div class="q">${VietQR.toSvg(qr, 4)}<small>Quét bằng app ngân hàng bất kỳ</small></div>
        <div style="flex:1;min-width:0"><table>
          <tr><td>Số tiền</td><td class="em-amt">${fmt.money(b.status === 'partial' ? remain : b.total)}</td></tr>
          <tr><td>Ngân hàng</td><td>${esc(bank.name)}</td></tr>
          <tr><td>Số tài khoản</td><td><b>${bank.account}</b></td></tr>
          <tr><td>Chủ tài khoản</td><td>${bank.holder}</td></tr>
          <tr><td>Nội dung</td><td><b style="font-family:monospace">${esc(b.qrInfo)}</b></td></tr>
          <tr><td>Hạn nộp</td><td><b style="color:#c0352b">${fmt.date(b.dueDate)}</b></td></tr>
        </table></div>
      </div>
      <p style="font-size:13px;color:#5b6684">Mã QR này chỉ dành riêng cho bạn (${esc(me.email)}), đã có sẵn số tiền và nội dung chuyển khoản. Vui lòng không chỉnh sửa nội dung để hệ thống tự đối soát và xuất hoá đơn.</p>
      <div style="margin:18px 0 6px">${action}</div>
      <p style="margin-top:18px">Trân trọng,<br><b>Phòng Tài chính – Trường Đại học Cần Thơ</b></p>
    </div>${emFoot()}</div>`;
  }

  function receiptBody(m) {
    const t = db.transactions.find((x) => x.id === m.txId);
    const b = db.bills.find((x) => x.id === m.billId);
    return `<div class="em-wrap">${emHead()}<div class="em-body">
      <div class="em-ok">${icon('verified', 'fill')}<div><b style="font-size:16px">Thanh toán thành công</b><div>${fmt.money(t.amount)} · ${esc(b.termName)}</div></div></div>
      <p>Kính gửi <b>${esc(me.name)}</b>,</p>
      <p>Nhà trường đã nhận được khoản thanh toán học phí của bạn. Hoá đơn điện tử đã được xuất tự động.</p>
      <table class="em-lines">
        <tr><td>Mã giao dịch</td><td style="font-family:monospace">${t.id}</td></tr>
        <tr><td>Thời gian</td><td>${fmt.dateTime(t.time)}</td></tr>
        <tr><td>Hình thức</td><td>${esc(t.method)}</td></tr>
        ${t.method === 'VietQR' ? `<tr><td>Mã tham chiếu ngân hàng</td><td style="font-family:monospace">${t.bankRef}</td></tr>` : ''}
        <tr><td>Hoá đơn điện tử</td><td>Ký hiệu 1C26TCT · Số <b>${m.invoiceNo}</b></td></tr>
        <tr class="t"><td>Số tiền đã nộp</td><td style="color:#12805c">${fmt.money(t.amount)}</td></tr>
      </table>
      <p>Tình trạng học phí ${esc(b.termName)}: ${b.status === 'paid' ? '<b style="color:#12805c">Đã hoàn thành</b>' : `<b style="color:#b25e09">Còn lại ${fmt.money(b.total - b.paid)}</b>`}</p>
      <a class="attach" href="../admin/invoice.html?no=${m.invoiceNo}" target="_blank"><div class="pv">${icon('picture_as_pdf')}</div><div class="nm">${icon('picture_as_pdf')} HD_${m.invoiceNo}.pdf</div></a>
      <p style="margin-top:18px">Trân trọng,<br><b>Phòng Tài chính – Trường Đại học Cần Thơ</b></p>
    </div>${emFoot()}</div>`;
  }

  // ---------- mô phỏng thanh toán bằng app ngân hàng ----------
  function payFlow(billId) {
    const b = db.bills.find((x) => x.id === billId);
    const remain = b.total - b.paid;
    const bank = db.school.bank;
    const qr = b.status === 'partial' ? VietQR.build({ bin: bank.bin, account: bank.account, amount: remain, info: b.qrInfo }) : b.qr;
    const p = VietQR.parse(qr);
    const ov = document.createElement('div');
    ov.className = 'ov';
    ov.innerHTML = `<div class="phone"><div class="notch"></div><div class="scr" id="scr"></div></div>
      <div class="side-note"><h3>Mô phỏng app ngân hàng</h3>
        Đây là màn hình giả lập thao tác quét mã trên app ngân hàng. Mã QR trong email đúng chuẩn VietQR nên app ngân hàng thật cũng đọc được số tiền và nội dung (tài khoản nhận là số liệu demo).
        <div><button class="x" id="ovClose">Đóng</button></div></div>`;
    document.body.appendChild(ov);
    const scr = $('#scr', ov);
    let timer;
    const close = () => { clearTimeout(timer); ov.remove(); };
    $('#ovClose', ov).addEventListener('click', close);

    const top = (t) => `<div class="bk-top"><div class="t">${icon('arrow_back')} ${t}</div></div>`;
    const scan = () => {
      scr.innerHTML = `<div class="bk-top" style="background:#000">${''}<div class="t">${icon('close')} Quét mã QR</div></div>
        <div class="cam" id="cam"><div class="frame">${VietQR.toSvg(qr, 3)}</div><div class="scan"></div><div class="hint">Đưa mã QR vào khung để quét<br><u style="cursor:pointer">Nhấn để quét ngay</u></div></div>`;
      $('#cam', scr).addEventListener('click', confirm);
      timer = setTimeout(confirm, 2400);
    };
    const confirm = () => {
      clearTimeout(timer);
      scr.innerHTML = `${top('Chuyển tiền')}
        <div class="bk-body">
          <div class="bk-card"><div class="l">Từ tài khoản</div><div class="v">${esc(VietQR.sanitize(me.name))}<br><span style="color:#6b7280">Thanh toán · ****6789</span></div></div>
          <div class="bk-card"><div class="l">Đến</div><div class="v">${bank.holder}<br><span style="color:#6b7280">${esc(bank.name)} · ${p.account}</span></div></div>
          <div class="bk-card"><div class="l">Số tiền</div><div class="bk-amt">${fmt.money(p.amount)}</div><div class="l" style="margin-top:4px">${esc(Store.moneyToWords(p.amount))}</div></div>
          <div class="bk-card"><div class="l">Nội dung</div><div class="v" style="font-family:monospace">${esc(p.info)}</div></div>
          <div style="font-size:12px;color:#6b7280;text-align:center">${icon('lock')} Thông tin được điền tự động từ mã VietQR</div>
        </div>
        <button class="bk-btn" id="cf">Xác nhận chuyển tiền</button>`;
      $('#cf', scr).addEventListener('click', process);
    };
    const process = () => {
      scr.innerHTML = `${top('Đang xử lý')}<div class="bk-body" style="display:flex;flex-direction:column;justify-content:center;text-align:center"><div class="spin"></div><div>Đang xác thực giao dịch…</div><div style="font-size:12px;color:#6b7280;margin-top:6px">Smart OTP</div></div>`;
      timer = setTimeout(() => {
        const r = Store.pay(b.id, { amount: p.amount, method: 'VietQR' });
        db = Store.load();
        done(r);
      }, 1600);
    };
    const done = (r) => {
      scr.innerHTML = `<div class="bk-body"><div class="done"><div class="ck">${icon('check')}</div>
        <div style="font-size:18px;font-weight:700">Giao dịch thành công</div>
        <div class="bk-amt" style="margin:10px 0">${fmt.money(r.tx.amount)}</div>
        <div style="font-size:13px;color:#6b7280;line-height:1.7">${fmt.dateTime(r.tx.time)}<br>Mã GD: ${r.tx.bankRef}<br>Tới: ${bank.holder}</div></div></div>
        <button class="bk-btn" id="bk">Về hộp thư</button>`;
      $('#bk', scr).addEventListener('click', () => {
        close();
        const receipt = db.emails.filter((m) => m.to === me.email && m.kind === 'receipt').slice(-1)[0];
        setTimeout(() => {
          if (receipt) justArrived.add(receipt.id);
          render();
          snack(`Thư mới: Xác nhận thanh toán & hoá đơn số ${r.inv.no}`, receipt && (() => (location.hash = `m/${receipt.id}`)));
        }, 900);
      });
    };
    scan();
  }

  // ---------- snackbar & tài khoản ----------
  function snack(text, act) {
    document.querySelectorAll('.snack').forEach((s) => s.remove());
    const s = document.createElement('div');
    s.className = 'snack';
    s.innerHTML = `<span>${esc(text)}</span>${act ? '<a>Xem thư</a>' : ''}<span class="material-symbols-outlined" style="cursor:pointer;font-size:18px">close</span>`;
    document.body.appendChild(s);
    if (act) s.querySelector('a').addEventListener('click', () => { act(); s.remove(); });
    s.lastElementChild.addEventListener('click', () => s.remove());
    setTimeout(() => s.remove(), 7000);
  }

  function accountMenu() {
    const old = $('.menu');
    if (old) { old.remove(); return; }
    const el = document.createElement('div');
    el.className = 'menu';
    const unreadOf = (s) => db.emails.some((m) => m.to === s.email && !m.read);
    const rows = (q) =>
      db.students
        .filter((s) => s.id !== me.id && (!q || `${s.name} ${s.id} ${s.email}`.toLowerCase().includes(q.toLowerCase())))
        .map((s) => `<div class="acc" data-id="${s.id}"><div class="avatar" style="background:${colorOf(s.id)}">${fmt.initials(s.name)}</div>
          <div class="t"><div>${esc(s.name)}</div><div class="e">${esc(s.email)}</div></div>${unreadOf(s) ? '<span class="dot" title="Có thư chưa đọc"></span>' : ''}</div>`)
        .join('');
    el.innerHTML = `<div class="me"><div class="em">${esc(me.email)}</div>
        <div class="avatar" style="background:${colorOf(me.id)}">${fmt.initials(me.name)}</div>
        <div class="hi">Xin chào ${esc(me.name.split(' ').pop())}!</div>
        <div class="em" style="margin-top:4px">${me.id} · ${me.type === 'CH' ? 'Học viên cao học' : 'Sinh viên'} · ${esc(me.faculty)}</div></div>
      <div class="others"><div class="f"><input id="accQ" placeholder="Chuyển sang tài khoản sinh viên khác…"></div><div id="accList">${rows('')}</div></div>`;
    document.body.appendChild(el);
    const bind = () => el.querySelectorAll('.acc').forEach((a) => a.addEventListener('click', () => {
      me = db.students.find((s) => s.id === a.dataset.id);
      localStorage.setItem(USER_KEY, me.id);
      el.remove();
      state = { tab: 'primary', q: '' };
      $('#search').value = '';
      location.hash = 'inbox';
      render();
    }));
    bind();
    $('#accQ', el).addEventListener('input', (e) => { $('#accList', el).innerHTML = rows(e.target.value); bind(); });
    $('#accQ', el).focus();
  }

  // ---------- render chính ----------
  const justArrived = new Set();
  function render() {
    renderAccountBtn();
    renderNav();
    const [view, id] = (location.hash.slice(1) || 'inbox').split('/');
    if (view === 'm') renderMail(id);
    else renderList(view);
  }

  $('#accBtn').addEventListener('click', (e) => { e.stopPropagation(); accountMenu(); });
  document.addEventListener('click', (e) => { const mm = $('.menu'); if (mm && !mm.contains(e.target) && !e.target.closest('#accBtn')) mm.remove(); });
  $('#search').addEventListener('input', (e) => {
    state.q = e.target.value;
    if (location.hash.startsWith('#m/')) location.hash = 'inbox';
    else renderList((location.hash.slice(1) || 'inbox').split('/')[0]);
  });
  window.addEventListener('hashchange', render);

  // Đồng bộ khi nhà trường mở học kỳ / gửi lại email ở tab khác
  Store.onChange((fresh) => {
    const before = new Set(db.emails.map((m) => m.id));
    db = fresh;
    const incoming = db.emails.filter((m) => !before.has(m.id) && m.to === me.email);
    incoming.forEach((m) => justArrived.add(m.id));
    if (!document.querySelector('.ov')) render();
    if (incoming.length) {
      const m = incoming[incoming.length - 1];
      snack(`Thư mới từ ${m.from.name}: ${m.subject}`, () => (location.hash = `m/${m.id}`));
    }
  });

  render();
})();
