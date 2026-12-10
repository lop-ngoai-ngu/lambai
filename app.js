'use strict';

const LOI_CHUNG = 'Không thể xử lý yêu cầu. Vui lòng kiểm tra liên kết hoặc thử lại.';
const KHUON_API = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
const PHUONG_AN = ['A', 'B', 'C', 'D'];
const DOI_TOI_DA = 20_000;

const trangThai = document.getElementById('trang-thai');
const taiLai = document.getElementById('tai-lai');
const form = document.getElementById('bai-lam');
const danhSachCau = document.getElementById('danh-sach-cau');
const tienDo = document.getElementById('tien-do');
const nopBai = document.getElementById('nop-bai');
const khuGiai = document.getElementById('khu-giai');
const xemGiai = document.getElementById('xem-giai');
const trangThaiGiai = document.getElementById('trang-thai-giai');
const danhSachGiai = document.getElementById('danh-sach-giai');

const thamSo = new URLSearchParams(window.location.search);
const maLop = thamSo.get('l');
const khoaBai = thamSo.get('k');
const coKhoa = (bang, khoa) => Object.prototype.hasOwnProperty.call(bang, khoa);
const lop = coKhoa(CAU_HINH_LOP, maLop) ? CAU_HINH_LOP[maLop] : null;
const hoSo = lop && coKhoa(HO_SO_NGON_NGU, lop.ngonNgu) ? HO_SO_NGON_NGU[lop.ngonNgu] : null;
const coLienKet = thamSo.getAll('l').length === 1 && thamSo.getAll('k').length === 1 &&
  hoSo && KHUON_API.test(lop.api) && /^[A-Za-z0-9]{12}$/.test(khoaBai ?? '');

let de;
let luaChon;
let hetHanLuc;
let dangNop = false;
let batDauLuc;
let loiGiai;
let hangNghe = Promise.resolve();
const cacDoanNghe = [];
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

  if (post) {
    tuyChon.method = 'POST';
    tuyChon.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
    tuyChon.body = JSON.stringify({ a, k: khoaBai, ...post });
  } else {
    url.search = new URLSearchParams({ a, k: khoaBai, ...get });
  }

  try {
    const phanHoi = await fetch(url, tuyChon);
    if (!phanHoi.ok) throw new Error(LOI_CHUNG);
    const duLieu = await phanHoi.json();
    if (duLieu?.ok !== true) throw new Error(LOI_CHUNG);
    return duLieu;
  } finally {
    window.clearTimeout(henGio);
  }
}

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
    !cau.dangLuu && !cau.loiLuu && luaChon.get(cau.ma) === cau.chon?.ma && luaChon.has(cau.ma)).length;
  tienDo.textContent = daLuu + '/' + de.cau.length + ' câu đã lưu' +
    (hetHan ? ' · Đã hết hạn' : '');
}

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
  let blobUrl;

  function loiNghe() {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      blobUrl = undefined;
      audio.removeAttribute('src');
    }
    audio.hidden = true;
    thongBao.textContent = 'Không tải được đoạn nghe. Vui lòng thử lại.';
    nut.hidden = false;
  }

  audio.addEventListener('error', () => {
    if (blobUrl) loiNghe();
  });

  async function taiNghe() {
    try {
      const { b64, mime } = await goiApi('nghe', { get: { ma } });
      if (mime !== 'audio/mpeg' || typeof b64 !== 'string' || !b64) throw new Error(LOI_CHUNG);
      const bytes = Uint8Array.from(atob(b64), kyTu => kyTu.charCodeAt(0));
      blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
      audio.src = blobUrl;
      audio.hidden = false;
      thongBao.textContent = 'Đã tải. Bấm phát để nghe.';
    } catch {
      loiNghe();
    } finally {
      nut.disabled = false;
    }
  }

  function xepLichTai() {
    nut.hidden = true;
    nut.disabled = true;
    thongBao.textContent = 'Đang tải đoạn nghe…';
    hangNghe = hangNghe.then(taiNghe);
    return hangNghe;
  }

  nut.addEventListener('click', xepLichTai);
  cacDoanNghe.push(xepLichTai);
  vung.append(nut, audio, thongBao);
  return vung;
}

function hienCau(cau, i) {
  const nhom = taoThe('fieldset');
  nhom.className = 'cau-hoi';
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
  duoiCau.append(trangThaiLuu, thuLuu);
  const trangThai = {
    ma: cau.ma, cacO: [], trangThaiLuu, thuLuu,
    chon: daLuu ? { ma: daLuu, soGiay: 0 } : null,
    dangLuu: null, loiLuu: false,
  };
  thuLuu.addEventListener('click', () => {
    if (!dangNop && !de.daNop && !daHetHan()) batDauLuu(trangThai);
  });

  nhom.append(tieuDe, dan);
  if (cau.nghe) nhom.append(taoNghe(cau.nghe));

  for (const ma of PHUONG_AN) {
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
      trangThai.chon = { ma, soGiay: Math.floor((performance.now() - batDauLuc) / 1000) };
      batDauLuu(trangThai);
    });
    const chu = taoThe('span', cau.pa[ma]);
    chu.lang = hoSo.lang;
    const noiDung = taoThe('span');
    const nhanXemLai = taoThe('span');
    nhanXemLai.className = 'nhan-xem-lai';
    noiDung.append(chu, nhanXemLai);
    nhan.append(o, taoThe('strong', ma), noiDung);
    trangThai.cacO.push({ o, nhan, nhanXemLai });
    nhom.append(nhan);
  }

  nhom.append(duoiCau);
  trangThaiCau.set(cau.ma, trangThai);
  danhSachCau.append(nhom);
}

function capNhatCau(cau, khoa) {
  const xemLai = de.daNop || loiGiai;
  const dapAn = loiGiai?.[cau.ma]?.dapAn;
  const maChon = xemLai ? luaChon.get(cau.ma) : cau.chon?.ma;
  for (const { o, nhan, nhanXemLai } of cau.cacO) {
    const daChon = o.value === maChon;
    const dung = o.value === dapAn;
    o.disabled = khoa;
    o.checked = daChon;
    nhan.dataset.kieu = dung ? 'dung' : daChon ? (dapAn ? 'sai' : 'chon') : '';
    nhanXemLai.textContent = !xemLai ? '' : dung
      ? (daChon ? '✓ Em chọn – đúng' : '✓ Đáp án đúng')
      : (daChon ? (dapAn ? 'Em chọn' : '✓ Em chọn') : '');
    nhanXemLai.hidden = !nhanXemLai.textContent;
  }
  const loi = cau.loiLuu;
  cau.trangThaiLuu.textContent = xemLai ? (maChon ? '' : 'Em chưa chọn')
    : cau.dangLuu ? 'Đang lưu…' : loi ? 'Chưa lưu được' : maChon ? 'Đã lưu' : '';
  cau.thuLuu.hidden = !loi || khoa || Boolean(cau.dangLuu);
}

function batDauLuu(cau) {
  if (!cau.dangLuu) {
    cau.loiLuu = false;
    cau.dangLuu = guiLuotLuu(cau).finally(() => {
      cau.dangLuu = null;
      capNhatTrangThai();
    });
  }
  capNhatTrangThai();
}

async function guiLuotLuu(cau) {
  let luaChonGui;
  do {
    luaChonGui = cau.chon;
    const post = { ma: cau.ma, chon: luaChonGui.ma, soGiay: luaChonGui.soGiay };
    let daLuu = false;
    for (let lan = 0; lan < 2 && cau.chon === luaChonGui && !daHetHan(); lan += 1) {
      if (lan === 1) await new Promise(xong => window.setTimeout(xong, 400));
      if (cau.chon !== luaChonGui || daHetHan()) break;
      try {
        await goiApi('luu', { post });
        luaChon.set(cau.ma, post.chon);
        daLuu = true;
        break;
      } catch {
        // Lượt kế tiếp thử lại lựa chọn này nếu em chưa đổi.
      }
    }
    cau.loiLuu = !daLuu;
  } while (cau.chon !== luaChonGui);
}

form.addEventListener('submit', async (suKien) => {
  suKien.preventDefault();
  if (!de || dangNop || de.daNop || daHetHan()) return;
  const cacCau = [...trangThaiCau.values()];
  const conLai = cacCau.filter(cau => !cau.chon).length;
  const loiHoi = conLai
    ? 'Còn ' + conLai + ' câu chưa chọn. Em có muốn nộp bài?'
    : 'Sau khi nộp, em sẽ không thể đổi lựa chọn. Em có muốn nộp bài?';
  if (!window.confirm(loiHoi)) return;

  dangNop = true;
  trangThai.textContent = 'Đang chờ lưu lựa chọn…';
  capNhatTrangThai();
  try {
    await Promise.all(cacCau.map(cau => cau.dangLuu));
    if (cacCau.some(cau => cau.loiLuu)) {
      trangThai.textContent = 'Bài chưa nộp. Hãy thử lưu lại những câu báo lỗi.';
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
  } catch {
    trangThai.textContent = LOI_CHUNG;
  } finally {
    dangNop = false;
    capNhatTrangThai();
  }
});

xemGiai.addEventListener('click', async () => {
  xemGiai.disabled = true;
  trangThaiGiai.textContent = 'Đang tải…';
  try {
    const { giai } = await goiApi('giai');
    const muc = de.cau.map(({ ma }) => {
      const { dapAn, giaiThich } = giai[ma];
      const dong = taoThe('li');
      dong.append(taoThe('strong', 'Đáp án ' + dapAn));
      if (giaiThich) dong.append(taoThe('p', giaiThich));
      return dong;
    });
    danhSachGiai.replaceChildren(...muc);
    loiGiai = giai;
    capNhatTrangThai();
    danhSachGiai.hidden = false;
    xemGiai.hidden = true;
    trangThaiGiai.textContent = '';
  } catch {
    trangThaiGiai.textContent = LOI_CHUNG;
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
  try {
    const ketQua = await goiApi('de');
    de = ketQua.de;
    hetHanLuc = Date.parse(de.hanNop);
    if (de.ngonNgu !== lop.ngonNgu || !Number.isFinite(hetHanLuc)) throw new Error(LOI_CHUNG);
    luaChon = new Map(de.cau.filter(cau => PHUONG_AN.includes(de.traLoi[cau.ma]))
      .map(cau => [cau.ma, de.traLoi[cau.ma]]));

    const ten = document.getElementById('ten-lop');
    ten.textContent = de.tenLop || lop.ten;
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
    for (const taiNghe of cacDoanNghe) taiNghe();
  } catch {
    trangThai.textContent = LOI_CHUNG;
    taiLai.hidden = false;
  }
}

void moDe();
