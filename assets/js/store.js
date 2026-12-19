/* Kho dữ liệu dùng chung cho cả 2 module (localStorage).
 * Mở 2 tab (Nhà trường + Gmail) cạnh nhau: thay đổi ở tab này sẽ tự cập nhật tab kia.
 */
(function (global) {
  const KEY = 'ctu_qr_demo_v1';

  const SCHOOL = {
    name: 'Trường Đại học Cần Thơ',
    short: 'CTU',
    nameEn: 'Can Tho University',
    address: 'Khu II, đường 3/2, P. Xuân Khánh, Q. Ninh Kiều, TP. Cần Thơ',
    taxCode: '1800xxxxxx (demo)',
    financeDept: 'Phòng Tài chính',
    financeEmail: 'taichinh@ctu.edu.vn',
    // Tài khoản nhận tiền — SỐ LIỆU DEMO
    bank: { bin: '970436', name: 'Vietcombank', account: '0111000999888', holder: 'TRUONG DAI HOC CAN THO' },
  };

  const PRICE = { DH: 520000, CH: 780000 }; // đơn giá / tín chỉ (demo)

  const FACULTIES = [
    'CNTT & Truyền thông',
    'Kinh tế',
    'Nông nghiệp',
    'Thủy sản',
    'Sư phạm',
    'Bách khoa',
    'Luật',
    'Môi trường & TNTN',
  ];
  const MAJORS = {
    'CNTT & Truyền thông': ['Kỹ thuật phần mềm', 'Hệ thống thông tin', 'Khoa học máy tính'],
    'Kinh tế': ['Kế toán', 'Tài chính – Ngân hàng', 'Quản trị kinh doanh'],
    'Nông nghiệp': ['Khoa học cây trồng', 'Chăn nuôi'],
    'Thủy sản': ['Nuôi trồng thủy sản', 'Bệnh học thủy sản'],
    'Sư phạm': ['SP Toán học', 'SP Tiếng Anh'],
    'Bách khoa': ['Kỹ thuật điện', 'Kỹ thuật xây dựng'],
    'Luật': ['Luật kinh tế', 'Luật hành chính'],
    'Môi trường & TNTN': ['Kỹ thuật môi trường', 'Quản lý đất đai'],
  };

  // ---------- tiện ích ----------
  const fmt = {
    money: (n) => (Math.round(n || 0)).toLocaleString('vi-VN') + ' ₫',
    num: (n) => (Math.round(n || 0)).toLocaleString('vi-VN'),
    date: (iso) => (iso ? new Date(iso).toLocaleDateString('vi-VN') : '—'),
    dateTime: (iso) =>
      iso
        ? new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
        : '—',
    initials: (name) => {
      const p = name.trim().split(/\s+/);
      return (p[p.length - 1][0] || '').toUpperCase();
    },
  };

  // Đọc số tiền thành chữ (cho hoá đơn)
  function moneyToWords(n) {
    n = Math.round(n);
    if (n === 0) return 'Không đồng';
    const d = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    function block(num, full) {
      const h = Math.floor(num / 100), t = Math.floor((num % 100) / 10), u = num % 10;
      let s = '';
      if (full || h) s += d[h] + ' trăm ';
      if (t === 0 && u && (full || h)) s += 'lẻ ';
      else if (t === 1) s += 'mười ';
      else if (t > 1) s += d[t] + ' mươi ';
      if (u) {
        if (u === 1 && t > 1) s += 'mốt';
        else if (u === 5 && t > 0) s += 'lăm';
                else s += d[u];
      }
      return s.trim();
    }
    const units = ['', ' nghìn', ' triệu', ' tỷ'];
    const parts = [];
    let i = 0;
    while (n > 0) {
      parts.unshift({ v: n % 1000, u: units[i] });
      n = Math.floor(n / 1000);
      i++;
    }
    const s = parts
      .map((p, idx) => (p.v ? block(p.v, idx > 0) + p.u : ''))
      .filter(Boolean)
      .join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
  }

  // Random có seed để dữ liệu mẫu luôn giống nhau
  function rng(seed) {
    return function () {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  // ---------- dữ liệu mẫu ----------
  function seed() {
    const r = rng(20261219);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const ho = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Dương', 'Lâm', 'Châu', 'Thạch'];
    const lot = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Thanh', 'Hoàng', 'Gia', 'Bảo', 'Phương', 'Quốc'];
    const ten = ['An', 'Bình', 'Châu', 'Duy', 'Giang', 'Hân', 'Khang', 'Linh', 'My', 'Nam', 'Ngân', 'Phúc', 'Quân', 'Tâm', 'Thảo', 'Trí', 'Vy', 'Yến', 'Khoa', 'Nhi', 'Tú', 'Hậu', 'Lộc', 'Uyên', 'Đạt', 'Hiếu', 'Kiệt', 'Trinh'];
    const provinces = ['Cần Thơ', 'An Giang', 'Kiên Giang', 'Sóc Trăng', 'Hậu Giang', 'Vĩnh Long', 'Bạc Liêu', 'Cà Mau', 'Đồng Tháp', 'Bến Tre', 'Trà Vinh'];

    const students = [];
    const N = 28;
    for (let i = 0; i < N; i++) {
      const isCH = i >= 22; // 6 học viên cao học
      const cohort = isCH ? pick([2024, 2025]) : pick([2021, 2022, 2023, 2024, 2025]);
      const faculty = pick(FACULTIES);
      const name = `${pick(ho)} ${pick(lot)} ${ten[i % ten.length]}`;
      const seq = String(100 + i * 37).padStart(4, '0');
      const id = isCH ? `M${String(cohort).slice(2)}${faculty === 'CNTT & Truyền thông' ? '24' : '13'}${seq}` : `B${String(cohort).slice(2)}0${seq}`;
      const email = (
        VietQR.sanitize(ten[i % ten.length]).toLowerCase().replace(/ /g, '') +
        id.toLowerCase() +
        (isCH ? '@gstudent.ctu.edu.vn' : '@student.ctu.edu.vn')
      );
      students.push({
        id,
        name,
        email,
        type: isCH ? 'CH' : 'DH',
        faculty,
        major: pick(MAJORS[faculty]),
        cohort,
        className: isCH ? `Cao học ${faculty.split(' ')[0]} K${cohort}` : `${faculty.split(' ')[0].slice(0, 2).toUpperCase()}${String(cohort).slice(2)}V${1 + Math.floor(r() * 3)}A${1 + Math.floor(r() * 4)}`,
        gender: /Thị|Ngọc|Phương/.test(name) || /Hân|Linh|My|Ngân|Thảo|Vy|Yến|Nhi|Uyên|Trinh/.test(name) ? 'Nữ' : 'Nam',
        dob: `${String(1 + Math.floor(r() * 28)).padStart(2, '0')}/${String(1 + Math.floor(r() * 12)).padStart(2, '0')}/${isCH ? 1995 + Math.floor(r() * 5) : cohort - 18}`,
        phone: '09' + Math.floor(10000000 + r() * 89999999),
        hometown: pick(provinces),
        discountRate: r() < 0.12 ? 0.5 : r() < 0.08 ? 0.3 : 0,
        status: 'Đang học',
      });
    }

    const terms = [
      { id: 'HK2-2025-2026', name: 'Học kỳ 2, năm học 2025–2026', openedAt: '2026-01-05T08:00:00', dueDate: '2026-03-15', status: 'closed' },
      { id: 'HK1-2026-2027', name: 'Học kỳ 1, năm học 2026–2027', openedAt: '2026-08-20T08:00:00', dueDate: '2026-10-15', status: 'closed' },
    ];
    const upcoming = [
      { id: 'HK2-2026-2027', name: 'Học kỳ 2, năm học 2026–2027', dueDate: '2027-02-28' },
      { id: 'HKHE-2026-2027', name: 'Học kỳ hè, năm học 2026–2027', dueDate: '2027-07-15' },
    ];

    const db = {
      version: 1,
      school: SCHOOL,
      students,
      terms,
      upcoming,
      bills: [],
      transactions: [],
      invoices: [],
      emails: [],
      log: [],
      counters: { invoice: 0 },
    };

    // Lịch sử 2 học kỳ trước
    terms.forEach((t, ti) => {
      students.forEach((s) => {
        if (s.type === 'CH' && s.cohort === 2025 && ti === 0) return; // HV mới chưa nhập học
        if (s.type === 'DH' && s.cohort === 2025 && ti === 0) return;
        const bill = createBill(db, s, t, Math.round(s.type === 'CH' ? 8 + r() * 7 : 14 + r() * 8), t.openedAt);
        sendBillEmail(db, bill, t.openedAt);
        const roll = r();
        // HK cũ: phần lớn đã đóng; vài SV còn nợ
        const unpaid = ti === 1 ? roll < 0.18 : roll < 0.04;
        const partial = !unpaid && ti === 1 && roll < 0.26;
        if (!unpaid) {
          const days = 3 + Math.floor(r() * 40);
          const paidAt = new Date(new Date(t.openedAt).getTime() + days * 864e5 + Math.floor(r() * 36e6)).toISOString();
          const amount = partial ? Math.round(bill.total * 0.5 / 1000) * 1000 : bill.total;
          pay(db, bill.id, { amount, method: partial ? 'Tiền mặt tại quầy' : 'VietQR', at: paidAt, silentMail: false });
        }
      });
    });
    db.emails.forEach((e) => (e.read = true));
    db.log = [];
    return db;
  }

  // ---------- nghiệp vụ ----------
  function outstanding(db, studentId, exceptBillId) {
    return db.bills
      .filter((b) => b.studentId === studentId && b.id !== exceptBillId && b.status !== 'carried')
      .reduce((sum, b) => sum + (b.total - b.paid), 0);
  }

  function createBill(db, student, term, credits, at) {
    const unitPrice = PRICE[student.type];
    const tuition = credits * unitPrice;
    const discount = Math.round(tuition * (student.discountRate || 0));
    const insurance = /^HK1/.test(term.id) ? 884520 : 0; // BHYT thu ở HK1 (demo)

    // Gộp công nợ cũ vào hoá đơn mới
    const old = db.bills.filter((b) => b.studentId === student.id && b.status !== 'carried' && b.total - b.paid > 0);
    const prevDebt = old.reduce((s, b) => s + (b.total - b.paid), 0);

    const id = `${term.id}-${student.id}`;
    const ref = `CTU${student.id}${term.id.replace(/[^0-9]/g, '').slice(-4)}${term.id[2]}`;
    old.forEach((b) => {
      b.status = 'carried';
      b.carriedTo = id;
    });
    const total = tuition - discount + insurance + prevDebt;
    const info = `${ref} HP ${term.id.replace(/-/g, ' ')}`;
    const qr = VietQR.build({ bin: db.school.bank.bin, account: db.school.bank.account, amount: total, info });

    const bill = {
      id,
      ref,
      studentId: student.id,
      email: student.email,
      termId: term.id,
      termName: term.name,
      credits,
      unitPrice,
      tuition,
      discount,
      discountRate: student.discountRate || 0,
      insurance,
      prevDebt,
      carriedFrom: old.map((b) => b.id),
      total,
      paid: 0,
      status: 'unpaid',
      dueDate: term.dueDate,
      qr,
      qrInfo: VietQR.sanitize(info, 50),
      createdAt: at || new Date().toISOString(),
    };
    db.bills.push(bill);
    return bill;
  }

  function sendBillEmail(db, bill, at) {
    db.emails.push({
      id: uid('M'),
      to: bill.email,
      from: { name: 'Phòng Tài chính – ĐHCT', email: db.school.financeEmail },
      subject: `[CTU] Thông báo học phí ${bill.termName} – ${bill.studentId}`,
      kind: 'bill',
      billId: bill.id,
      time: at || new Date().toISOString(),
      read: false,
      starred: false,
      important: true,
    });
  }

  function pay(db, billId, opt) {
    opt = opt || {};
    const bill = db.bills.find((b) => b.id === billId);
    if (!bill) throw new Error('Không tìm thấy hoá đơn');
    const remain = bill.total - bill.paid;
    const amount = Math.min(opt.amount || remain, remain);
    if (amount <= 0) return null;
    const at = opt.at || new Date().toISOString();
    const student = db.students.find((s) => s.id === bill.studentId);

    const tx = {
      id: 'GD' + new Date(at).getTime().toString().slice(-9) + Math.floor(Math.random() * 90 + 10),
      billId: bill.id,
      studentId: bill.studentId,
      termId: bill.termId,
      amount,
      method: opt.method || 'VietQR',
      time: at,
      bankRef: 'FT' + (Math.floor(Math.random() * 9e12) + 1e12),
      payerBank: opt.payerBank || ['Vietcombank', 'Agribank', 'MB Bank', 'Techcombank', 'BIDV', 'VietinBank', 'ACB'][Math.floor(Math.random() * 7)],
      payerName: VietQR.sanitize(student.name),
      content: bill.qrInfo,
      qr: bill.qr,
      note: opt.note || '',
    };
    bill.paid += amount;
    bill.status = bill.paid >= bill.total ? 'paid' : 'partial';
    if (bill.status === 'paid') bill.paidAt = at;
    db.transactions.push(tx);

    // Tự động xuất hoá đơn
    db.counters.invoice += 1;
    const inv = {
      no: String(db.counters.invoice).padStart(7, '0'),
      series: '1C26TCT',
      billId: bill.id,
      txId: tx.id,
      studentId: bill.studentId,
      amount,
      issuedAt: at,
    };
    db.invoices.push(inv);
    tx.invoiceNo = inv.no;

    db.emails.push({
      id: uid('M'),
      to: bill.email,
      from: { name: 'Phòng Tài chính – ĐHCT', email: db.school.financeEmail },
      subject: `[CTU] Xác nhận thanh toán & hoá đơn điện tử số ${inv.no}`,
      kind: 'receipt',
      billId: bill.id,
      txId: tx.id,
      invoiceNo: inv.no,
      time: new Date(new Date(at).getTime() + 4000).toISOString(),
      read: false,
      starred: false,
      important: true,
    });
    db.log.unshift({ time: at, type: 'pay', text: `${student.name} (${student.id}) thanh toán ${fmt.money(amount)} qua ${tx.method}` });
    return { tx, inv };
  }

  // Mở học kỳ mới: tạo phiếu thu + QR cho mọi SV và gửi email
  function openTerm(db, termId, dueDate) {
    const idx = db.upcoming.findIndex((t) => t.id === termId);
    if (idx < 0) throw new Error('Học kỳ không hợp lệ');
    const t = db.upcoming.splice(idx, 1)[0];
    const now = new Date().toISOString();
    db.terms.forEach((x) => (x.status = 'closed'));
    const term = { ...t, dueDate: dueDate || t.dueDate, openedAt: now, status: 'open' };
    db.terms.push(term);
    const r = rng(Date.now() % 100000);
    const bills = db.students.map((s) => {
      const credits = /HE/.test(term.id)
        ? Math.round(3 + r() * 6)
        : Math.round(s.type === 'CH' ? 8 + r() * 7 : 14 + r() * 8);
      const b = createBill(db, s, term, credits, now);
      sendBillEmail(db, b, now);
      return b;
    });
    db.log.unshift({ time: now, type: 'term', text: `Mở ${term.name}: sinh ${bills.length} mã QR và gửi ${bills.length} email` });
    return { term, bills };
  }

  function currentTerm(db) {
    return db.terms.find((t) => t.status === 'open') || db.terms[db.terms.length - 1];
  }

  // ---------- lưu trữ ----------
  let cache = null;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        cache = JSON.parse(raw);
        return cache;
      }
    } catch (e) {
      console.warn(e);
    }
    cache = seed();
    save(cache);
    return cache;
  }
  function save(db) {
    cache = db;
    localStorage.setItem(KEY, JSON.stringify(db));
  }
  function reset() {
    localStorage.removeItem(KEY);
    return load();
  }
  function mutate(fn) {
    const db = load();
    const res = fn(db);
    save(db);
    return res;
  }
  function onChange(cb) {
    window.addEventListener('storage', (e) => {
      if (e.key === KEY || e.key === null) {
        cache = null;
        cb(load());
      }
    });
  }

  global.Store = {
    KEY,
    PRICE,
    FACULTIES,
    fmt,
    moneyToWords,
    load,
    save,
    reset,
    mutate,
    onChange,
    outstanding,
    currentTerm,
    pay: (billId, opt) => mutate((db) => pay(db, billId, opt)),
    openTerm: (termId, due) => mutate((db) => openTerm(db, termId, due)),
    resendEmail: (billId) =>
      mutate((db) => {
        const b = db.bills.find((x) => x.id === billId);
        sendBillEmail(db, b);
        db.log.unshift({ time: new Date().toISOString(), type: 'mail', text: `Gửi lại email học phí cho ${b.studentId}` });
      }),
    markEmail: (id, patch) =>
      mutate((db) => {
        const m = db.emails.find((x) => x.id === id);
        if (m) Object.assign(m, patch);
      }),
  };
})(window);
