'use strict';

const luotNgheCho = new Map();

const LOI_CHUNG = 'Không thể xử lý yêu cầu. Vui lòng kiểm tra liên kết hoặc thử lại.';
const KHUON_API = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
const PHUONG_AN = ['A', 'B', 'C', 'D'];
const DOI_TOI_DA = 20_000;
const MIN_CAU = 20;
const MAX_CAU = 40;
const PHIEN_BAN = 'KO 0.1 / API 4.2';
const LOI_CHAM = 'Em thao tác nhanh quá, chờ vài phút rồi thử lại.';

const trangThai = document.getElementById('trang-thai');
const taiLai = document.getElementById('tai-lai');
const form = document.getElementById('bai-lam');
const danhSachCau = document.getElementById('danh-sach-cau');
const tienDo = document.getElementById('tien-do');
const cauChuaLam = document.getElementById('cau-chua-lam');
const nopBai = document.getElementById('nop-bai');
const khuGiai = document.getElementById('khu-giai');
const xemGiai = document.getElementById('xem-giai');
const trangThaiGiai = document.getElementById('trang-thai-giai');
const diemGiai = document.getElementById('diem-giai');
const bangDo = document.getElementById('bang-do');
const bangSoLieu = document.getElementById('so-lieu-do');
const chepCsv = document.getElementById('chep-csv');
const csvDo = document.getElementById('csv-do');

const thamSo = new URLSearchParams(window.location.search);
const maLop = thamSo.get('l');
const khoaBai = thamSo.get('k');
const batDo = thamSo.get('do') === '1';
const coKhoa = (bang, khoa) => Object.prototype.hasOwnProperty.call(bang, khoa);
const lop = coKhoa(CAU_HINH_LOP, maLop) ? CAU_HINH_LOP[maLop] : null;
const danhMucNgonNgu = { ...(typeof HO_SO_NGON_NGU === 'undefined' ? {} : HO_SO_NGON_NGU), ...globalThis.hoSoTiengHan };
const hoSo = lop && coKhoa(danhMucNgonNgu, lop.ngonNgu) ? danhMucNgonNgu[lop.ngonNgu] : null;
const coLienKet = thamSo.getAll('l').length === 1 && thamSo.getAll('k').length === 1 &&
  hoSo && KHUON_API.test(lop.api) && /^[A-Za-z0-9]{12}$/.test(khoaBai ?? '');

let de;
let luaChon;
let hetHanLuc;
let dangNop = false;
let batDauLuc;
let loiGiai;
const cacDoanNghe = [];
const hangNghe = [];
let dangTaiNghe = 0;
const mauDo = [];
const trangThaiCau = new Map();

async function goiApi(a, { get, post } = {}) {
  const url = new URL(lop.api);
  const boHuy = new AbortController();
  const henGio = window.setTimeout(() => boHuy.abort(), DOI_TOI_DA);
  const tuyChon = {
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'follow',
    referrerPolicy: 'no-referrer',
    signal: boHuy.signal,
  };

  const doId = post ? crypto.randomUUID() : null;
  const tuLuc = performance.now();
  const theoDoi = a === 'luu' && batDo;
  let daGhiDo = false;
  const phamVi = a === 'de' ? { l: maLop } : { l: maLop, maDe: de.maDe };
  if (post) {
    tuyChon.method = 'POST';
    tuyChon.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
    tuyChon.body = JSON.stringify({ a, k: khoaBai, ...phamVi, doId, ...post });
  } else {
    url.search = new URLSearchParams({ a, k: khoaBai, ...phamVi, ...get });
  }

  try {
    const phanHoi = await fetch(url, tuyChon);
    if (!phanHoi.ok) throw new Error(LOI_CHUNG);
    const duLieu = await phanHoi.json();
    if (theoDoi) {
      daGhiDo = true;
      ghiMauDo(post.ma, performance.now() - tuLuc, duLieu?.ms,
        duLieu?.ok !== true ? 'LOI' : duLieu.xungDot ? 'XUNG_DOT' : 'OK');
    }
    if (duLieu?.ok !== true) throw new Error(duLieu?.ma === 'CHAM_LAI' ? LOI_CHAM : LOI_CHUNG);
    return duLieu;
  } catch (loi) {
    if (theoDoi && !daGhiDo) ghiMauDo(post.ma, performance.now() - tuLuc, null, 'LOI_MANG');
    throw loi;
  } finally {
    window.clearTimeout(henGio);
    if (doId) performance.measure('lambai:' + a + ':' + doId, { start: tuLuc, end: performance.now() });
  }
}

function ghiMauDo(ma, client, ms, ketQua) {
  const { xacThuc = '', docDe = '', choKhoa = '', docBai = '', ghi = '', tong = '' } = ms ?? {};
  mauDo.push({ ma, ketQua, client: Math.round(client), xacThuc, docDe, choKhoa, docBai, ghi,
    tong, mang: typeof tong === 'number' ? Math.max(0, Math.round(client - tong)) : '' });
  if (mauDo.length > 100) mauDo.shift();
  const thanhCong = mauDo.filter(mau => mau.ketQua === 'OK');
  document.getElementById('dem-mau-do').textContent = 'Đã lưu: ' + thanhCong.length +
    ' · Lỗi hoặc xung đột: ' + (mauDo.length - thanhCong.length);
  for (const dong of bangSoLieu.children) {
    const cacMoc = thanhCong.map(mau => mau[dong.dataset.cot])
      .filter(so => typeof so === 'number').sort((a, b) => a - b);
    if (!cacMoc.length) continue;
    const p = tiLe => cacMoc[Math.ceil(tiLe * cacMoc.length) - 1];
    const giua = (cacMoc[Math.floor((cacMoc.length - 1) / 2)] + cacMoc[Math.floor(cacMoc.length / 2)]) / 2;
    [giua, p(.90), p(.95), cacMoc.at(-1)].forEach((so, i) => { dong.children[i + 1].textContent = so; });
  }
  bangDo.hidden = false;
}

chepCsv.addEventListener('click', async () => {
  if (!mauDo.length) return;
  const csv = [Object.keys(mauDo[0]).join(','), ...mauDo.map(mau => Object.values(mau).join(','))].join('\n');
  try {
    await navigator.clipboard.writeText(csv);
    document.getElementById('trang-thai-do').textContent = 'Đã chép CSV.';
  } catch {
    csvDo.value = csv;
    csvDo.hidden = false;
    csvDo.select();
  }
});

function taoThe(ten, noiDung) {
  const the = document.createElement(ten);
  if (noiDung !== undefined) the.textContent = noiDung;
  return the;
}

function daHetHan() {
  return Date.now() >= hetHanLuc;
}

function capNhatTrangThai() {
  const hetHan = daHetHan();
  const khoa = dangNop || de.daNop || hetHan;
  for (const cau of trangThaiCau.values()) capNhatCau(cau, khoa);
  nopBai.disabled = khoa;
  nopBai.textContent = de.daNop ? 'Đã nộp' : 'Nộp bài';
  khuGiai.hidden = !hetHan;
  const daLuu = [...trangThaiCau.values()].filter(cau =>
    daChon_(cau) && !cau.dangLuu && !cau.loiLuu && !cau.henLuu && luaChon.get(cau.ma) === cau.chon.ma).length;
  tienDo.textContent = daLuu + '/' + de.cau.length + ' câu đã lưu' +
    (hetHan ? ' · Đã hết hạn' : '');
  cauChuaLam.disabled = !timCauChuaLam_();
}

function daChon_(cau) {
  return Boolean(cau.chon?.ma?.trim());
}

function timCauChuaLam_() {
  return [...trangThaiCau.values()].find(cau => !daChon_(cau) || cau.loiLuu || cau.dangLuu || cau.henLuu);
}

cauChuaLam.addEventListener('click', () => {
  const cau = timCauChuaLam_();
  if (!cau) return;
  cau.nhom.scrollIntoView({ block: 'center' });
  cau.nhom.focus({ preventScroll: true });
});

function henCapNhatHan() {
  if (!daHetHan()) {
    window.setTimeout(() => {
      capNhatTrangThai();
      henCapNhatHan();
    }, Math.min(hetHanLuc - Date.now() + 25, 2_147_000_000));
  }
}

function taoNghe(ma) {
  const vung = taoThe('div');
  vung.className = 'doan-nghe';
  const nut = taoThe('button', 'Thử lại');
  nut.type = 'button';
  nut.className = 'nut-phu';
  nut.hidden = true;
  const thongBao = taoThe('p');
  thongBao.setAttribute('role', 'status');
  const audio = taoThe('audio');
  audio.controls = true;
  audio.preload = 'metadata';
  audio.hidden = true;
  audio.setAttribute('aria-label', 'Đoạn nghe của câu hỏi');
  let daPhat = false;
  let phatLai = false;
  let viTriXaNhat = 0;
  audio.addEventListener('timeupdate', () => {
    viTriXaNhat = Math.max(viTriXaNhat, audio.currentTime);
  });
  audio.addEventListener('ended', () => { phatLai = true; });
  audio.addEventListener('seeked', () => {
    if (audio.currentTime < 0.25 && viTriXaNhat > 0.5) {
      phatLai = true;
      viTriXaNhat = 0;
      if (!audio.paused) ghiLuotNghe();
    }
  });
  function ghiLuotNghe() {
    if (dangNop || de.daNop || daHetHan()) return;
    if (daPhat && !phatLai) return;
    daPhat = true;
    phatLai = false;
    const suKien = crypto.randomUUID();
    const key = khoaLuotNghe() + suKien;
    globalThis.sessionStorage?.setItem(key, ma);
    const send = () => guiLuotNghe(suKien, ma);
    luotNgheCho.set(suKien, send);
    void send().catch(() => {});
  }
  audio.addEventListener('play', ghiLuotNghe);
  let blobUrl;
  let lucBatDau;
  let henGioNghe;
  let xongTai;

  function ketThucTai() {
    if (!xongTai) return;
    xongTai();
    xongTai = null;
    nut.disabled = false;
  }

  function loiNghe() {
    window.clearTimeout(henGioNghe);
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      blobUrl = undefined;
      audio.removeAttribute('src');
    }
    audio.hidden = true;
    thongBao.textContent = 'Không tải được đoạn nghe. Vui lòng thử lại.';
    nut.hidden = false;
    ketThucTai();
  }

  audio.addEventListener('error', () => {
    if (blobUrl) loiNghe();
  });
  audio.addEventListener('loadedmetadata', () => {
    if (!blobUrl) return;
    window.clearTimeout(henGioNghe);
    audio.hidden = false;
    thongBao.textContent = 'Đã tải. Bấm phát để nghe.';
    performance.measure('lambai:nghe:' + ma, { start: lucBatDau, end: performance.now() });
    ketThucTai();
  });

  async function taiNghe() {
    const sanSang = new Promise(resolve => { xongTai = resolve; });
    lucBatDau = performance.now();
    try {
      const { b64, mime } = await goiApi('nghe', { get: { ma } });
      if (mime !== 'audio/mpeg' || typeof b64 !== 'string' || !b64) throw new Error(LOI_CHUNG);
      const bytes = Uint8Array.from(atob(b64), kyTu => kyTu.charCodeAt(0));
      blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
      henGioNghe = window.setTimeout(loiNghe, Math.max(0, DOI_TOI_DA - (performance.now() - lucBatDau)));
      audio.src = blobUrl;
    } catch {
      loiNghe();
    }
    return sanSang;
  }

  function batDauTai() {
    nut.hidden = true;
    nut.disabled = true;
    thongBao.textContent = 'Đang tải đoạn nghe…';
    return new Promise(resolve => {
      hangNghe.push({ taiNghe, resolve });
      taiHaiDoan_();
    });
  }

  nut.addEventListener('click', batDauTai);
  cacDoanNghe.push(batDauTai);
  vung.append(nut, audio, thongBao);
  return vung;
}

function khoaLuotNghe() {
  return JSON.stringify(['luot-nghe', maLop, khoaBai, de.maDe]) + '/';
}

async function guiLuotNghe(suKien, ma) {
  const key = khoaLuotNghe() + suKien;
  await goiApi('ho-tro', { post: { ma, suKien } });
  globalThis.sessionStorage?.removeItem(key);
  luotNgheCho.delete(suKien);
}

function khoiPhucLuotNghe() {
  const storage = globalThis.sessionStorage;
  if (!storage) return;
  const prefix = khoaLuotNghe();
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    const id = key.slice(prefix.length);
    const ma = storage.getItem(key);
    luotNgheCho.set(id, () => guiLuotNghe(id, ma));
  }
}

function taiHaiDoan_() {
  while (dangTaiNghe < 2 && hangNghe.length) {
    const { taiNghe, resolve } = hangNghe.shift();
    dangTaiNghe += 1;
    void taiNghe().finally(() => {
      dangTaiNghe -= 1;
      resolve();
      taiHaiDoan_();
    });
  }
}

function hienCau(cau, i) {
  const nhom = taoThe('fieldset');
  nhom.className = 'cau-hoi';
  nhom.tabIndex = -1;
  const tieuDe = taoThe('legend', 'Câu ' + (i + 1) + ' · ' + (hoSo.tenDang[cau.dang] ?? cau.dang));
  const dan = taoThe('p', cau.dan);
  dan.className = 'cau-dan';
  const daLuu = luaChon.get(cau.ma);
  const trangThaiLuu = taoThe('span');
  trangThaiLuu.setAttribute('role', 'status');
  const thuLuu = taoThe('button', 'Thử lại');
  thuLuu.className = 'nut-phu';
  thuLuu.type = 'button';
  const duoiCau = taoThe('div');
  duoiCau.className = 'duoi-cau';
  const giuDaLuu = taoThe('button', 'Giữ đáp án đã lưu');
  const dungBanNhap = taoThe('button', 'Dùng bản nháp này');
  for (const nut of [giuDaLuu, dungBanNhap]) {
    nut.type = 'button';
    nut.className = 'nut-phu';
  }
  const banNhap = taoThe('span');
  banNhap.className = 'ban-nhap';
  duoiCau.append(trangThaiLuu, thuLuu, banNhap, giuDaLuu, dungBanNhap);
  const trangThai = {
    ma: cau.ma, soThuTu: i + 1, dang: cau.dang, nhom, cacO: [], trangThaiLuu, thuLuu,
    chon: typeof daLuu === 'string' ? { ma: daLuu, soGiay: 0 } : null,
    phienLuu: de.phien[cau.ma] ?? 0,
    dangLuu: null, loiLuu: false, xungDot: false, banNhap, giuDaLuu, dungBanNhap,
  };
  thuLuu.addEventListener('click', () => {
    if (!dangNop && !de.daNop && !daHetHan()) batDauLuu(trangThai);
  });
  giuDaLuu.addEventListener('click', () => {
    if (!trangThai.xungDot || dangNop || de.daNop || daHetHan()) return;
    const daLuu = luaChon.get(cau.ma);
    trangThai.chon = daLuu === undefined ? null : { ma: daLuu };
    trangThai.xungDot = false;
    trangThai.loiLuu = false;
    trangThai.thongBaoLuu = '';
    nhoTam_(trangThai, null);
    capNhatTrangThai();
  });
  dungBanNhap.addEventListener('click', () => {
    if (!trangThai.xungDot || dangNop || de.daNop || daHetHan()) return;
    trangThai.xungDot = false;
    trangThai.chon.phienGoc = trangThai.phienLuu;
    nhoTam_(trangThai, trangThai.chon);
    batDauLuu(trangThai);
  });

  nhom.append(tieuDe, dan);
  
  if (cau.nghe) nhom.append(taoNghe(cau.nghe));

  if (cau.dang === 'GO') {
    const nhan = taoThe('label', 'Câu trả lời của em (tối đa 200 ký tự)');
    const o = taoThe('textarea');
    o.rows = 3;
    const nhap = () => {
      if (dangNop || de.daNop || daHetHan()) return capNhatTrangThai();
      if (Array.from(o.value.normalize('NFC')).length > 200) {
        let prefix = '';
        for (const char of o.value) {
          if (Array.from((prefix + char).normalize('NFC')).length > 200) break;
          prefix += char;
        }
        o.value = prefix;
      }
      doiLuaChon_(trangThai, o.value, 350);
    };
    o.addEventListener('compositionstart', () => { trangThai.dangGhepChu = true; });
    o.addEventListener('compositionend', () => { trangThai.dangGhepChu = false; nhap(); });
    o.addEventListener('input', suKien => { if (!trangThai.dangGhepChu && !suKien.isComposing) nhap(); });
    nhan.append(o);
    nhom.append(nhan);
    trangThai.oGo = o;
  }
  for (const ma of cau.dang === 'GO' ? [] : PHUONG_AN) {
    const nhan = taoThe('label');
    nhan.className = 'phuong-an';
    const o = taoThe('input');
    o.type = 'radio';
    o.name = 'cau-' + i;
    o.value = ma;
    o.addEventListener('change', () => {
      if (dangNop || de.daNop || daHetHan()) {
        capNhatTrangThai();
        return;
      }
      doiLuaChon_(trangThai, ma);
    });
    const chu = taoThe('span', cau.pa[ma]);
    if (/\p{Script=Hangul}/u.test(cau.pa[ma])) chu.lang = hoSo.lang;
    const noiDung = taoThe('span');
    const nhanXemLai = taoThe('span');
    nhanXemLai.className = 'nhan-xem-lai';
    noiDung.append(chu);
    noiDung.append(nhanXemLai);
    nhan.append(o, taoThe('strong', ma), noiDung);
    trangThai.cacO.push({ o, nhan, nhanXemLai });
    nhom.append(nhan);
  }

  nhom.append(duoiCau);
  trangThai.giai = taoThe('div');
  trangThai.giai.className = 'giai-cau';
  trangThai.giai.hidden = true;
  nhom.append(trangThai.giai);
  trangThaiCau.set(cau.ma, trangThai);
  danhSachCau.append(nhom);
}

function khoaTam_(cau) {
  const parts = [maLop, de.maDe, cau.ma, de.maPhien];
  const key = JSON.stringify(['lambai04', 'ko', ...parts]);
  if (['ko1-thu'].includes(maLop)) {
    const oldKey = ['lambai04', ...parts].join(':');
    const oldValue = sessionStorage.getItem(oldKey);
    if (oldValue !== null) {
      if (sessionStorage.getItem(key) === null) sessionStorage.setItem(key, oldValue);
      sessionStorage.removeItem(oldKey);
    }
  }
  return key;
}

function nhoTam_(cau, giaTri) {
  try {
    if (giaTri) sessionStorage.setItem(khoaTam_(cau), JSON.stringify({
      ma: giaTri.ma, soGiay: giaTri.soGiay, phienGoc: giaTri.phienGoc,
    }));
    else sessionStorage.removeItem(khoaTam_(cau));
  } catch {
    // Một số trình duyệt chặn bộ nhớ phiên.
  }
}

function khoiPhucTam_(cau) {
  if (de.daNop || daHetHan()) return nhoTam_(cau, null);
  try {
    const cho = JSON.parse(sessionStorage.getItem(khoaTam_(cau)) ?? 'null');
    if (!cho || !giaTriHopLe_(cau.dang, cho.ma) || !Number.isSafeInteger(cho.soGiay) || cho.soGiay < 0) return;
    if (luaChon.get(cau.ma) === cho.ma) return nhoTam_(cau, null);
    cau.chon = { ...cho, lucChon: performance.now() };
    cau.loiLuu = true;
    if (cho.phienGoc !== cau.phienLuu) {
      cau.xungDot = true;
      capNhatTrangThai();
      return;
    }
    batDauLuu(cau, false);
  } catch {
    // Bỏ qua dữ liệu phiên không đọc được.
  }
}

function giaTriHopLe_(dang, giaTri) {
  return dang === 'GO' ? typeof giaTri === 'string' && Array.from(giaTri.normalize('NFC')).length <= 200
    : PHUONG_AN.includes(giaTri);
}

function doiLuaChon_(cau, ma, tre = 0) {
  const lucChon = performance.now();
  cau.chon = { ma, lucChon, soGiay: Math.floor((lucChon - batDauLuc) / 1000), phienGoc: cau.phienLuu };
  nhoTam_(cau, cau.chon);
  if (!tre) return batDauLuu(cau);
  window.clearTimeout(cau.henLuu);
  cau.henLuu = window.setTimeout(() => batDauLuu(cau), tre);
  capNhatTrangThai();
}


function capNhatCau(cau, khoa) {
  const xemLai = de.daNop || loiGiai || daHetHan();
  const dapAn = loiGiai?.[cau.ma]?.dapAn;
  const maChon = xemLai || cau.xungDot ? luaChon.get(cau.ma) : cau.chon?.ma;
  if (cau.oGo) {
    cau.oGo.disabled = khoa || cau.xungDot;
    if (!cau.dangGhepChu && cau.oGo.value !== (maChon ?? '')) cau.oGo.value = maChon ?? '';
  }
  for (const { o, nhan, nhanXemLai } of cau.cacO) {
    const daChon = o.value === maChon;
    const dung = o.value === dapAn;
    o.disabled = khoa || cau.xungDot;
    o.checked = daChon;
    nhan.dataset.kieu = dung ? 'dung' : daChon ? (dapAn ? 'sai' : 'chon') : '';
    nhanXemLai.textContent = !xemLai ? '' : dung
      ? (daChon ? '✓ Em chọn – đúng' : '✓ Đáp án đúng')
      : (daChon ? (dapAn ? '✗ Em chọn – sai' : '✓ Em chọn') : '');
    nhanXemLai.hidden = !nhanXemLai.textContent;
  }
  const loi = cau.loiLuu;
  cau.trangThaiLuu.textContent = xemLai ? (maChon?.trim() ? '' : 'Em chưa chọn')
    : cau.xungDot ? 'Đáp án đã lưu trên thiết bị khác hoặc phiên trước. Em muốn giữ đáp án nào?'
    : cau.thongBaoLuu || (cau.dangLuu || cau.henLuu ? 'Đang lưu…'
      : loi ? 'Chưa lưu được' : maChon?.trim() ? 'Đã lưu' : '');
  cau.thuLuu.hidden = !loi || khoa || cau.xungDot || Boolean(cau.dangLuu || cau.henLuu);
  const hienXungDot = cau.xungDot && !xemLai;
  cau.banNhap.hidden = cau.giuDaLuu.hidden = cau.dungBanNhap.hidden = !hienXungDot;
  cau.giuDaLuu.disabled = cau.dungBanNhap.disabled = khoa;
  cau.banNhap.textContent = hienXungDot ? 'Bản nháp · ' + (cau.chon.ma || '(bỏ trống)') : '';
}

function batDauLuu(cau, thuLai = true) {
  if (cau.xungDot) return;
  window.clearTimeout(cau.henLuu);
  cau.henLuu = null;
  if (!cau.dangLuu) {
    cau.loiLuu = false;
    cau.thongBaoLuu = '';
    cau.dangLuu = guiLuotLuu(cau, thuLai).finally(() => {
      cau.dangLuu = null;
      capNhatTrangThai();
    });
  }
  capNhatTrangThai();
}

async function guiLuotLuu(cau, thuLai) {
  let luaChonGui;
  do {
    luaChonGui = cau.chon;
    let daLuu = false;
    let thuLaiMang = thuLai;
    while (cau.chon === luaChonGui && !daHetHan()) {
      try {
        const { xungDot, phienLuu, daLuu: daLuuMayChu } = await goiApi('luu', { post: {
          ma: cau.ma, chon: luaChonGui.ma, soGiay: luaChonGui.soGiay, phienLuu: luaChonGui.phienGoc,
        } });
        if (!Number.isSafeInteger(phienLuu) || phienLuu < 0) throw new Error(LOI_CHUNG);
        cau.phienLuu = phienLuu;
        if (xungDot) {
          if (daLuuMayChu === null) luaChon.delete(cau.ma);
          else if (giaTriHopLe_(cau.dang, daLuuMayChu)) luaChon.set(cau.ma, daLuuMayChu);
          else throw new Error(LOI_CHUNG);
          if (cau.chon.ma === daLuuMayChu) {
            nhoTam_(cau, null);
            cau.loiLuu = false;
          } else {
            cau.xungDot = true;
            cau.loiLuu = true;
          }
          return;
        }
        luaChon.set(cau.ma, luaChonGui.ma);
        if (cau.chon === luaChonGui) nhoTam_(cau, null);
        else {
          // Chỉ tiến phiên của lựa chọn kế tiếp khi chính lượt này đã ghi thành công.
          cau.chon.phienGoc = phienLuu;
          nhoTam_(cau, cau.chon);
        }
        performance.measure('lambai:chon-da-luu:' + cau.ma,
          { start: luaChonGui.lucChon, end: performance.now() });
        daLuu = true;
        break;
      } catch (loi) {
        if (loi.message === LOI_CHAM) {
          cau.thongBaoLuu = LOI_CHAM;
          break;
        }
        if (!thuLaiMang) break;
        thuLaiMang = false;
        await new Promise(xong => window.setTimeout(xong, 400));
      }
    }
    cau.loiLuu = !daLuu;
  } while (cau.chon !== luaChonGui);
}

form.addEventListener('submit', async (suKien) => {
  suKien.preventDefault();
  if (!de || dangNop || de.daNop || daHetHan()) return;
  const cacCau = [...trangThaiCau.values()];
  const conLai = cacCau.filter(cau => !daChon_(cau)).map(cau => cau.soThuTu);
  const loiHoi = conLai.length
    ? 'Còn ' + conLai.length + ' câu chưa chọn: ' + conLai.join(', ') + '. Em có muốn nộp bài?'
    : 'Sau khi nộp, em sẽ không thể đổi lựa chọn. Em có muốn nộp bài?';
  if (!window.confirm(loiHoi)) return;
  const lucNop = performance.now();

  dangNop = true;
  for (const cau of cacCau) {
    if (cau.henLuu) batDauLuu(cau);
  }
  trangThai.textContent = 'Đang chờ lưu lựa chọn…';
  capNhatTrangThai();
  try {
    await Promise.all(cacCau.map(cau => cau.dangLuu));
    if (cacCau.some(cau => cau.loiLuu)) {
      trangThai.textContent = 'Bài chưa nộp. Hãy xử lý những câu chưa lưu hoặc có hai đáp án.';
      return;
    }
    if (daHetHan()) {
      trangThai.textContent = 'Bài chưa nộp vì đã hết hạn.';
      return;
    }
    trangThai.textContent = 'Đang nộp…';
    const ketQua = await goiApi('nop', { post: {} });
    if (ketQua.daNop !== true) throw new Error(LOI_CHUNG);
    de.daNop = true;
    trangThai.textContent = 'Đã nộp bài.';
  } catch (loi) {
    trangThai.textContent = loi.message === LOI_CHAM ? LOI_CHAM : LOI_CHUNG;
  } finally {
    dangNop = false;
    capNhatTrangThai();
    performance.measure('lambai:bam-nop-ket-thuc', { start: lucNop, end: performance.now() });
  }
});

xemGiai.addEventListener('click', async () => {
  xemGiai.disabled = true;
  trangThaiGiai.textContent = 'Đang tải…';
  try {
    const { giai, loiNghe, traLoi } = await goiApi('giai');
    if (!traLoi || typeof traLoi !== 'object') throw new Error(LOI_CHUNG);
    luaChon = new Map(de.cau.filter(cau => giaTriHopLe_(cau.dang, traLoi[cau.ma]))
      .map(cau => [cau.ma, traLoi[cau.ma]]));
    let soDung = 0;
    let choCham = 0;
    for (const { ma, dang, nghe } of de.cau) {
      const { dapAn, giaiThich } = giai[ma];
      const muc = trangThaiCau.get(ma).giai;
      if (dang === 'GO') {
        choCham += 1;
        muc.append(taoThe('strong', 'Chờ chấm'));
      } else {
        if (luaChon.get(ma) === dapAn) soDung += 1;
      }
      if (giaiThich) muc.append(taoThe('p', giaiThich));
      const loi = nghe && loiNghe?.[nghe];
      if (loi && (loi.hangul || loi.nghiaVi)) {
        muc.append(taoThe('strong', 'Lời đoạn nghe'));
        for (const [ten, text] of [['Hangul', loi.hangul], ['Nghĩa', loi.nghiaVi]]) {
          if (text) muc.append(taoThe('p', ten + ' · ' + text));
        }
      }
      muc.hidden = !muc.children.length;
    }
    diemGiai.textContent = 'Đúng ' + soDung + '/' + de.cau.length + ' câu' +
      (choCham ? ' · ' + choCham + ' câu gõ chữ chờ chấm' : '');
    diemGiai.hidden = false;
    loiGiai = giai;
    capNhatTrangThai();
    xemGiai.hidden = true;
    trangThaiGiai.textContent = '';
  } catch (loi) {
    trangThaiGiai.textContent = loi.message === LOI_CHAM ? LOI_CHAM : LOI_CHUNG;
    xemGiai.textContent = 'Thử lại';
  } finally {
    xemGiai.disabled = false;
  }
});

window.addEventListener('pageshow', (suKien) => {
  if (suKien.persisted && coLienKet) window.location.reload();
});
taiLai.addEventListener('click', () => window.location.reload());

async function moDe() {
  if (!coLienKet) {
    trangThai.textContent = LOI_CHUNG;
    return;
  }

  trangThai.textContent = 'Đang tải đề…';
  const lucMoDe = performance.now();
  try {
    const ketQua = await goiApi('de');
    if (ketQua.phienBanApi !== '4.2') throw new Error(LOI_CHUNG);
    de = ketQua.de;
    if (!de) {
      trangThai.textContent = 'Chưa có bài mới.';
      return;
    }
    hetHanLuc = Date.parse(de.hanNop);
    if (de.ngonNgu !== lop.ngonNgu || !Number.isFinite(hetHanLuc) ||
        !Array.isArray(de.cau) || de.cau.length < MIN_CAU || de.cau.length > MAX_CAU || !de.phien || !de.maPhien) {
      throw new Error(LOI_CHUNG);
    }
    luaChon = new Map(de.cau.filter(cau => giaTriHopLe_(cau.dang, de.traLoi[cau.ma]))
      .map(cau => [cau.ma, de.traLoi[cau.ma]]));

    const ten = document.getElementById('ten-lop');
    ten.textContent = de.tenLop;
    document.title = de.tenLop + ' · Làm bài';
    ten.hidden = false;
    const han = document.getElementById('han-nop');
    han.textContent = 'Hạn nộp ' + new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
    }).format(hetHanLuc) + ' (giờ Việt Nam)';
    han.hidden = false;
    de.cau.forEach(hienCau);
    capNhatTrangThai();
    henCapNhatHan();

    batDauLuc = performance.now();
    trangThai.textContent = de.daNop ? 'Đã nộp bài.' : '';
    form.hidden = false;
    document.getElementById('phien-ban').textContent = 'v' + PHIEN_BAN;
    performance.measure('lambai:hien-de', { start: lucMoDe, end: performance.now() });
    for (const taiNghe of cacDoanNghe) taiNghe();
    for (const cau of trangThaiCau.values()) khoiPhucTam_(cau);
  } catch (loi) {
    trangThai.textContent = loi.message === LOI_CHAM ? LOI_CHAM : LOI_CHUNG;
    taiLai.hidden = false;
  }
}

void moDe();
