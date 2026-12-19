/* VietQR (chuẩn EMVCo / NAPAS) — sinh chuỗi payload để app ngân hàng quét được.
 * Render ra ảnh bằng thư viện qrcode-generator (CDN).
 */
(function (global) {
  function tlv(id, value) {
    value = String(value);
    return id + String(value.length).padStart(2, '0') + value;
  }

  // CRC16-CCITT (poly 0x1021, init 0xFFFF)
  function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
        crc &= 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  // Bỏ dấu tiếng Việt, chỉ giữ ký tự an toàn cho nội dung chuyển khoản
  function sanitize(text, max) {
    const s = String(text)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^A-Za-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();
    return max ? s.slice(0, max) : s;
  }

  /**
   * @param {{bin:string, account:string, amount:number, info:string}} o
   */
  function build(o) {
    const beneficiary = tlv('00', o.bin) + tlv('01', o.account);
    const merchant = tlv('00', 'A000000727') + tlv('01', beneficiary) + tlv('02', 'QRIBFTTA');
    let payload =
      tlv('00', '01') +
      tlv('01', o.amount ? '12' : '11') +
      tlv('38', merchant) +
      tlv('53', '704') +
      (o.amount ? tlv('54', String(Math.round(o.amount))) : '') +
      tlv('58', 'VN') +
      (o.info ? tlv('62', tlv('08', sanitize(o.info, 50))) : '');
    payload += '6304';
    return payload + crc16(payload);
  }

  // Phân tích ngược payload (dùng cho màn hình "chứng từ")
  function tlvMap(str) {
    const out = {};
    let i = 0;
    while (i + 4 <= str.length) {
      const id = str.substr(i, 2);
      const len = parseInt(str.substr(i + 2, 2), 10);
      if (isNaN(len)) break;
      out[id] = str.substr(i + 4, len);
      i += 4 + len;
    }
    return out;
  }

  function parse(payload) {
    const out = tlvMap(payload);
    const r = { raw: payload };
    if (out['38']) {
      const b = tlvMap(tlvMap(out['38'])['01'] || '');
      r.bin = b['00'];
      r.account = b['01'];
    }
    r.amount = out['54'] ? Number(out['54']) : 0;
    if (out['62']) r.info = tlvMap(out['62'])['08'];
    r.currency = out['53'];
    r.crc = payload.slice(-4);
    r.valid = crc16(payload.slice(0, -4)) === r.crc;
    return r;
  }

  function toSvg(payload, cellSize) {
    if (typeof qrcode !== 'function') {
      return '<div class="qr-missing">Không tải được thư viện QR</div>';
    }
    const qr = qrcode(0, 'M');
    qr.addData(payload);
    qr.make();
    return qr.createSvgTag({ cellSize: cellSize || 4, margin: 2, scalable: true });
  }

  global.VietQR = { build, parse, toSvg, sanitize, crc16 };
})(window);
