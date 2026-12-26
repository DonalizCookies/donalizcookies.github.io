/* Dona Liz · regras do site atual (31d01f0), com as mesmas contas e validações.
   O desenho das telas saiu daqui e está em telas.js. Mudanças: erro aponta o campo, cupom de item tem botão
   para colocar na caixa, e os textos da conta e do aceite citam os cupons. */

/* ---------- Pix copia e cola (BR Code estático do Banco Central) + QR Code ---------- */
const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();
// encurta "GUSTAVO DE QUEIROZ FIGUEIREDO" -> "GUSTAVO DE Q FIGUEIREDO" até caber
function encurtar(txt, max, abreviaPrimeira) {
  let w = semAcento(txt).toUpperCase().split(' ').filter(Boolean); const part = ['DE', 'DA', 'DO', 'DOS', 'DAS', 'E'];
  const len = () => w.join(' ').length;
  for (let i = w.length - 2; i >= (abreviaPrimeira ? 0 : 1) && len() > max; i--) if (!part.includes(w[i]) && w[i].length > 1) w[i] = w[i][0];
  if (len() > max) w = w.filter((x, i) => i === 0 || i === w.length - 1 || !part.includes(x));
  return w.join(' ').slice(0, max).trim();
}
const emv = (id, v) => id + String(v.length).padStart(2, '0') + v;
function crc16(s) { let c = 0xFFFF; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); }
function pixPayload({ chave, nome, cidade, valor, txid }) {
  const k = semAcento(chave); const tx = (semAcento(txid).replace(/[^A-Za-z0-9]/g, '').slice(0, 25)) || '***';
  let p = emv('00', '01') + emv('26', emv('00', 'br.gov.bcb.pix') + emv('01', k)) + emv('52', '0000') + emv('53', '986')
    + (valor > 0 ? emv('54', (Math.round(valor * 100) / 100).toFixed(2)) : '') + emv('58', 'BR') + emv('59', encurtar(nome, 25)) + emv('60', encurtar(cidade, 15, true)) + emv('62', emv('05', tx)) + '6304';
  return p + crc16(p);
}
/* QR Code (modo byte, correção M, versões 1–10) */
const QR = (() => {
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCw = v => Math.floor(raw(v) / 8) - ECC[v] * BLK[v];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; };
  const divisor = d => { const r = new Array(d).fill(0); r[d - 1] = 1; let root = 1; for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) { r[j] = mul(r[j], root); if (j + 1 < d) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; };
  const resto = (data, dv) => { const r = new Array(dv.length).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); dv.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; };
  function encode(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1; for (; v <= 10; v++) if (4 + (v <= 9 ? 8 : 16) + bytes.length * 8 <= dataCw(v) * 8) break;
    if (v > 10) throw new Error('texto grande demais para o QR');
    const bits = []; const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v <= 9 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const cap = dataCw(v) * 8; put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // blocos + correção de erros, intercalados
    const nb = BLK[v], el = ECC[v], rc = Math.floor(raw(v) / 8), nShort = nb - rc % nb, shortLen = Math.floor(rc / nb), dv = divisor(el);
    const blocks = []; for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += d.length; const e = resto(d, dv); if (i < nShort) d.push(0); blocks.push(d.concat(e)); }
    const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= nShort) cw.push(b[i]); });
    const n = v * 4 + 17; const M = Array.from({ length: n }, () => new Array(n).fill(false)); const F = Array.from({ length: n }, () => new Array(n).fill(false));
    const set = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < n && yy >= 0 && yy < n) set(xx, yy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    if (v >= 2) { const na = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, pos = [6]; for (let p = n - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
      pos.forEach((a, i) => pos.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
    const formato = mask => { const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = ((d << 10) | r) ^ 0x5412; const g = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, true); };
    formato(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) === 1, a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bit); set(c, a, bit); } }
    let i = 0; for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert; if (!F[y][x] && i < cw.length * 8) { M[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
    const regra = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const aplica = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && regra[m](x, y)) M[y][x] = !M[y][x]; };
    const penal = () => { let p = 0, dark = 0;
      for (let y = 0; y < n; y++) for (const lin of [0, 1]) { let run = 0, cor = null; for (let x = 0; x < n; x++) { const c = lin ? M[x][y] : M[y][x]; if (c === cor) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { cor = c; run = 1; } } }
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      M.forEach(r => r.forEach(c => { if (c) dark++; })); p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; return p; };
    let best = 0, bp = Infinity; for (let m = 0; m < 8; m++) { aplica(m); formato(m); const p = penal(); if (p < bp) { bp = p; best = m; } aplica(m); }
    aplica(best); formato(best); return M;
  }
  function svg(text, cor = '#140a05') { const M = encode(text), n = M.length, q = 4; let d = '';
    M.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + q} ${y + q}h1v1h-1z`; }));
    return `<svg class="qr3" viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges" role="img" aria-label="QR Code do Pix"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="${cor}"/></svg>`; }
  return { encode, svg };
})();

/* =========================================================
   Dona Liz · App de pedidos do cliente
   Lê o cardápio publicado pelo painel (publico/loja) e envia o
   pedido para a coleção "pedidos" com status "novo".
   ========================================================= */
const BRAND = { cookie: 'img/cookie-topo.webp', hero: 'img/cookie-topo.webp' };
const $ = (s, el = document) => el.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const fmt = v => BRL.format(+v || 0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const digits = s => String(s || '').replace(/\D/g, '');
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const isoOf = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const todayISO = () => isoOf(new Date());
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoOf(d); };
const dow = iso => new Date(iso + 'T12:00').getDay();
const fmtDate = iso => iso ? iso.split('-').reverse().join('/') : '—';
const ddmm = iso => fmtDate(iso).slice(0, 5);
const wdLong = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long' });
const wdShort = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
const plural = (n, s, p) => `${n} ${n === 1 ? s : (p || s + 's')}`;
const pad = n => String(n || 0).padStart(4, '0');
const round2 = v => Math.round(v * 100) / 100;
const REDUZ = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
const ICON = {
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>', list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9 9.5c.3 2 1.8 3.8 4 4.6l1-1 2 .8-.4 1.6c-3.3.2-7-3.3-7-6.8L10 8.3l.9 1.9z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', gift: '<rect x="3" y="8" width="18" height="13" rx="1.5"/><path d="M3 12h18M12 8v13"/><path d="M12 8C10.5 4 6.5 4 7 6.5S12 8 12 8zm0 0c1.5-4 5.5-4 5-1.5S12 8 12 8z"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  store: '<path d="M4 10v10h16V10"/><path d="M3 6l2-3h14l2 3v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'
};
ICON.cal = '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>';
ICON.pix = '<path d="M12 3 21 12 12 21 3 12Z"/><path d="m8.5 12 3.5 3.5L15.5 12 12 8.5Z"/>';
ICON.cash = '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>';
ICON.clock = '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>';
ICON.cookie = '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9" r=".9"/><circle cx="15" cy="9.5" r=".9"/><circle cx="9.5" cy="15" r=".9"/><circle cx="15" cy="15" r=".9"/><circle cx="12" cy="12" r=".6"/>';
const ic = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- estado ---------- */
const LS = 'donaliz-cliente-v1';
const C = { gaveta: {}, gavCup: {}, secao: 'sabores', fotos: {}, loja: null, carregou: false, uid: null, anon: null, email: '', conta: null, contaPronta: false, pedidos: {}, tela: 'cardapio', envioId: null, enviando: false, ultimo: null, erroLoja: '' };
let cart = { s: {}, c: [] }, dados = { nome: '', telefone: '', endereco: '', bairro: '' };
let ck = { tipo: 'retirada', data: null, faixa: null, pagamento: 'pix', obs: '', bairroOutro: false };
try { const j = JSON.parse(localStorage.getItem(LS) || '{}'); if (j.cart) cart = j.cart; if (j.dados) dados = { ...dados, ...j.dados }; } catch (e) { }
function salvar() { try { localStorage.setItem(LS, JSON.stringify({ cart, dados })); } catch (e) { } }

/* ---------- regras da semana ---------- */
const hojeDow = () => new Date().getDay();
const temDesconto = () => [1, 2].includes(hojeDow());          // segunda e terça: 5% nos produtos
const combosLiberados = () => ![1, 2].includes(hojeDow());      // combos a partir de quarta
/* retirada no mesmo dia: vale enquanto a faixa de hoje ainda não acabou (com 30 min de folga) */
const MARGEM_HOJE = 0.5;
const fimFaixa = f => { const m = String(f || '').match(/(\d{1,2})(?:h|:)?(\d{2})?\s*(?:–|—|-|às|a|até)\s*(\d{1,2})(?:h|:)?(\d{2})?/i); return m ? +m[3] + (+(m[4] || 0)) / 60 : null; };
const horaAgora = () => { const a = new Date(); return a.getHours() + a.getMinutes() / 60; };
const faixaAbertaHoje = f => { const fim = fimFaixa(f); return fim !== null && horaAgora() <= fim - MARGEM_HOJE; };
const ehHoje = d => d === todayISO();
function faixasBrutas(d) { if (!d) return []; if (natalCarrinho()) return natalFaixas(d); return ((ck.tipo === 'retirada' ? C.loja.retirada : C.loja.entrega) || {})[dow(d)] || []; }
/* ---------- Natal: pedidos até 18/12, só retirada de 21 a 23/12 (o app pode mudar as datas) ---------- */
const NATAL_PAD = { pedidosAte: '12-18', retiradaDe: '12-21', retiradaAte: '12-23' };
const natalOnCedo = () => !!(C.loja && C.loja.natal && C.loja.natal.ativo);
function natalRegra() {
  const n = (C.loja && C.loja.natal) || {}, ano = new Date().getFullYear();
  const d = k => /^\d{4}-\d{2}-\d{2}$/.test(n[k] || '') ? n[k] : ano + '-' + NATAL_PAD[k];
  return { ate: d('pedidosAte'), de: d('retiradaDe'), fim: d('retiradaAte'), horarios: Array.isArray(n.horarios) ? n.horarios.filter(Boolean) : [] };
}
const natalEncerrado = () => natalOnCedo() && todayISO() > natalRegra().ate;
/* modo férias: ligado e desligado pelo app (Ajustes > Férias) */
const feriasOn = () => !!(C.loja && C.loja.ferias && C.loja.ferias.ativo);
const podePedir = () => !!(C.loja && C.loja.aberto) && !feriasOn();
/* item de Natal: depois do prazo não dá mais para adicionar; os itens normais seguem como sempre */
const podeItem = x => podePedir() && !(x && x.natal && natalEncerrado());
function natalCarrinho() {
  if (!natalOnCedo()) return false;
  const nat = id => !!(sabPub(id) || {}).natal;
  if (Object.keys(cart.s).some(nat) || (cart.b && nat(cart.b))) return true;
  return cart.c.some(l => { const c = comboPub(l.comboId); return c && (c.natal || Object.keys(l.escolha || {}).some(nat)); });
}
const ddmmISO = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const natalAviso = () => { const r = natalRegra(); return natalEncerrado() ? `Cardápio de Natal encerrado · retirada de ${ddmmISO(r.de)} a ${ddmmISO(r.fim)}` : `Cardápio de Natal: pedidos até ${ddmmISO(r.ate)}, retirada de ${ddmmISO(r.de)} a ${ddmmISO(r.fim)}`; };
function natalFaixas(d) {
  const r = natalRegra(); if (r.horarios.length) return r.horarios;
  const L = C.loja || {}; const proprio = (L.retirada || {})[dow(d)] || [];
  if (proprio.length) return proprio;
  const todas = []; [0, 1, 2, 3, 4, 5, 6].forEach(k => ((L.retirada || {})[k] || []).forEach(f => { if (!todas.includes(f)) todas.push(f); }));
  return todas;
}
/* "Retiradas de quinta a sábado · entregas sex e sáb", montado com os dias liberados no app */
const DIA_C = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], DIA_L = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function listaDias(m) {
  const ds = [1, 2, 3, 4, 5, 6, 0].filter(k => ((m || {})[k] || []).length);
  if (!ds.length) return '';
  const seq = ds.every((k, i) => !i || k === (ds[i - 1] + 1) % 7);
  if (ds.length >= 3 && seq) return `de ${DIA_L[ds[0]]} a ${DIA_L[ds[ds.length - 1]]}`;
  if (ds.length === 1) return `${ds[0] === 0 || ds[0] === 6 ? 'no' : 'na'} ${DIA_L[ds[0]]}`;
  return ds.map(k => DIA_C[k]).join(', ').replace(/, ([^,]*)$/, ' e $1');
}
function textoDias() {
  const L = C.loja || {}, r = listaDias(L.retirada), e = listaDias(L.entrega);
  if (r && r === e) return `Entregas e retiradas ${r}`;
  return [r && `Retiradas ${r}`, e && `entregas ${e}`].filter(Boolean).join(' · ').replace(/^e/, 'E') || 'Pedidos com um dia de antecedência';
}
function datasDisponiveis() {
  const L = C.loja; if (!L) return [];
  if (natalCarrinho()) {
    if (natalEncerrado()) return [];
    const r = natalRegra(), out = []; const agora = new Date(); const corte = agora.getHours() < 18 || (agora.getHours() === 18 && agora.getMinutes() === 0);
    const min = addDays(todayISO(), corte ? 1 : 2);
    for (let d = r.de, i = 0; d <= r.fim && i < 14; d = addDays(d, 1), i++) if (d >= min && !(L.fechadas || []).includes(d)) out.push(d);
    return out;
  }
  const agora = new Date(); const corte = agora.getHours() < 18 || (agora.getHours() === 18 && agora.getMinutes() === 0);
  const out = []; const hoje = todayISO();
  /* regra da loja: nada de pedir e receber no mesmo dia; retirada e entrega só a partir do dia seguinte */
  let d = addDays(hoje, corte ? 1 : 2);
  for (let i = 0; i < 21 && out.length < 6; i++, d = addDays(d, 1)) {
    const k = dow(d); if ((L.fechadas || []).includes(d)) continue;   /* os dias liberados vêm do app (dia sem horário = fechado) */
    const ret = (L.retirada || {})[k] || [], ent = (L.entrega || {})[k] || [];
    if ((ck.tipo === 'retirada' ? ret : ent).length) out.push(d);
  }
  return out;
}
const faixasDe = d => { const fx = faixasBrutas(d); return ehHoje(d) && ck.tipo === 'retirada' ? fx.filter(faixaAbertaHoje) : fx; };

/* ---------- carrinho ---------- */
const sabPub = id => (C.loja && C.loja.sabores || []).find(s => s.id === id);
const comboPub = id => (C.loja && C.loja.combos || []).find(c => c.id === id);
function usoPorSabor() {
  const m = {}; for (const [id, q] of Object.entries(cart.s)) m[id] = (m[id] || 0) + q;
  if (cart.b) m[cart.b] = (m[cart.b] || 0) + 1;
  if (cart.cup && cart.cup.d && cart.cup.d.tipo === 'cookie' && cupomValeCookies()) for (const [id, q] of Object.entries(cookiesCupom())) m[id] = (m[id] || 0) + q;
  for (const l of cart.c) { const c = comboPub(l.comboId); if (!c) continue; if (c.tipo === 'livre') for (const [id, q] of Object.entries(l.escolha || {})) m[id] = (m[id] || 0) + q; else for (const i of c.itens) m[i.saborId] = (m[i.saborId] || 0) + i.qtd * l.qtd; }
  return m;
}
function limparCarrinho() {
  // remove o que saiu do cardápio ou passou do disponível
  if (!C.loja) return; let mudou = false; let ajustou = false;
  /* presente de aniversário: sai do carrinho se o sabor acabou ou se o presente não está mais liberado */
  if (cart.b && (!sabPub(cart.b) || sabPub(cart.b).max <= 0 || (C.contaPronta && !situacaoBrinde().ok))) { cart.b = null; mudou = true; }
  if (natalEncerrado()) { const nat = id => !!(sabPub(id) || {}).natal; for (const id of Object.keys(cart.s)) if (nat(id)) { delete cart.s[id]; mudou = true; } if (cart.b && nat(cart.b)) { cart.b = null; mudou = true; } const a = cart.c.length; cart.c = cart.c.filter(l => { const c = comboPub(l.comboId); return !(c && (c.natal || Object.keys(l.escolha || {}).some(nat))); }); if (cart.c.length !== a) mudou = true; }
  for (const id of Object.keys(cart.s)) { const s = sabPub(id); if (!s || !cart.s[id]) { delete cart.s[id]; mudou = true; } else if (cart.s[id] > s.max) { cart.s[id] = s.max; mudou = true; ajustou = true; if (!s.max) delete cart.s[id]; } }
  const antes = cart.c.length; cart.c = cart.c.filter(l => { const c = comboPub(l.comboId); return c && combosLiberados(); }); if (cart.c.length !== antes) mudou = true;
  // somando avulsos + combos, nada pode passar do estoque: tira primeiro dos avulsos, depois dos combos
  for (let volta = 0; volta < 50; volta++) {
    const uso = usoPorSabor(); const id = Object.keys(uso).find(k => uso[k] > ((sabPub(k) || {}).max || 0)); if (!id) break;
    ajustou = true; mudou = true;
    if (cart.s[id]) { cart.s[id] = Math.max(0, cart.s[id] - (uso[id] - sabPub(id).max)); if (!cart.s[id]) delete cart.s[id]; continue; }
    const i = cart.c.findIndex(l => { const c = comboPub(l.comboId); return c && (c.tipo === 'livre' ? (l.escolha || {})[id] : (c.itens || []).some(x => x.saborId === id)); });
    if (i < 0) break; const l = cart.c[i]; if (l.qtd > 1) l.qtd--; else cart.c.splice(i, 1);
  }
  if (mudou) salvar();
  if (ajustou) toast('Alguns cookies acabaram e ajustamos sua caixa ao estoque.');
}
const TETO_PUB = 30;
const qtdTxt = n => n >= TETO_PUB ? `${TETO_PUB}+` : String(n);
function dispHtml(s, resta, noCarrinho) {
  if (s.max <= 0) return '<span class="disp3 zero">Esgotado</span>';
  if (resta <= 0) return '<span class="disp3 cheio">Todos na sua caixa</span>';
  const n = noCarrinho ? resta : s.max;
  /* só avisa quando está acabando: número alto não ajuda a decidir */
  if (n > 5) return '';
  return `<span class="disp3 low">${n === 1 ? (noCarrinho ? 'Resta só 1' : 'Último!') : noCarrinho ? `Restam só ${n}` : `Últimos ${n}!`}</span>`;
}
const sobra = id => { const s = sabPub(id); return s ? s.max - (usoPorSabor()[id] || 0) : 0; };
function maxCombo(c) { if (c.tipo === 'livre') return Math.floor(c.itens ? 99 : 99); return Math.min(...c.itens.map(i => Math.floor(Math.max(0, sobra(i.saborId)) / i.qtd))); }
/* ---------- cupons (criados no app; o site só lê o cupom cujo código o cliente digitou) ---------- */
const codCupom = t => String(t || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]/g, '').slice(0, 20);
async function buscarCupom(cod) { if (!db || !cod) return null; const d = await db.collection('cupons').doc(cod).get(); return d.exists ? d.data() : null; }
function motivoCupom(cp) {
  if (!cp) return '';
  if (cp.ativo === false) return 'Este cupom não está valendo no momento.';
  if (cp.validade && todayISO() > cp.validade) return 'Este cupom venceu.';
  if (cp.inicio && todayISO() < cp.inicio) return `Este cupom só vale a partir de ${ddmmISO(cp.inicio)}.`;
  if (Array.isArray(cp.dias) && cp.dias.length && cp.dias.length < 7 && !cp.dias.includes(dow(todayISO()))) return `Este cupom só vale para pedidos feitos ${diasCupom(cp.dias)}.`;
  if (cp.primeiroPedido && Object.values(C.pedidos || {}).some(p => p.status !== 'cancelado')) return 'Este cupom é só para o primeiro pedido.';
  if (+cp.limite > 0 && (+cp.usados || 0) >= +cp.limite) return 'Este cupom já esgotou.';
  if (cp.umPorCliente && Object.values(C.pedidos || {}).some(p => p.status !== 'cancelado' && p.cupom && p.cupom.codigo === cp.codigo)) return 'Você já usou este cupom.';
  if (brindeNoCarrinho()) return 'O cupom não vale junto com o presente de aniversário.';
  if (cp.tipo === 'cookie' && cp.saborId && !sabPub(cp.saborId)) return `O ${cp.saborNome || 'cookie'} deste cupom não está no cardápio agora.`;
  return '';
}
const DIA_CP = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const diasCupom = ds => { const o = [1, 2, 3, 4, 5, 6, 0].filter(d => ds.includes(d)).map(d => DIA_CP[d]); return (o.length > 1 ? 'na ' : o[0] === 'domingo' || o[0] === 'sábado' ? 'no ' : 'na ') + o.join(', ').replace(/, ([^,]*)$/, ' ou $1'); };
/* cookies pagos no carrinho, por sabor (avulsos + dentro dos combos) */
function cookiesPagos() {
  const m = {}; const add = (id, q) => { m[id] = (m[id] || 0) + q; };
  for (const [id, q] of Object.entries(cart.s)) add(id, q);
  for (const l of cart.c) { const c = comboPub(l.comboId); if (!c) continue; if (c.tipo === 'livre') for (const [id, q] of Object.entries(l.escolha || {})) add(id, q); else for (const i of c.itens || []) add(i.saborId, i.qtd * l.qtd); }
  return m;
}
/* exigência do cupom que depende do carrinho e ainda não foi cumprida ('' quando está tudo certo) */
function pendenciaCupom(cp) {
  if (cp.exigeConta && C.anon !== false) return 'CONTA';
  if (cp.receber && cp.receber !== ck.tipo) return cp.receber === 'retirada' ? 'Este cupom vale só para retirada. Escolha “Retirar” em Como quer receber.' : 'Este cupom vale só para entrega. Escolha “Entrega” em Como quer receber.';
  const m = cookiesPagos(), n = Object.values(m).reduce((a, b) => a + b, 0);
  if (+cp.minCookies > 0 && n < +cp.minCookies) return `Este cupom precisa de pelo menos ${cp.minCookies} cookies no pedido. Faltam ${cp.minCookies - n}.`;
  if (cp.exigeSabor && (m[cp.exigeSabor] || 0) < (+cp.exigeQtd || 1)) { const q = +cp.exigeQtd || 1, tem = m[cp.exigeSabor] || 0; return `Este cupom precisa de ${q} ${cp.exigeNome || 'cookie do sabor certo'} no pedido${tem ? ` (você tem ${tem})` : ''}.`; }
  return '';
}
/* ---------- gaveta de cupons: cupons guardados na conta do cliente (contas/{uid}/gaveta/{CÓDIGO}) ---------- */
const GAV_PEND = 'dl_cup_pend';
let desGaveta = null;
const pendGaveta = () => { try { return localStorage.getItem(GAV_PEND) || ''; } catch (e) { return ''; } };
const setPend = c => { try { if (c) localStorage.setItem(GAV_PEND, c); else localStorage.removeItem(GAV_PEND); } catch (e) { } };
const logado = () => !!(C.uid && C.anon === false);
const temGaveta = () => !!(pendGaveta() || Object.keys(C.gaveta || {}).length || C.contaGaveta);
function assinarGaveta() {
  if (desGaveta) { desGaveta(); desGaveta = null; }
  C.gaveta = {};
  if (!logado()) return;
  desGaveta = db.collection('contas').doc(C.uid).collection('gaveta').onSnapshot(sn => {
    C.gaveta = {}; sn.docs.forEach(d => { C.gaveta[d.id] = d.data(); });
    for (const k of Object.keys(C.gaveta)) if (!(k in C.gavCup)) { C.gavCup[k] = undefined; buscarCupom(k).then(d => { C.gavCup[k] = d; render(); }).catch(() => { }); }
    guardarPend(); render();
  }, () => { });
}
async function guardarNaGaveta(cod) {
  if (!logado()) return false; if ((C.gaveta || {})[cod]) return true;
  await db.collection('contas').doc(C.uid).collection('gaveta').doc(cod).set({ guardadoEm: firebase.firestore.FieldValue.serverTimestamp() });
  C.gavCup[cod] = C.gavCup[cod] || undefined; return true;
}
let guardando = false;
async function guardarPend() {
  const p = pendGaveta(); if (!p || !logado() || guardando) return;
  if ((C.gaveta || {})[p]) { setPend(''); return; }
  guardando = true;
  try { await guardarNaGaveta(p); setPend(''); toast(`Cupom ${p} guardado na sua gaveta`); } catch (e) { } finally { guardando = false; }
}
/* situação de um cupom da gaveta: { tx, ok } */
function situacaoGaveta(cod) {
  const d = C.gavCup[cod];
  if (d === undefined) return { tx: 'Conferindo…', ok: false };
  if (!d) return { tx: 'Não está mais valendo', ok: false };
  if (Object.values(C.pedidos || {}).some(p => p.status !== 'cancelado' && p.cupom && p.cupom.codigo === cod)) return { tx: 'Já usado', ok: false, usado: true };
  const m = motivoCupom({ ...d, umPorCliente: false });
  return m ? { tx: m.replace(/^Este cupom /, '').replace(/\.$/, ''), ok: false } : { tx: 'Pronto para usar', ok: true };
}
function blocoGaveta() {
  const ks = Object.keys(C.gaveta || {}).sort((a, b) => ((C.gaveta[b].guardadoEm || {}).seconds || 0) - ((C.gaveta[a].guardadoEm || {}).seconds || 0));
  if (!ks.length) return `<section class="fs gav3"><h3>${ic('tag')} Minha gaveta de cupons</h3><p class="hint">Os cupons que você ganhar ficam guardados aqui. Cada um vale uma vez.</p></section>`;
  return `<section class="fs gav3"><h3>${ic('tag')} Minha gaveta de cupons</h3>${ks.map(k => { const d = C.gavCup[k], st = situacaoGaveta(k);
    return `<div class="gav-it ${st.ok ? '' : 'off'}"><div class="gav-tx"><b>${esc(k)}</b><span>${esc((d && d.descricao) || '')}</span><small class="${st.ok ? 'bom' : ''}">${esc(st.tx)}${(() => { const ex = d && Array.isArray(d.exigencias) && st.ok ? d.exigencias.filter(x => x !== 'só com cadastro' && x !== '1 por cliente') : []; return ex.length ? ' · ' + esc(ex.join(' · ')) : ''; })()}</small></div>${st.ok ? `<button class="btn primary sm" data-act="gav-usar" data-id="${esc(k)}">Usar</button>` : ''}</div>`; }).join('')}</section>`;
}
/* chegou pelo link do QR code: donalizcookies.github.io/?cupom=CÓDIGO */
C.linkCup = (() => { try { const q = new URLSearchParams(location.search); const c = codCupom(q.get('cupom')); if (c) { q.delete('cupom'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } return c; } catch (e) { return ''; } })();
async function talvezLinkCupom() {
  if (!C.linkCup || C.linkFeito || !C.loja || !C.uid) return;
  C.linkFeito = true; const cod = C.linkCup;
  let d; try { d = await buscarCupom(cod); } catch (e) { d = undefined; }
  if (d === undefined) { C.linkFeito = false; return; }
  if (!d || d.ativo === false || (d.validade && todayISO() > d.validade) || (+d.limite > 0 && (+d.usados || 0) >= +d.limite)) { toast('Esse cupom não está mais valendo.'); return; }
  C.gavCup[cod] = d;
  if (logado() && Object.values(C.pedidos || {}).some(p => p.status !== 'cancelado' && p.cupom && p.cupom.codigo === cod)) { setTimeout(() => toast(`Você já usou o cupom ${cod}. Ele vale uma vez por pessoa.`), 900); return; }
  if (logado()) { try { await guardarNaGaveta(cod); } catch (e) { } } else setPend(cod);
  setTimeout(() => ABRE.depois(() => setTimeout(() => sheetGanhou(cod), 700)), 200);
}
function sheetGanhou(cod) {
  const d = C.gavCup[cod]; if (!d) return;
  const exi = (d.exigencias || []).filter(x => x !== 'só com cadastro' && x !== '1 por cliente');
  abrirSheet(`<div class="ganhou3">
    <div class="gh-ic">${ic('gift')}</div><span class="gh-eti">Você ganhou um cupom</span>
    <h2>${esc(d.descricao || 'Desconto especial')}</h2>
    <div class="gh-cod">${ic('tag')}<b>${esc(cod)}</b></div>
    ${logado() ? `<p>Ele já está guardado na <b>sua gaveta de cupons</b>. É só usar na hora do pedido. Vale uma vez.</p>${exi.length ? `<p class="gh-reg">${esc(exi.join(' · '))}</p>` : ''}
      <div class="gh-bt"><button class="btn primary" data-act="gav-ok">${ic('check')} Entendi</button><button class="btn ghost" data-act="gav-conta">Abrir minha gaveta</button></div>`
    : `<p>Para usar, <b>crie sua conta</b> no site (leva 1 minuto). O cupom fica guardado na sua <b>gaveta de cupons</b> e pode ser usado <b>uma vez</b>.</p>${exi.length ? `<p class="gh-reg">${esc(exi.join(' · '))}</p>` : ''}
      <div class="gh-bt"><button class="btn primary" data-act="gav-ok">${ic('check')} Entendi</button><button class="btn ghost" data-act="gav-criar">${ic('user')} Criar minha conta agora</button></div>
      <p class="gh-reg">Se preferir criar depois, o cupom fica esperando em “Conta”.</p>`}
  </div>`, false, true);
  confete();
}
/* cookies grátis do cupom: sabor fixo ou os que o cliente escolheu */
function cookiesCupom() {
  const cp = cart.cup && cart.cup.d; if (!cp || cp.tipo !== 'cookie') return {};
  if (cp.saborId) return { [cp.saborId]: +cp.qtd || 1 };
  const o = {}; for (const [id, q] of Object.entries(cart.cup.esc || {})) if (q > 0 && sabPub(id)) o[id] = q; return o;
}
/* situação do cupom agora: { cp, ok, motivo, falta, desc } */
function estadoCupom(subS, subC, desc5) {
  const cp = cart.cup && cart.cup.d; if (!cp) return null;
  const sub = subS + subC, motivo = motivoCupom(cp);
  if (motivo) return { cp, ok: false, motivo, falta: 0, desc: 0 };
  const pend = pendenciaCupom(cp); if (pend) return { cp, ok: false, motivo: '', pend, falta: 0, desc: 0 };
  if (+cp.minimo > 0 && sub + 0.009 < +cp.minimo) return { cp, ok: false, motivo: '', falta: round2(+cp.minimo - sub), desc: 0 };
  let base = Math.max(0, sub - desc5);
  if (cp.alvoId && cp.tipo !== 'cookie') {   /* cupom de um item só */
    let v = 0;
    if (cp.alvoTipo === 'combo') { for (const l of cart.c) if (l.comboId === cp.alvoId) { const c = comboPub(l.comboId); if (c) v += c.preco * l.qtd; } base = v; }
    else { const s0 = sabPub(cp.alvoId); v = s0 ? s0.preco * (cart.s[cp.alvoId] || 0) : 0; base = v - (temDesconto() ? round2(v * 0.05) : 0); }
    if (!v) return { cp, ok: false, motivo: '', pend: cp.alvoNome ? `Este cupom vale para ${cp.alvoTipo === 'combo' && !/^combo\b/i.test(cp.alvoNome) ? 'o combo ' : 'o '}${cp.alvoNome}${cp.alvoTipo === 'combo' ? '' : ' (avulso)'}. Coloque na caixa para usar.` : 'O item deste cupom não está no cardápio agora.', falta: 0, desc: 0 };
  }
  const desc = cp.tipo === 'pct' ? round2(base * (+cp.valor || 0) / 100) : cp.tipo === 'valor' ? round2(Math.min(+cp.valor || 0, base)) : 0;
  return { cp, ok: true, motivo: '', falta: 0, desc };
}
function cupomValeCookies() {
  let subS = 0, subC = 0;
  for (const [id, q] of Object.entries(cart.s)) { const s = sabPub(id); if (s) subS += s.preco * q; }
  for (const l of cart.c) { const c = comboPub(l.comboId); if (c) subC += c.preco * l.qtd; }
  const e = estadoCupom(subS, subC, temDesconto() ? round2(subS * 0.05) : 0); return !!(e && e.ok && e.cp.tipo === 'cookie');
}
function totais() {
  let subS = 0, subC = 0, n = 0;
  for (const [id, q] of Object.entries(cart.s)) { const s = sabPub(id); if (s) { subS += s.preco * q; n += q; } }
  for (const l of cart.c) { const c = comboPub(l.comboId); if (!c) continue; subC += c.preco * l.qtd; n += c.tipo === 'livre' ? Object.values(l.escolha || {}).reduce((a, b) => a + b, 0) : c.itens.reduce((a, i) => a + i.qtd, 0) * l.qtd; }
  if (brindeNoCarrinho()) n += 1;
  const desconto = temDesconto() ? round2(subS * 0.05) : 0;
  const cup = estadoCupom(subS, subC, desconto); const cupDesc = cup && cup.ok ? cup.desc : 0;
  if (cup && cup.ok && cup.cp.tipo === 'cookie') n += Object.values(cookiesCupom()).reduce((a, b) => a + b, 0);
  let taxa = 0, taxaPendente = false;
  if (ck.tipo === 'entrega') { const t = (C.loja.taxas || []).find(x => norm(x.bairro) === norm(dados.bairro)); if (t && !ck.bairroOutro) taxa = t.valor; else if (dados.bairro || ck.bairroOutro) taxaPendente = true; }
  return { subS, subC, sub: subS + subC, desconto, cup, cupDesc, taxa, taxaPendente, total: Math.max(0, subS + subC - desconto - cupDesc + taxa), n };
}

/* ---------- Firebase ---------- */
let db = null;
function iniciar() {
  try { firebase.initializeApp(FB_CONFIG); db = firebase.firestore(); } catch (e) { C.erroLoja = 'Não foi possível abrir o cardápio agora.'; render(); return; }
  try { C.fotos = JSON.parse(localStorage.getItem('dl_fotos') || '{}') || {}; } catch (e) { C.fotos = {}; }
  db.doc('publico/fotos').onSnapshot(d => { C.fotos = d.exists ? d.data() || {} : {}; try { localStorage.setItem('dl_fotos', JSON.stringify(C.fotos)); } catch (e) { } if (C.loja) render(); }, () => { });
  db.doc('publico/loja').onSnapshot(d => { C.loja = d.exists ? d.data() : null; C.carregou = true; C.erroLoja = ''; limparCarrinho(); render(); talvezLinkCupom(); }, e => { C.carregou = true; C.erroLoja = 'Não conseguimos carregar o cardápio. Confira sua internet e tente de novo.'; render(); });
  firebase.auth().onAuthStateChanged(u => {
    if (u) { const trocou = C.uid !== u.uid; C.uid = u.uid; C.anon = !!u.isAnonymous; C.email = u.email || ''; assinarPedidos(trocou); assinarConta(); assinarGaveta(); render(); talvezLinkCupom(); }
    else { C.uid = null; C.anon = null; C.conta = null; firebase.auth().signInAnonymously().catch(() => { }); }
  });
  setTimeout(() => { if (!C.carregou) { C.erroLoja = 'O cardápio está demorando para carregar. Confira sua internet.'; render(); } }, 12000);
}
let desassinar = null;
function assinarPedidos(denovo) {
  if (denovo && desassinar) { desassinar(); desassinar = null; C.pedidos = {}; }
  if (desassinar || !C.uid) return;
  desassinar = db.collection('pedidos').where('uid', '==', C.uid).onSnapshot(s => { const o = {}; s.docs.forEach(d => { o[d.id] = { ...d.data(), id: d.id }; }); C.pedidos = o; if (C.tela === 'pedidos' || C.tela === 'enviado') render(); renderTopo(); }, () => { });
}

/* =========================================================
   Conta do cliente e cookie de aniversário
   - o pedido continua sem cadastro; a conta (e-mail e senha) só é exigida para o presente
   - quem confere e libera o presente é o painel, na confirmação do pedido
   ========================================================= */
ICON.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7"/>'.replace(/\.(\d)00/g, '.$1');
ICON.cake = '<path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 16c2.300 1.500 4.700 1.500 7 0s4.700-1.500 7 0M12 12V8"/><path d="M12 3c1.300 1.300 1.300 2.700 0 4-1.300-1.300-1.300-2.700 0-4Z"/>'.replace(/\.(\d)00/g, '.$1');
const AC = { modo: 'criar', nome: '', telefone: '', email: '', senha: '', dia: '', mes: '', aceite: false, ocupado: false };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const anivOn = () => !!(C.loja && C.loja.aniv && C.loja.aniv.ativo);
const anivMinDias = () => Math.max(0, +((C.loja && C.loja.aniv && C.loja.aniv.minDias) ?? 7) || 0);
const msDe = v => v && typeof v.toMillis === 'function' ? v.toMillis() : (+v || 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/* semana (segunda a domingo) em que cai o aniversário num certo ano; 29/02 vira 28/02 fora de ano bissexto */
function semanaAniv(conta, ano) {
  let dia = +conta.nascDia, mes = +conta.nascMes; if (!dia || !mes) return null;
  if (mes === 2 && dia === 29 && new Date(ano, 1, 29).getMonth() !== 1) dia = 28;
  const d = new Date(ano, mes - 1, dia, 12); const seg = new Date(d); seg.setDate(d.getDate() - ((d.getDay() + 6) % 7)); const dom = new Date(seg); dom.setDate(seg.getDate() + 6);
  return { dia: iso(d), ini: iso(seg), fim: iso(dom) };
}
/* a semana de aniversário que contém a data (olha o ano anterior e o seguinte por causa da virada do ano) */
function semanaAnivEm(conta, dataISO) { const a = +dataISO.slice(0, 4); for (const y of [a - 1, a, a + 1]) { const s = semanaAniv(conta, y); if (s && dataISO >= s.ini && dataISO <= s.fim) return s; } return null; }
const pedidoBrinde = p => (p.itens || []).some(i => i.brinde);
/* situação do presente para a conta logada: { ok, motivo, semana, prox } */
function situacaoBrinde() {
  const c = C.conta; if (!anivOn() || !c) return { ok: false, motivo: 'sem-conta' };
  const hoje = todayISO(); const sem = semanaAnivEm(c, hoje); const semDoc = !c.docOk;
  let prox = semanaAniv(c, +hoje.slice(0, 4)); if (prox && prox.fim < hoje) prox = semanaAniv(c, +hoje.slice(0, 4) + 1);
  if (!sem) return { ok: false, motivo: 'fora', prox, semDoc };
  const usado = Object.values(C.pedidos).find(p => p.status !== 'cancelado' && pedidoBrinde(p) && p.dataPedido >= sem.ini && p.dataPedido <= sem.fim);
  if (usado) return { ok: false, motivo: 'usado', semana: sem, pedido: usado, prox: semanaAniv(c, +sem.dia.slice(0, 4) + 1) };
  const criado = msDe(c.criadoEm) || Date.now();
  if (anivMinDias() > 0 && new Date(sem.ini + 'T00:00').getTime() - criado < anivMinDias() * 864e5) return { ok: false, motivo: 'recente', semana: sem, prox: semanaAniv(c, +sem.dia.slice(0, 4) + 1) };
  return { ok: true, semana: sem, semDoc };
}
const brindeNoCarrinho = () => (cart.b && sabPub(cart.b) ? sabPub(cart.b) : null);
let desassinarConta = null;
function assinarConta() {
  if (desassinarConta) { desassinarConta(); desassinarConta = null; }
  C.conta = null; C.contaPronta = false;
  if (!C.uid || C.anon) { C.contaPronta = true; return; }
  desassinarConta = db.collection('contas').doc(C.uid).onSnapshot(d => { C.conta = d.exists ? d.data() : null; C.contaPronta = true;
    if (C.conta) { if (!dados.nome) dados.nome = C.conta.nome || ''; if (!dados.telefone) dados.telefone = C.conta.telefone || ''; salvar(); }
    limparCarrinho(); render(); }, () => { C.contaPronta = true; render(); });
}
const erroAuth = e => { const c = (e && e.code) || ''; return c.includes('email-already-in-use') || c.includes('credential-already-in-use') ? 'Esse e-mail já tem conta. ' + (TOQUE ? 'Toque' : 'Clique') + ' em “Já tenho conta”.'
  : c.includes('weak-password') ? 'A senha precisa ter pelo menos 6 caracteres.' : c.includes('invalid-email') ? 'Confira o e-mail digitado.'
  : c.includes('wrong-password') || c.includes('invalid-credential') || c.includes('user-not-found') || c.includes('invalid-login') ? 'E-mail ou senha incorretos.'
  : c.includes('too-many-requests') ? 'Muitas tentativas. Espere alguns minutos e tente de novo.' : c.includes('network') ? 'Sem conexão. Confira sua internet.'
  : c.includes('permission-denied') ? 'Não deu para salvar o cadastro agora. Tente de novo mais tarde.' : 'Não deu certo agora. Tente de novo.'; };
function validarPerfil() {
  if (AC.nome.trim().split(/\s+/).filter(Boolean).length < 2) return 'Digite seu nome completo.';
  if (digits(AC.telefone).length < 10) return 'Digite seu WhatsApp com DDD.';
  const dia = +AC.dia, mes = +AC.mes; if (!dia || !mes || dia > new Date(2024, mes, 0).getDate()) return 'Escolha o dia e o mês do seu aniversário.';
  if (!AC.aceite) return 'Marque a caixinha para aceitar o uso dos dados.';
  return '';
}
async function salvarPerfil() {
  const u = firebase.auth().currentUser; try { await u.getIdToken(true); } catch (e) { }
  await db.collection('contas').doc(u.uid).set({ nome: AC.nome.trim().slice(0, 80), telefone: AC.telefone.trim().slice(0, 20), email: u.email || AC.email.trim(), nascDia: +AC.dia, nascMes: +AC.mes, aceite: true, criadoEm: firebase.firestore.FieldValue.serverTimestamp() });
}
async function contaAcao(qual) {
  if (AC.ocupado) return; const auth = firebase.auth(); const email = AC.email.trim().toLowerCase();
  const fim = (msg) => { AC.ocupado = false; render(); if (msg) toast(msg); };
  try {
    if (qual === 'criar') {
      const e1 = validarPerfil(); if (e1) return toast(e1);
      if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Confira o e-mail digitado.');
      if (AC.senha.length < 6) return toast('A senha precisa ter pelo menos 6 caracteres.');
      AC.ocupado = true; render();
      const u = auth.currentUser;
      /* quem já estava pedindo sem conta mantém os pedidos: a conta é ligada ao mesmo usuário */
      if (u && u.isAnonymous) await u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(email, AC.senha)); else await auth.createUserWithEmailAndPassword(email, AC.senha);
      C.uid = auth.currentUser.uid; C.anon = false; C.email = email;
      await salvarPerfil(); AC.senha = ''; assinarPedidos(true); assinarConta(); assinarGaveta();
      if (C.contaGaveta) { C.contaGaveta = false; return fim('Conta criada! Seu cupom foi para a sua gaveta.'); }
      if (C.contaVolta) { C.contaVolta = false; C.tela = 'carrinho'; return fim('Conta criada! O cupom já vale no seu pedido.'); }
      return fim('Conta criada! Seu presente fica guardado para a semana do seu aniversário.');
    }
    if (qual === 'completar') { const e1 = validarPerfil(); if (e1) return toast(e1); AC.ocupado = true; render(); await salvarPerfil(); guardarPend(); return fim('Cadastro salvo.'); }
    if (qual === 'entrar') {
      if (!email || !AC.senha) return toast('Digite o e-mail e a senha.');
      AC.ocupado = true; render(); await auth.signInWithEmailAndPassword(email, AC.senha); AC.senha = '';
      if (C.contaVolta) { C.contaVolta = false; C.tela = 'carrinho'; return fim('Pronto! O cupom já vale no seu pedido.'); }
      if (C.contaGaveta) { C.contaGaveta = false; return fim('Pronto! Seu cupom foi para a sua gaveta.'); }
      return fim('Bem-vindo de volta!');
    }
    if (qual === 'senha') {
      if (!/^\S+@\S+\.\S+$/.test(email)) return toast(`Digite seu e-mail no campo acima e ${TOQUE ? 'toque' : 'clique'} de novo.`);
      AC.ocupado = true; render(); auth.languageCode = 'pt-BR'; await auth.sendPasswordResetEmail(email); return fim('Enviamos um e-mail com o link para criar uma senha nova. Olhe também o spam.');
    }
    if (qual === 'sair') { if (!await ask('Sair da conta?', 'Você continua podendo pedir sem conta neste aparelho.', 'Sair')) return; cart.b = null; salvar(); await auth.signOut(); C.tela = 'cardapio'; return fim('Você saiu da conta.'); }
  } catch (e) { fim(erroAuth(e)); }
}
const linkDoc = () => { const c = C.conta || {}; const w = digits((C.loja || {}).whatsapp); if (!w) return ''; const msg = `Olá! Sou ${c.nome || ''} (${c.email || C.email || ''}). Segue a foto do meu documento com a data de nascimento para liberar o cookie de aniversário.`; return `https://wa.me/${w.length <= 11 ? '55' + w : w}?text=${encodeURIComponent(msg)}`; };
/* aviso do documento: aparece depois de escolher o cookie e enquanto o pedido do presente espera a confirmação */
const faltaDoc = () => !!(C.conta && !C.conta.docOk);
function avisoDoc(curto) { if (!faltaDoc()) return ''; return `<div class="doc3">${ic('user')}<div><b>Envie seu documento para confirmar o presente</b><span>${curto ? 'Mande pelo WhatsApp da Dona Liz a foto de um documento com sua data de nascimento.' : 'Para o pedido ser confirmado, envie para a Dona Liz no WhatsApp a foto de um documento com seu nome e data de nascimento (RG ou CNH). Pode cobrir os outros dados. É só na primeira vez.'}</span>${linkDoc() ? `<a class="btn primary sm" href="${linkDoc()}" target="_blank" rel="noopener">${ic('wa')} Enviar documento pelo WhatsApp</a>` : ''}</div></div>`; }
function blocoDoc() { return C.conta && C.conta.docOk ? `<div class="doc3 ok">${ic('check')}<div><b>Documento conferido</b><span>Seus próximos presentes são confirmados direto.</span></div></div>` : ''; }
const dataBR = s => `${s.slice(8)}/${s.slice(5, 7)}`;
function regrasBrinde() { const n = anivMinDias(); return `<ul class="regras3"><li>Vale 1 cookie de qualquer sabor disponível na semana (combos não entram).</li><li>É liberado na semana do seu aniversário, de segunda a domingo.</li><li>Um presente por pessoa por ano.</li><li>Na primeira vez, o pedido do presente só é confirmado depois que você envia pelo WhatsApp da Dona Liz um documento com a data de nascimento.</li>${n ? `<li>O cadastro precisa ter sido feito pelo menos ${plural(n, 'dia')} antes da semana do aniversário.</li>` : ''}</ul>`; }
function camposPerfil() {
  return `<label class="fld"><span>Nome completo</span><input data-ac="nome" value="${esc(AC.nome)}" autocomplete="name" maxlength="80" placeholder="Nome e sobrenome"></label>
    <label class="fld"><span>WhatsApp com DDD</span><input data-ac="telefone" value="${esc(AC.telefone)}" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(11) 90000-0000"></label>
    <div class="fld"><span>Aniversário</span><div class="grid2"><select data-ac="dia" aria-label="Dia do aniversário"><option value="">Dia</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${+AC.dia === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select>
      <select data-ac="mes" aria-label="Mês do aniversário"><option value="">Mês</option>${MESES.map((m, i) => `<option value="${i + 1}" ${+AC.mes === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select></div><small class="hint">Depois de salvo, o aniversário só pode ser corrigido falando com a loja.</small></div>
    <label class="chk"><input type="checkbox" data-ac="aceite" ${AC.aceite ? 'checked' : ''}> <span>Aceito que a Dona Liz guarde meu nome, WhatsApp, e-mail e aniversário para o presente, os cupons e para falar comigo sobre meus pedidos. <a href="#privacidade" data-act="privacidade">Ler a política de privacidade</a></span></label>`;
}
const contaPeloCupom = () => !!(cart.cup && cart.cup.d && cart.cup.d.exigeConta);
function tConta() {
  if (!anivOn() && !contaPeloCupom() && !temGaveta() && !logado()) { C.tela = 'cardapio'; return tCardapio(); }
  const oc = AC.ocupado ? 'disabled' : '';
  if (C.anon !== false) {
    const criar = AC.modo === 'criar';
    const pend = pendGaveta(), dp = pend && C.gavCup[pend];
    return `${C.contaVolta ? `<button class="btn sm ghost voltar" data-act="ir" data-t="carrinho">${ic('back')} Voltar ao pedido</button>` : ''}${pend && !C.contaVolta ? `<div class="presente3"><span class="pi">${ic('tag')}</span><div><b>Seu cupom ${esc(pend)} está esperando</b><p>${dp && dp.descricao ? esc(dp.descricao) + '. ' : ''}Crie sua conta (ou entre) e ele vai para a sua gaveta de cupons.</p></div></div>` : C.contaVolta ? `<div class="presente3"><span class="pi">${ic('tag')}</span><div><b>Cadastro para usar o cupom ${esc(cart.cup.d.codigo)}</b><p>Crie sua conta (ou entre, se já tem) e o cupom passa a valer no seu pedido.</p></div></div>` : `<div class="presente3"><span class="pi">${ic('cake')}</span><div><b>Um cookie de presente no seu aniversário</b><p>Crie sua conta e, na semana do seu aniversário, escolha um cookie por nossa conta.</p></div></div>`}
    <div class="seg" role="tablist" style="align-self:stretch;display:flex"><button role="tab" style="flex:1" aria-pressed="${criar}" data-act="conta-modo" data-v="criar">Criar conta</button><button role="tab" style="flex:1" aria-pressed="${!criar}" data-act="conta-modo" data-v="entrar">Já tenho conta</button></div>
    <section class="fs">${criar ? camposPerfil().replace('<label class="fld"><span>WhatsApp', `<label class="fld"><span>E-mail</span><input data-ac="email" type="email" value="${esc(AC.email)}" autocomplete="email" inputmode="email" placeholder="voce@email.com"></label><label class="fld"><span>Crie uma senha (mínimo 6 caracteres)</span><input data-ac="senha" type="password" value="${esc(AC.senha)}" autocomplete="new-password"></label><label class="fld"><span>WhatsApp`) + `<button class="btn primary" data-act="conta" data-v="criar" ${oc}>${AC.ocupado ? 'Criando…' : 'Criar minha conta'}</button>`
      : `<label class="fld"><span>E-mail</span><input data-ac="email" type="email" value="${esc(AC.email)}" autocomplete="email" inputmode="email"></label>
        <label class="fld"><span>Senha</span><input data-ac="senha" type="password" value="${esc(AC.senha)}" autocomplete="current-password"></label>
        <button class="btn primary" data-act="conta" data-v="entrar" ${oc}>${AC.ocupado ? 'Entrando…' : 'Entrar'}</button><button class="btn ghost sm" data-act="conta" data-v="senha" ${oc}>Esqueci minha senha</button>`}</section>
    ${anivOn() ? `<section class="fs"><h3>Como funciona o presente</h3>${regrasBrinde()}<p class="hint">Para pedir cookies não precisa de conta. Ela guarda seus cupons e o presente de aniversário.</p></section>` : ''}`;
  }
  if (!C.contaPronta) return `<div class="sk sk-card"></div>`;
  if (!C.conta) return `<h1 class="tit">Falta pouco</h1><section class="fs"><p class="hint">Você entrou como ${esc(C.email || '')}. Complete o cadastro para ganhar o presente de aniversário.</p>${camposPerfil()}<button class="btn primary" data-act="conta" data-v="completar" ${oc}>Salvar cadastro</button><button class="btn ghost sm" data-act="conta" data-v="sair">Sair da conta</button></section>`;
  const c = C.conta, st = situacaoBrinde(); const prim = String(c.nome || '').split(/\s+/)[0];
  const quando = s => s ? `de ${dataBR(s.ini)} a ${dataBR(s.fim)}` : '';
  const bloco = st.ok ? `<div class="presente3 on"><span class="pi">${ic('gift')}</span><div><b>Parabéns, ${esc(prim)}! Seu cookie está liberado</b><p>Vale até domingo, ${dataBR(st.semana.fim)}. Escolha o sabor e envie o pedido.</p><button class="btn primary sm" data-act="brinde">${brindeNoCarrinho() ? 'Trocar o sabor do presente' : 'Escolher meu cookie'}</button></div></div>`
    : st.motivo === 'usado' ? `<div class="presente3"><span class="pi">${ic('check')}</span><div><b>Presente deste ano já pedido</b><p>O próximo libera na semana ${quando(st.prox)}.</p></div></div>`
    : st.motivo === 'recente' ? `<div class="presente3"><span class="pi">${ic('clock')}</span><div><b>Seu cadastro é recente</b><p>O presente vale para contas criadas pelo menos ${plural(anivMinDias(), 'dia')} antes da semana do aniversário. O seu libera na semana ${quando(st.prox)}.</p></div></div>`
    : `<div class="presente3"><span class="pi">${ic('cake')}</span><div><b>Seu presente está guardado</b><p>Ele libera na semana do seu aniversário, ${quando(st.prox)}.</p></div></div>`;
  return `<h1 class="tit">Olá, ${esc(prim)}</h1>${anivOn() ? bloco + blocoDoc() : ''}${blocoGaveta()}
    <section class="fs"><h3>Sua conta</h3><div class="kv"><span>Nome</span><b>${esc(c.nome || '')}</b></div><div class="kv"><span>WhatsApp</span><b>${esc(c.telefone || '')}</b></div><div class="kv"><span>E-mail</span><b>${esc(c.email || C.email || '')}</b></div><div class="kv"><span>Aniversário</span><b>${c.nascDia} de ${MESES[c.nascMes - 1] || ''}</b></div>
      <p class="hint">Precisa corrigir algum dado? Fale com a loja pelo WhatsApp.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ghost sm" data-act="conta" data-v="sair">Sair da conta</button><button class="btn ghost sm danger" data-act="excluir-conta">Excluir minha conta</button><button class="btn ghost sm" data-act="privacidade">Privacidade</button></div></section>
    ${anivOn() ? `<section class="fs"><h3>Como funciona o presente</h3>${regrasBrinde()}</section>` : ''}`;
}
/* escolha do sabor do presente */
function sheetBrinde() {
  const st = situacaoBrinde(); if (!st.ok) return toast('O presente ainda não está liberado.');
  const livres = C.loja.sabores.filter(s => sobra(s.id) + (cart.b === s.id ? 1 : 0) > 0);
  abrirSheet(`<header class="sh-head"><h2>Seu cookie de presente</h2><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></header>
  <div class="sh-body"><p class="hint">Escolha 1 sabor. Ele entra na caixa de graça.</p>${livres.length ? `<div class="fs" style="gap:0">${livres.map(s => `<button class="cat-row pick3" data-act="brinde-escolher" data-id="${s.id}" aria-pressed="${cart.b === s.id}"><div class="sab-ico sm">${imgSab(s.nome, 'sm')}</div><div class="main"><div class="t">${esc(s.nome)}</div><div class="s">${esc(fichaSab(s))}</div></div><b class="qx3">${cart.b === s.id ? 'Escolhido' : 'Grátis'}</b></button>`).join('')}</div>` : '<div class="card empty"><strong>Os sabores desta semana esgotaram</strong>Volte mais tarde: o presente vale até domingo.</div>'}</div>`);
}
/* cartões do presente no cardápio */
function avisoBrinde() {
  if (!anivOn()) return '';
  if (C.anon !== false) return `<button class="presente3 mini" data-act="ir" data-t="conta"><span class="pi">${ic('cake')}</span><div><b>Ganhe um cookie no seu aniversário</b><p>Crie sua conta em 1 minuto.</p></div>${ic('arrow')}</button>`;
  const st = situacaoBrinde();
  if (!st.ok) return '';
  const b = brindeNoCarrinho();
  return `<div class="presente3 on"><span class="pi">${ic('gift')}</span><div><b>${b ? `Presente na caixa: ${esc(b.nome)}` : 'Feliz aniversário! Seu cookie de presente está liberado'}</b><p>${b ? 'É só enviar o pedido.' : `Qualquer sabor da semana, por nossa conta. Vale até ${dataBR(st.semana.fim)}.`}</p><button class="btn primary sm" data-act="brinde">${b ? 'Trocar o sabor' : 'Escolher meu cookie'}</button></div></div>`;
}

/* =========================================================
   Semana do aniversário: o site entra em clima de festa, só para o aniversariante logado
   ========================================================= */
const emSemanaAniv = () => !!(anivOn() && C.conta && semanaAnivEm(C.conta, todayISO()));
const primNome = () => String((C.conta && C.conta.nome) || '').trim().split(/\s+/)[0] || '';
const FESTA = { on: false, ac: null, tocou: false, pediu: false, raf: 0 };
ICON.nota = '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>';
/* melodia de "Parabéns a você" (Happy Birthday to You, domínio público), só as notas, devagar e em timbre de caixinha de música */
function tocarParabens() {
  let a = FESTA.ac; try { if (!a) a = FESTA.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
  if (a.state !== 'running') { a.resume().catch(() => { }); if (a.state !== 'running') return false; }
  const F = { G: 392, A: 440, B: 493.88, C: 523.25, D: 587.33, E: 659.25, F: 698.46, g: 783.99 };
  const seq = [['G', .75], ['G', .25], ['A', 1], ['G', 1], ['C', 1], ['B', 2], ['G', .75], ['G', .25], ['A', 1], ['G', 1], ['D', 1], ['C', 2],
    ['G', .75], ['G', .25], ['g', 1], ['E', 1], ['C', 1], ['B', 1], ['A', 2], ['F', .75], ['F', .25], ['E', 1], ['C', 1], ['D', 1], ['C', 3]];
  const tempo = .6; let t = a.currentTime + .15;
  const saida = a.createGain(); saida.gain.value = .5; saida.connect(a.destination);
  for (const [n, d] of seq) { const f = F[n] * 2;
    [[1, .1], [2, .028], [3, .009]].forEach(([m, v]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(1.1, d * tempo * 1.9) / Math.sqrt(m));
      o.connect(g); g.connect(saida); o.start(t); o.stop(t + 3.2); });
    t += d * tempo; }
  return true;
}
/* o navegador só libera som depois de um toque: tenta na hora e, se não der, toca no primeiro toque */
function parabensQuandoDer() {
  if (FESTA.tocou) return; if (tocarParabens()) { FESTA.tocou = true; return; }
  if (FESTA.pediu) return; FESTA.pediu = true;
  const go = () => { if (FESTA.tocou || !FESTA.on) return fim(); const a = FESTA.ac; const ok = () => { if (!FESTA.tocou && tocarParabens()) { FESTA.tocou = true; fim(); } }; if (a) a.resume().then(ok).catch(() => { }); ok(); };
  const fim = () => ['pointerdown', 'touchend', 'keydown'].forEach(ev => removeEventListener(ev, go, true));
  ['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, go, true));
}
/* confete caindo devagar por cima do site */
function confeteFesta(ligar) {
  let cv = $('#festa-fx'); if (!ligar) { cancelAnimationFrame(FESTA.raf); if (cv) cv.remove(); return; }
  if (cv || REDUZ) return; cv = document.createElement('canvas'); cv.id = 'festa-fx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const g = cv.getContext('2d'); let W = 0, H = 0; const medir = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; medir(); addEventListener('resize', medir);
  const cores = ['#e59a45', '#f6d9a8', '#e8a0a8', '#9fd3b4', '#fffaf3', '#c46f12'];
  const novo = topo => ({ x: Math.random() * W, y: topo ? -12 : Math.random() * H, w: 5 + Math.random() * 5, h: 8 + Math.random() * 6, v: .35 + Math.random() * .6, f: Math.random() * 6.28, r: Math.random() * 6.28, vr: (Math.random() - .5) * .05, c: cores[Math.floor(Math.random() * cores.length)], bola: Math.random() < .3 });
  const ps = Array.from({ length: 30 }, () => novo(false)); let ant = performance.now();
  (function quadro(agora) { FESTA.raf = requestAnimationFrame(quadro); if (document.hidden) { ant = agora; return; } const dt = Math.min(40, agora - ant) / 16.7; ant = agora;
    g.clearRect(0, 0, W, H);
    for (const p of ps) { p.f += .015 * dt; p.y += p.v * dt; p.x += Math.sin(p.f) * .5 * dt; p.r += p.vr * dt; if (p.y > H + 14) Object.assign(p, novo(true));
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = .85; g.fillStyle = p.c; if (p.bola) { g.beginPath(); g.arc(0, 0, p.w * .45, 0, 6.29); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.f * 2)), p.w, p.h * Math.abs(Math.cos(p.f * 2)) + 1); g.restore(); } })(ant);
}
const BALOES = '<span class="baloes3" aria-hidden="true"><i></i><i></i><i></i></span>';
/* tela de abertura da festa: aparece uma vez por visita */
function abrirFesta() {
  let visto = false; try { visto = sessionStorage.getItem('dl_festa') === todayISO(); sessionStorage.setItem('dl_festa', todayISO()); } catch (e) { }
  if (visto) { parabensUmaVezPorDia(); return; }
  const o = document.createElement('div'); o.className = 'festa-abre'; o.setAttribute('role', 'status');
  o.innerHTML = `${BALOES}<div class="fa-cx"><span class="fa-s">Feliz aniversário,</span><b class="fa-n">${esc(primNome())}!</b><p>A Dona Liz preparou esta semana para você</p></div>`;
  document.body.appendChild(o); parabensUmaVezPorDia();
  setTimeout(() => { o.classList.add('fim'); setTimeout(() => o.remove(), 700); }, 3200);
}
/* a música toca sozinha só uma vez por dia; depois, só pelo botão "Ouvir os parabéns" */
function parabensUmaVezPorDia() { let ja = false; try { ja = localStorage.getItem('dl_festa_som') === todayISO(); localStorage.setItem('dl_festa_som', todayISO()); } catch (e) { } if (!ja) parabensQuandoDer(); }
function aplicarFesta() {
  const on = emSemanaAniv() && !feriasOn(); if (on === FESTA.on) return; FESTA.on = on;
  document.documentElement.toggleAttribute('data-aniv', on); confeteFesta(on);
  if (on) abrirFesta();
}

/* =========================================================
   Versão de Natal: ligada e desligada pelo painel (Ajustes > Versão de Natal)
   ========================================================= */
const natalOn = () => !!(C.loja && C.loja.natal && C.loja.natal.ativo) && !feriasOn();
const GORRAO = '<svg viewBox="0 0 200 120" aria-hidden="true"><path d="M182 94C186 50 152 10 98 12 56 14 24 34 13 64l24-2c-6 12-10 22-12 32Z" fill="#c22f33"/><path d="M150 30c-22-10-58-8-86 10" fill="none" stroke="#e2585c" stroke-width="7" stroke-linecap="round" opacity=".55"/><rect x="8" y="82" width="184" height="30" rx="15" fill="#fffaf3"/><path d="M22 104h156" stroke="#eadfce" stroke-width="4" stroke-linecap="round"/><circle cx="15" cy="64" r="15" fill="#fffaf3"/></svg>';
ICON.som = '<path d="M4 10v4h3l4 4V6l-4 4H4Z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10"/>';
ICON.mudo = '<path d="M4 10v4h3l4 4V6l-4 4H4Z"/><path d="m15 9.5 5 5m0-5-5 5"/>';
ICON.tree = '<path d="M12 3 7.5 9H10l-4 5h3l-4 5h14l-4-5h3l-4-5h2.5Z"/><path d="M12 19v2.5"/>';
const NT = { on: false, mudo: false, ac: null, ruido: null, raf: 0, flocos: [], parts: [], x: 0, y: 0, porta: false, sino: false };
try { NT.mudo = localStorage.getItem('dl_natal_mudo') === '1'; } catch (e) { }
function nActx() { if (NT.mudo || !NT.on) return null; try { if (!NT.ac) NT.ac = new (window.AudioContext || window.webkitAudioContext)(); if (NT.ac.state === 'suspended') NT.ac.resume(); return NT.ac; } catch (e) { return null; } }
function nSino(f, t0 = 0, dur = .9, vol = .16) { const a = nActx(); if (!a) return; const t = a.currentTime + t0;
  [[1, 1], [2.76, .32], [5.4, .12]].forEach(([m, g]) => { const o = a.createOscillator(), v = a.createGain(); o.type = 'sine'; o.frequency.value = f * m;
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol * g, t + .006); v.gain.exponentialRampToValueAtTime(.0001, t + dur / Math.sqrt(m));
    o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + dur + .05); }); }
function nGuizo(t0 = 0, n = 4, gap = .12, vol = .1) { const a = nActx(); if (!a) return;
  if (!NT.ruido) { const b = a.createBuffer(1, a.sampleRate * .2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NT.ruido = b; }
  for (let i = 0; i < n; i++) { const t = a.currentTime + t0 + i * gap, s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(); s.buffer = NT.ruido; f.type = 'bandpass'; f.frequency.value = 6800 + (i % 2) * 900; f.Q.value = 9;
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0001, t + .09); s.connect(f); f.connect(v); v.connect(a.destination); s.start(t); s.stop(t + .12); } }
const NN = { C6: 1046.5, D6: 1174.7, E6: 1318.5, G6: 1568, A6: 1760, C7: 2093 };
const NSONS = {
  add: () => { nSino(NN.G6, 0, .7, .14); nSino(NN.C7, .07, .6, .08); },
  menos: () => nSino(880, 0, .25, .07), tick: () => nSino(NN.A6, 0, .12, .035), abre: () => nSino(NN.E6, 0, .4, .05),
  kit: () => { nSino(NN.D6, 0, .6, .12); nSino(NN.G6, .1, .6, .12); nSino(NN.C7, .2, .9, .1); nGuizo(.05, 3, .1, .06); },
  liga: () => { [NN.C6, NN.E6, NN.G6, NN.C7].forEach((f, i) => nSino(f, i * .07, .7, .1)); nGuizo(0, 5, .07, .07); },
  /* sino de porta de loja: várias batidas, cada uma mais fraca */
  porta: () => { [[0, .17], [.14, .13], [.31, .1], [.52, .07], [.78, .045], [1.08, .025]].forEach(([t, v], i) => nSino(i % 2 ? 2217 : 2093, t, 1.3, v)); },
  /* trecho de "Jingle Bells" (1857, domínio público) em caixinha de música */
  natal: () => { const u = .17; [[0, 'E6'], [1, 'E6'], [2, 'E6', 1], [4, 'E6'], [5, 'E6'], [6, 'E6', 1], [8, 'E6'], [9, 'G6'], [10, 'C6'], [11, 'D6'], [12, 'E6', 2]].forEach(([p, n, l]) => nSino(NN[n], p * u, l ? 1.4 : .5, .13)); nGuizo(0, 14, u, .07); }
};
const nSom = k => { if (!NT.on) return; try { NSONS[k] && NSONS[k](); } catch (e) { } };
/* brilhos em estrela saindo de um ponto da tela */
function nBrilho(n = 10, x = NT.x, y = NT.y, forca = 1) { if (!NT.on || REDUZ) return; const cs = ['#e2b25a', '#fff3d6', '#f0bf4c', '#e0393f', '#ffffff', '#3fa468'];
  for (let i = 0; i < n; i++) { const an = Math.random() * 6.28, v = (1.2 + Math.random() * 3.2) * forca; NT.parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 1.6 * forca, r: 3 + Math.random() * 5, cor: cs[i % cs.length], t: 0, vida: 34 + Math.random() * 26, g: Math.random() * 6, vg: (Math.random() - .5) * .3 }); } }
function neveNatal(ligar) {
  let cv = $('#natal-fx'); if (!ligar) { cancelAnimationFrame(NT.raf); if (cv) cv.remove(); NT.parts = []; return; }
  if (cv || REDUZ) return; cv = document.createElement('canvas'); cv.id = 'natal-fx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const g = cv.getContext('2d'); let W = 0, H = 0; const medir = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); luzesNatal(); }; medir(); addEventListener('resize', medir);
  const novo = topo => ({ x: Math.random() * W, y: topo ? -10 : Math.random() * H, r: Math.random() < .16 ? 4 + Math.random() * 3 : 1 + Math.random() * 2.2, v: .25 + Math.random() * .55, f: Math.random() * 6.28, a: Math.random() * 6.28, o: .55 + Math.random() * .4 });
  NT.flocos = Array.from({ length: 40 }, () => novo(false)); let ant = performance.now();
  (function quadro(agora) { NT.raf = requestAnimationFrame(quadro); if (document.hidden) { ant = agora; return; } const dt = Math.min(40, agora - ant) / 16.7; ant = agora;
    g.clearRect(0, 0, W, H); g.shadowColor = 'rgba(70,45,30,.3)'; g.shadowBlur = 3;
    for (const f of NT.flocos) { f.f += .012 * dt; f.y += f.v * (f.r > 4 ? 1.5 : 1) * dt; f.x += Math.sin(f.f) * .35 * dt; f.a += .006 * dt; if (f.y > H + 10) Object.assign(f, novo(true)); g.globalAlpha = f.o;
      if (f.r > 4) { g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath();
        for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3, cx = Math.cos(an), sy = Math.sin(an); g.moveTo(0, 0); g.lineTo(cx * f.r, sy * f.r); const bx = cx * f.r * .6, by = sy * f.r * .6; g.moveTo(bx, by); g.lineTo(bx + Math.cos(an + .9) * f.r * .32, by + Math.sin(an + .9) * f.r * .32); g.moveTo(bx, by); g.lineTo(bx + Math.cos(an - .9) * f.r * .32, by + Math.sin(an - .9) * f.r * .32); }
        g.stroke(); g.restore(); } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.29); g.fill(); } }
    g.shadowBlur = 0;
    for (let i = NT.parts.length - 1; i >= 0; i--) { const p = NT.parts[i]; p.t += dt; if (p.t > p.vida) { NT.parts.splice(i, 1); continue; } p.vy += .14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.g += p.vg * dt;
      const k = 1 - p.t / p.vida; g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = p.cor; g.save(); g.translate(p.x, p.y); g.rotate(p.g); const r = p.r * (.5 + k * .5);
      g.beginPath(); for (let j = 0; j < 8; j++) { const an = j * Math.PI / 4, rr = j % 2 ? r * .38 : r; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill(); g.restore(); }
    g.globalAlpha = 1; })(ant);
}
/* varal de luzes logo abaixo da barra do topo */
function luzesNatal() {
  let el = $('#luzes3'); if (!NT.on) { if (el) el.remove(); return; }
  const topo = document.querySelector('.topbar'); if (!topo) return;
  if (!el) { el = document.createElement('div'); el.id = 'luzes3'; el.setAttribute('aria-hidden', 'true'); topo.insertAdjacentElement('afterend', el); }
  const w = el.clientWidth || innerWidth, n = Math.max(4, Math.round(w / 78)), seg = w / n; let d = 'M0 5', b = '', k = 0;
  for (let i = 0; i < n; i++) { const x0 = i * seg; d += ` Q ${x0 + seg / 2} 27 ${x0 + seg} 5`;
    for (const t of [.2, .5, .8]) { const x = x0 + seg * t, y = 2 * (1 - t) * t * 27 + ((1 - t) ** 2 + t ** 2) * 5; b += `<g class="b c${k % 4}" style="animation-delay:-${(k * .43 % 1.6).toFixed(2)}s"><rect x="${(x - 2).toFixed(1)}" y="${(y - 1).toFixed(1)}" width="4" height="4" rx="1" fill="#4a3527"/><ellipse cx="${x.toFixed(1)}" cy="${(y + 7).toFixed(1)}" rx="3.6" ry="5"/></g>`; k++; } }
  el.innerHTML = `<svg viewBox="0 0 ${w} 34"><path d="${d}" fill="none" stroke="#4a3527" stroke-width="1.4"/>${b}</svg>`;
}
/* abertura de Natal: a porta de chocolate (abre.js) abre sozinha, com o sino de porta de loja */
function portaNatal() {
  const toca = () => { if (NT.sino || !NT.porta || NT.mudo) return; const a = nActx(); if (a && a.state === 'running') { NT.sino = true; nSom('porta'); } };
  const destrava = () => { const a = nActx(); if (a) a.resume().then(toca).catch(() => { }); if (NT.sino) ['pointerdown', 'keydown', 'touchend'].forEach(ev => removeEventListener(ev, destrava, true)); };
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => addEventListener(ev, destrava, true));
  const abriu = () => { NT.porta = true; setTimeout(() => nBrilho(20, innerWidth / 2, innerHeight * .46, 1.4), 200); toca(); const a = nActx(); if (a) a.resume().then(toca).catch(() => { }); };
  if (ABRE.on && ABRE.modo === 'natal') ABRE.porta(abriu); else ABRE.mostra('natal', { porta: abriu });
}
function aplicarNatal() {
  const on = natalOn(); if (on === NT.on) return; NT.on = on;
  document.documentElement.toggleAttribute('data-natal', on); neveNatal(on); luzesNatal();
  if (on) portaNatal();
}
const diasAteNatal = () => { const h = new Date(); const ano = h.getMonth() === 11 && h.getDate() > 25 ? h.getFullYear() + 1 : h.getFullYear(); return Math.max(0, Math.ceil((new Date(ano, 11, 25) - new Date(h.toDateString())) / 864e5)); };
const CAPA_NEVE = '<div class="capa3" aria-hidden="true"><svg viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M0 0h400v7c-8 0-9 7-17 7s-8-6-17-6-10 9-19 9-8-8-17-8-9 5-18 5-9-7-19-7-9 10-19 10-9-9-18-9-8 6-17 6-10-7-19-7-9 9-18 9-9-8-18-8-9 6-18 6-9-8-19-8-9 10-18 10-9-9-18-9-8 6-17 6-10-8-19-8-9 7-17 7-10-5-19-5Z"/></svg></div>';
/* bloco "Especial de Natal" do cardápio: sabores e combos marcados como de Natal no painel */
function areaNatal(sabCards, comboCards, travado) {
  if (!natalOn() || (!sabCards.length && !comboCards.length)) return '';
  const dn = diasAteNatal() <= 90 ? diasAteNatal() : 0;
  const estr = [[8, 62], [30, 14], [52, 38], [70, 78], [88, 30], [94, 58], [18, 88], [62, 8], [44, 70], [80, 92]].map(([x, y], i) => `<i class="estr3" style="left:${x}%;top:${y}%;animation-delay:-${i * .37}s"></i>`).join('');
  return `<section class="natal3" aria-label="Especial de Natal">${estr}
    <div class="palcoG" data-k="globo" data-globo data-fixo></div>
    <div class="cab"><small>Só nesta época</small><h2>Especial de Natal</h2><p>Sabores e combos que só aparecem no Natal.</p><p class="regra3">${natalEncerrado() ? `Os pedidos do cardápio de Natal foram até ${ddmmISO(natalRegra().ate)}.` : `Pedidos até ${ddmmISO(natalRegra().ate)} · só retirada, de ${ddmmISO(natalRegra().de)} a ${ddmmISO(natalRegra().fim)}`}</p></div>
    ${dn ? `<div class="pl"><span>${ic('tree')}Falta${dn > 1 ? 'm' : ''} ${plural(dn, 'dia')} para o Natal</span></div>` : ''}
    <button class="sopro" data-tela="chacoalhar">Chacoalhar o globo</button>
    ${sabCards.length ? `<h4>Sabores de Natal</h4><ul class="mural">${sabCards.join('')}</ul>` : ''}
    ${comboCards.length ? `<h4>Combos de Natal</h4>${travado ? '<p class="trv">Os combos entram a partir de quarta.</p>' : `<div class="combos3">${comboCards.join('')}</div>`}` : ''}
  </section>`;
}

/* =========================================================
   Privacidade (LGPD): política dentro do site, com link direto em #privacidade
   ========================================================= */
const PRIV_ATUALIZADA = '13/11/2026';
function textoPrivacidade() {
  const L = C.loja || {}; const w = digits(L.whatsapp); const wa = w ? `https://wa.me/${w.length <= 11 ? '55' + w : w}?text=${encodeURIComponent('Olá! Quero falar sobre os meus dados pessoais (LGPD).')}` : '';
  const canal = wa ? `<a href="${wa}" target="_blank" rel="noopener">WhatsApp da Dona Liz</a>` : 'WhatsApp da Dona Liz';
  return `<div class="priv3">
  <p class="hint">Atualizada em ${PRIV_ATUALIZADA}</p>
  <p>A <b>Dona Liz Cookies Artesanais</b> é a responsável pelos dados que você informa neste site. Usamos esses dados só para preparar, entregar e acompanhar o seu pedido. Não vendemos e não usamos seus dados para propaganda de outras empresas.</p>
  <h3>Quais dados coletamos</h3>
  <ul>
    <li><b>Para fazer o pedido:</b> nome, WhatsApp, endereço e bairro (se for entrega), observações, itens escolhidos, forma de pagamento e data de retirada ou entrega.</li>
    <li><b>Se você criar uma conta:</b> e-mail, senha e dia e mês do aniversário. A senha é guardada pelo Google; nós não temos acesso a ela.</li>
    <li><b>Presente de aniversário:</b> na primeira vez, pedimos pelo WhatsApp a foto de um documento só para conferir a data de nascimento. Ela não é guardada no site nem no nosso sistema e é apagada da conversa depois da conferência.</li>
    <li><b>No seu aparelho:</b> o site guarda no navegador a sua caixa, nome e WhatsApp, para você não digitar de novo, e um código anônimo que liga o aparelho aos seus pedidos. Não usamos cookies de propaganda nem de rastreamento.</li>
  </ul>
  <h3>Por que usamos (base legal)</h3>
  <ul>
    <li><b>Pedido:</b> para cumprir o que você pediu (execução de contrato, art. 7º, V da LGPD).</li>
    <li><b>Conta e aniversário:</b> com o seu consentimento, que você dá ao marcar a caixinha do cadastro (art. 7º, I). Você pode retirar quando quiser, apagando a conta.</li>
    <li><b>Conferência do documento:</b> para evitar fraude no presente (art. 7º, IX e art. 11, II, g).</li>
  </ul>
  <h3>Com quem compartilhamos</h3>
  <ul>
    <li><b>Google (Firebase):</b> guarda os pedidos e as contas. Os servidores podem ficar fora do Brasil, com as proteções exigidas pela lei.</li>
    <li><b>GitHub:</b> hospeda as páginas do site. Não recebe os dados dos pedidos.</li>
    <li><b>WhatsApp e seu banco:</b> só quando você fala com a gente ou paga com Pix.</li>
  </ul>
  <h3>Por quanto tempo guardamos</h3>
  <ul>
    <li><b>Pedidos:</b> até 5 anos, por obrigações legais e fiscais. Depois disso, são apagados ou ficam sem os seus dados pessoais.</li>
    <li><b>Conta:</b> até você pedir a exclusão.</li>
    <li><b>Foto do documento:</b> apagada logo depois da conferência.</li>
  </ul>
  <h3>Seus direitos</h3>
  <p>Pela LGPD (art. 18), você pode pedir: confirmação de que tratamos seus dados, acesso a eles, correção, exclusão, portabilidade, informação sobre com quem compartilhamos e a retirada do consentimento. É só falar com a gente pelo ${canal}. Respondemos em até 15 dias.</p>
  <p>Se tiver uma conta, você mesmo pode apagá-la na aba <b>Conta</b>. Os dados guardados no seu navegador você apaga no botão abaixo.</p>
  <h3>Segurança</h3>
  <p>O site usa conexão criptografada (HTTPS). Cada cliente só enxerga os próprios pedidos, e só a loja acessa a lista completa, com senha.</p>
  <p>Se não ficarmos de acordo, você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD), em gov.br/anpd.</p>
  </div>`;
}
function sheetPrivacidade() {
  abrirSheet(`<header class="sh-head"><h2>Privacidade e seus dados</h2><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></header>
  <div class="sh-body">${textoPrivacidade()}</div>
  <footer class="sh-foot"><button class="btn" data-act="limpar-local">Apagar dados deste aparelho</button><button class="btn primary" data-act="fechar" style="flex:1">Entendi</button></footer>`);
}
async function excluirConta() {
  if (!await ask('Excluir sua conta?', 'Apagamos seu cadastro, e-mail e aniversário. Seus pedidos continuam guardados pelo prazo da lei. Essa ação não pode ser desfeita.', 'Excluir conta')) return;
  const u = firebase.auth().currentUser; if (!u) return;
  try {
    try { const g = await db.collection('contas').doc(u.uid).collection('gaveta').get(); for (const d of g.docs) await d.ref.delete(); } catch (e) { }
    await db.collection('contas').doc(u.uid).delete();
    try { await u.delete(); } catch (e) { if (String(e && e.code).includes('requires-recent-login')) { toast('Cadastro apagado. Para remover também o login, entre de novo e exclua mais uma vez.'); await firebase.auth().signOut(); return; } }
    cart.b = null; salvar(); toast('Sua conta foi excluída.'); C.tela = 'cardapio';
    try { await firebase.auth().signOut(); } catch (e) { }
  } catch (e) { toast('Não deu para excluir agora. Tente de novo ou fale com a loja pelo WhatsApp.'); }
}

/* ---------- cardápio ---------- */
const imgCookie = (cls = '') => `<img class="ck-img ${cls}" src="${BRAND.cookie}" alt="" aria-hidden="true">`;
/* nome do sabor -> foto do portfólio. Só nome exato: "Ice Cookie Nutella" não pode aparecer com a foto do Nutella */
const chaveFoto = nome => ({ 'tradicional': 'tradicional', 'ferrero rocher': 'ferrero', 'ferrero': 'ferrero', 'galak': 'galak', 'nutella': 'nutella', 'ovomaltine': 'ovomaltine', 'laka dark': 'lakadark', 'laka': 'lakadark' })[norm(nome).replace(/^cookie\s+/, '').replace(/\s+/g, ' ').trim()] || '';
/* foto enviada pelo app manda: mini vem em publico/fotos e a grande em publico/foto-<id>, carregada quando aparece */
const idPorNome = nome => { const n = norm(nome).replace(/\s+/g, ' ').trim(); const x = ((C.loja && C.loja.sabores) || []).find(v => norm(v.nome).replace(/\s+/g, ' ').trim() === n); return x ? x.id : ''; };
const fotoAppDe = nome => { const id = idPorNome(nome); const f = id && C.fotos[id]; return f && f.mini ? { id, ...f } : null; };
const GR = {}; const GR_PED = {};
function grandeApp(f) {
  const g = GR[f.id]; if (g && g.v === f.v) return g.img;
  if (db && GR_PED[f.id] !== f.v) { GR_PED[f.id] = f.v;
    db.doc('publico/foto-' + f.id).get().then(d => { const x = d.exists ? d.data() : null; if (!x || !x.img) return; GR[f.id] = { v: x.v, img: x.img }; document.querySelectorAll(`img[data-fg="${f.id}"]`).forEach(i => { i.src = x.img; }); }).catch(() => { GR_PED[f.id] = 0; }); }
  return '';
}
const fgAttr = nome => { const f = fotoAppDe(nome); return f ? ` data-fg="${f.id}"` : ''; };
const fotoSab = nome => { const f = fotoAppDe(nome); if (f) return grandeApp(f) || f.mini; const k = chaveFoto(nome); return k ? `img/${k}-mini.webp` : ''; };
const srcSab = nome => { const f = fotoAppDe(nome); if (f) return f.mini; const k = chaveFoto(nome); return k ? `img/${k}-mini.webp` : receitaDe(nome) ? `img/s3-${receitaDe(nome)}.webp` : BRAND.cookie; };
const imgSab = (nome, cls = '') => `<img class="sab-img ${cls}" src="${srcSab(nome)}" alt="" aria-hidden="true">`;
const imgsCombo = c => (c.tipo === 'livre' ? (C.loja.sabores || []).filter(s => s.max > 0).map(s => s.nome) : (c.itens || []).map(i => (sabPub(i.saborId) || i).nome)).slice(0, 3);
/* fichas dos sabores (texto do portfólio). Ficam guardadas aqui: quando o sabor entrar no cardápio, a ficha aparece sozinha */
const FICHAS = [
  ['ninho com nutella', 'Massa de chocolate com cacau 70%, recheada com brigadeiro de Ninho e Nutella. Finalizada com chocolate branco e ao leite. A combinação perfeita entre cremosidade e intensidade!'],
  ['red nutella', 'Massa vermelha de chocolate com um delicado toque de amêndoas, recheada com Nutella. Um cookie apaixonante, feito para surpreender!'],
  ['ferrero', 'Massa de cacau 100% com avelãs, recheada com brigadeiro de Nutella e avelã. Finalizada com chocolate 50% e bombom Ferrero Rocher. Sofisticação em cada mordida!'],
  ['nutella', 'Massa de cookie com chocolate meio amargo e um generoso recheio de Nutella. Simplesmente impossível resistir!'],
  ['tradicional', 'Massa amanteigada com gotas de chocolate meio amargo. O clássico que conquista na primeira mordida!'],
  ['ovomaltine', 'Massa de chocolate intenso com recheio cremoso de brigadeiro de chocolate e o irresistível toque crocante de Ovomaltine.'],
  ['nova york', 'Uma explosão de chocolates! Massa amanteigada recheada de gotas de chocolate blend, ao leite e nobre 50%. Para os verdadeiros chocólatras!'],
  ['pimenta', 'Massa de cacau 100% com chocolate blend, um toque de rum e pimenta dedo-de-moça. Recheada com brigadeiro intenso de chocolate e pimenta. Uma experiência ousada para paladares aventureiros!'],
  ['brigadeiro', 'Massa de chocolate com gotas de chocolate meio amargo e um recheio cremoso de brigadeiro de chocolate. Um clássico da confeitaria em versão cookie!'],
  ['kinder', 'Massa com gotas de chocolate branco e blend 50%, recheada com um irresistível creme de Kinder Bueno. O sabor que transforma qualquer momento em uma experiência deliciosa!'],
  ['galak', 'Massa amanteigada com leite em pó, recheada com brigadeiro de Galak e chocolate Galak. Uma experiência irresistivelmente cremosa para quem ama chocolate branco!'],
  ['laka', 'Massa de chocolate intenso com cacau black 100%, recheada com brigadeiro de Laka e finalizada com um pedaço de chocolate Laka. O contraste perfeito entre o intenso e o cremoso!'],
  ['caramelo', 'Massa amanteigada com gotas de chocolate 50% e lascas de caramelo, finalizada com flor de sal. O equilíbrio perfeito entre o doce, o chocolate e um toque salgado surpreendente!'],
  ['pacoca', 'Massa amanteigada com paçoquinha, recheada com brigadeiro de paçoca e finalizada com mais paçoquinha. Um abraço de sabor para quem ama amendoim!'],
  ['maracuja', 'Massa de chocolate com cacau 70%, recheada com brigadeiro de maracujá in natura e ganache de chocolate blend 50%. Uma combinação marcante entre o azedinho da fruta e a intensidade do chocolate!'],
  ['prestigio', 'Massa de chocolate com cacau 50%, recheada com um delicioso creme de coco. A combinação clássica de chocolate e coco que conquista corações!'],
  ['nha benta', 'Massa amanteigada com recheio de marshmallow macio e chocolate blend 50%. Uma combinação delicada, cremosa e cheia de nostalgia!'],
  ['bala baiana', 'Massa com chocolate branco e coco ralado, recheada com um delicioso creme de leite condensado, leite em pó e coco em flocos. Uma releitura irresistível de um dos doces mais amados da confeitaria!'],
  ['cheesecake', 'Massa amanteigada com geleia de frutas vermelhas, recheada com cream cheese cremoso e mais geleia. O equilíbrio perfeito entre a delicadeza do cheesecake e a intensidade das frutas!']
];
const fichaSab = s => { if (String(s.descricao || '').trim()) return String(s.descricao).trim(); const n = norm(s.nome).replace(/\s+/g, ' '); const f = FICHAS.find(([k]) => n.includes(k)); return f ? f[1] : ''; };
/* ---------- combo "cliente escolhe" ---------- */
let PK = null;
/* fotos do combo enviadas pelo app: a capa (mini) vem em publico/fotos como cb_<id>; as grandes em publico/cfoto-<k>, buscadas ao abrir a ficha */
const capaCombo = c => { const f = C.fotos['cb_' + c.id]; return f && f.mini ? f.mini : ''; };
const GC = {}; const GC_PED = {};
function fotoComboGrande(f) {
  const g = GC[f.k]; if (g && g.v === f.v) return g.img;
  if (db && GC_PED[f.k] !== f.v) { GC_PED[f.k] = f.v;
    db.doc('publico/cfoto-' + f.k).get().then(d => { const x = d.exists ? d.data() : null; if (!x || !x.img) return; GC[f.k] = { v: x.v, img: x.img };
      document.querySelectorAll(`img[data-cf="${f.k}"]`).forEach(i => { i.src = x.img; i.closest('.sl').classList.remove('carregando'); }); }).catch(() => { GC_PED[f.k] = 0; }); }
  return '';
}
function addComboFixo(id) {
  const c = comboPub(id); if (!c) return false;
  if (maxCombo(c) <= 0) { toast('Esse combo esgotou.'); return false; }
  const l = cart.c.find(x => x.comboId === id); if (l) l.qtd++; else cart.c.push({ key: uid(), comboId: id, qtd: 1 });
  salvar(); toast(`${c.nome} na caixa.`); return true;
}
function abrirCombo(id) {
  const c = comboPub(id); if (!c) return;
  /* caixa para montar sem fotos nem descrição: vai direto para a escolha dos sabores, como sempre */
  if (c.tipo === 'livre' && !(c.fotos || []).length && !c.texto) { PK = { comboId: id, escolha: {} }; return sheetCombo(); }
  sheetComboInfo(id);
}
/* ficha do combo: fotos escolhidas no app, descrição e o que vem na caixa */
function sheetComboInfo(id) {
  const c = comboPub(id); if (!c) return; const L = C.loja; const fotos = c.fotos || []; const capa = capaCombo(c);
  const livre = c.tipo === 'livre'; const esg = livre ? L.sabores.reduce((a, s) => a + Math.max(0, sobra(s.id)), 0) < c.qtdLivre : maxCombo(c) <= 0;
  const nCk = livre ? c.qtdLivre : c.itens.reduce((a, x) => a + x.qtd, 0);
  const topo = fotos.length
    ? `<div class="gal3w"><div class="gal3" id="gal3" tabindex="0" aria-label="Fotos do combo">${fotos.map((f, i) => { const g = fotoComboGrande(f); const src = g || (i === 0 ? capa : ''); return `<div class="sl${g ? '' : ' carregando'}">${src ? `<img data-cf="${f.k}" src="${src}" alt="Foto ${i + 1} de ${esc(c.nome)}">` : `<img data-cf="${f.k}" alt="Foto ${i + 1} de ${esc(c.nome)}">`}</div>`; }).join('')}</div>
        ${fotos.length > 1 ? `<div class="dots3" aria-hidden="true">${fotos.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div><span class="cont3" id="cont3">1/${fotos.length}</span>` : ''}
        <button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></div>`
    : `<div class="ficha3-img cb3"><span class="pilha3">${(c.itens && c.itens.length === 1 && nCk > 1 ? Array(Math.min(nCk, 3)).fill(imgsCombo(c)[0]) : imgsCombo(c)).map(n => `<img src="${srcSab(n)}" alt="">`).join('')}</span><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></div>`;
  const html = `${topo}
  <div class="sh-body ficha3"><h2>${esc(c.nome)}</h2>
    <div class="row" style="justify-content:space-between;align-items:center;gap:10px"><span class="pc3">${fmt(c.preco)}</span><span class="disp3">${livre ? `Monte com ${plural(nCk, 'cookie')}` : plural(nCk, 'cookie')}</span></div>
    ${c.texto ? `<h3>Sobre o combo</h3><p>${esc(c.texto)}</p>` : ''}
    ${livre ? `<h3>Como funciona</h3><p>Você escolhe ${plural(nCk, 'cookie')} entre os sabores disponíveis, do jeito que quiser.</p>`
      : `<h3>O que vem</h3><div class="fs" style="gap:0">${c.itens.map(i => { const s = sabPub(i.saborId) || i; return `<div class="cat-row"><div class="sab-ico sm">${imgSab(s.nome, 'sm')}</div><div class="main"><div class="t">${esc(s.nome)}</div></div><b class="qx3">${i.qtd}×</b></div>`; }).join('')}</div>`}
  </div>
  <footer class="sh-foot">${esg ? '<button class="btn" data-act="fechar">Esgotado · voltar ao cardápio</button>'
    : livre ? `<button class="btn primary" data-act="combo-montar" data-id="${id}" style="flex:1" ${podeItem(c) ? '' : 'disabled'}>Montar minha caixa · ${fmt(c.preco)}</button>`
    : `<button class="btn primary" data-act="combo-add" data-id="${id}" style="flex:1" ${podeItem(c) ? '' : 'disabled'}>${ic('plus')} Adicionar · ${fmt(c.preco)}</button>`}</footer>`;
  abrirSheet(html);
  const g = $('#gal3', sheetEl); if (g && fotos.length > 1) g.addEventListener('scroll', () => { const i = Math.round(g.scrollLeft / g.clientWidth); sheetEl.querySelectorAll('.dots3 i').forEach((d, k) => d.classList.toggle('on', k === i)); const ct = $('#cont3', sheetEl); if (ct) ct.textContent = `${i + 1}/${fotos.length}`; }, { passive: true });
}
function sheetCombo() {
  const c = comboPub(PK.comboId); const tot = Object.values(PK.escolha).reduce((a, b) => a + b, 0); const uso = usoPorSabor();
  const falta = c.qtdLivre - tot; const vagas = []; for (const [id, q] of Object.entries(PK.escolha)) for (let i = 0; i < q; i++) vagas.push((sabPub(id) || {}).nome || '');
  const html = (`<header class="sh-head"><h2>${esc(c.nome)}</h2><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></header>
  <div class="sh-body"><p class="hint" style="margin:0">Escolha ${plural(c.qtdLivre, 'cookie')} do jeito que quiser · <b>${fmt(c.preco)}</b></p>
  ${c.qtdLivre <= 8 ? `<div class="vagas3" style="--n:${c.qtdLivre}">${Array.from({ length: c.qtdLivre }, (_, i) => vagas[i] !== undefined ? `<span class="vg"><img src="${srcSab(vagas[i])}" alt=""></span>` : `<span class="vg livre">${i + 1}</span>`).join('')}</div>` : ''}
  <div class="prog3"><i style="width:${Math.round(tot / c.qtdLivre * 100)}%"></i></div>
  <div class="row" style="justify-content:space-between;font-size:13px;font-weight:700"><span class="muted">${tot} de ${c.qtdLivre} escolhidos</span>${falta ? `<span style="color:var(--gold)">${falta === 1 ? 'falta 1' : 'faltam ' + falta}</span>` : '<span style="color:var(--ok)">caixa completa!</span>'}</div>
  <div class="fs" style="gap:0">${C.loja.sabores.filter(s => s.max > 0).map(s => { const q = PK.escolha[s.id] || 0; const pode = s.max - (uso[s.id] || 0) - q > 0; return `<div class="cat-row"><div class="sab-ico sm">${imgSab(s.nome, 'sm')}</div><div class="main"><div class="t">${esc(s.nome)}</div><div class="s">${(() => { const r = s.max - (uso[s.id] || 0) - q; return r <= 0 ? 'Sem mais disponíveis' : r <= 3 ? `<b style="color:var(--warn)">Só mais ${r}</b>` : `${qtdTxt(r)} disponíveis`; })()}</div></div>
    <div class="stepper ${q ? 'on' : 'zero'}"><button data-act="pk" data-id="${s.id}" data-d="-1" aria-label="Menos ${esc(s.nome)}" ${q ? '' : 'disabled'}>${ic('minus')}</button><input readonly tabindex="-1" value="${q}"><button data-act="pk" data-id="${s.id}" data-d="1" aria-label="Mais ${esc(s.nome)}" ${tot >= c.qtdLivre || !pode ? 'disabled' : ''}>${ic('plus')}</button></div></div>`; }).join('')}
  </div></div><footer class="sh-foot"><div class="sh-total"><span>${esc(c.nome)}</span><strong>${fmt(c.preco)}</strong></div><div class="btns"><button class="btn primary" data-act="pk-ok" ${tot === c.qtdLivre ? '' : 'disabled'}>${falta ? `Escolha mais ${plural(falta, 'cookie')}` : 'Colocar na caixa'}</button></div></footer>`);
  if (sheetEl && sheetEl._combo === PK.comboId) { const b = $('.sh-body', sheetEl); const y = b ? b.scrollTop : 0; morfa($('.sheet', sheetEl), html); const nb = $('.sh-body', sheetEl); if (nb) nb.scrollTop = y; }
  else { abrirSheet(html); sheetEl._combo = PK.comboId; }
}

/* ---------- carrinho e checkout ---------- */
function linhasCarrinho() {
  const L = [];
  for (const [id, q] of Object.entries(cart.s)) { const s = sabPub(id); if (s && q) L.push({ k: 's:' + id, img: s.nome, nome: s.nome, sub: '', q, preco: s.preco, stepper: true, id, resta: sobra(id) }); }
  for (const l of cart.c) { const c = comboPub(l.comboId); if (!c) continue; L.push({ k: 'c:' + l.key, img: imgsCombo(c)[0] || '', combo: true, nome: c.nome, sub: c.tipo === 'livre' ? Object.entries(l.escolha).map(([i, q]) => `${q}× ${(sabPub(i) || {}).nome || ''}`).join(', ') : c.descricao, q: l.qtd, preco: c.preco, stepper: c.tipo !== 'livre', key: l.key, resta: c.tipo === 'livre' ? 0 : maxCombo(c) }); }
  const b = brindeNoCarrinho(); if (b) L.push({ k: 'b', img: b.nome, nome: b.nome, sub: 'Presente de aniversário', q: 1, preco: 0, brinde: true });
  if (cart.cup && cupomValeCookies()) for (const [id, q] of Object.entries(cookiesCupom())) { const s = sabPub(id); if (s) L.push({ k: 'cp:' + id, img: s.nome, nome: `${q}× ${s.nome}`, sub: `Cupom ${cart.cup.d.codigo}`, q, preco: 0, brinde: true }); }
  return L;
}
function blocoCupom(t) {
  const c = cart.cup;
  if (!(C.loja && C.loja.temCupons) && !(c && c.d) && !Object.keys(C.gaveta || {}).length && !pendGaveta()) return '';   /* o campo só aparece quando a loja tem cupom valendo */
  const gv = Object.keys(C.gaveta || {}).filter(k => situacaoGaveta(k).ok), pend = !logado() && pendGaveta();
  const daGaveta = gv.length ? `<div class="gav-mini">${gv.map(k => `<button class="gav-chip" data-act="gav-usar" data-id="${esc(k)}">${ic('tag')}<span><b>${esc(k)}</b>${esc((C.gavCup[k] || {}).descricao || '')}</span><em>Usar</em></button>`).join('')}</div>` : '';
  const esperando = pend ? `<div class="cup-conta"><p class="cup-msg">Você tem o cupom <b>${esc(pend)}</b> esperando. Crie sua conta para guardar e usar.</p><button class="btn primary sm" data-act="gav-criar">${ic('user')} Criar conta</button></div>` : '';
  if (!c || !c.d) return `<section class="fs cup3"><h3>Cupom</h3>${daGaveta}${esperando}<div class="cup-in"><input id="d-cupom" value="${esc(C.cupDig != null ? C.cupDig : (c && c.digitado) || '')}" placeholder="Código do cupom" aria-label="Código do cupom" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20"><button class="btn" data-act="cupom-aplicar" ${C.cupBusca ? 'disabled' : ''}>${C.cupBusca ? 'Conferindo…' : 'Aplicar'}</button></div>${c && c.erro ? `<p class="cup-msg ruim">${esc(c.erro)}</p>` : ''}</section>`;
  const e = t.cup, cp = c.d;
  let msg = '';
  if (e.motivo) msg = `<p class="cup-msg ruim">${esc(e.motivo)}</p>`;
  else if (e.pend === 'CONTA') msg = `<div class="cup-conta"><p class="cup-msg">Este cupom é só para clientes cadastrados. Crie sua conta ou entre para usar.</p><button class="btn primary" data-act="cupom-conta">${ic('user')} Criar conta ou entrar</button></div>`;
  else if (e.pend) { const alvo = cp.alvoId && cp.tipo !== 'cookie' && (cp.alvoTipo === 'combo' ? comboPub(cp.alvoId) : sabPub(cp.alvoId)); msg = `<div class="cup-conta"><p class="cup-msg">${esc(e.pend)}</p>${alvo && podeItem(alvo) ? `<button class="btn primary sm" data-act="${cp.alvoTipo === 'combo' ? 'combo' : 'sq'}" data-id="${esc(cp.alvoId)}" data-d="1">${ic('plus')} Colocar ${esc(cp.alvoNome || 'na caixa')}</button>` : ''}</div>`; }
  else if (e.falta) msg = `<p class="cup-msg">Faltam <b>${fmt(e.falta)}</b> em produtos para usar este cupom (mínimo ${fmt(+cp.minimo)}).</p>`;
  else if (cp.tipo !== 'cookie') msg = `<p class="cup-msg bom">${ic('check')} Desconto de ${fmt(t.cupDesc)} aplicado.</p>`;
  let escolha = '';
  if (e.ok && cp.tipo === 'cookie' && !cp.saborId) {
    const tot = +cp.qtd || 1, esc0 = c.esc || {}, ja = Object.values(esc0).reduce((a, b) => a + b, 0);
    const opcoes = (C.loja.sabores || []).filter(s => s.max > 0 && (!s.natal || natalOn()));
    escolha = `<p class="cup-msg ${ja === tot ? 'bom' : ''}">${ja === tot ? `${ic('check')} ${tot > 1 ? 'Cookies grátis escolhidos' : 'Cookie grátis escolhido'}.` : `Escolha ${tot > 1 ? `seus ${tot} cookies grátis` : 'seu cookie grátis'}: ${ja} de ${tot}`}</p>
      <div class="cup-esc">${opcoes.map(s => { const q = esc0[s.id] || 0; const pode = ja < tot && sobra(s.id) > 0; return `<div class="cup-op ${q ? 'on' : ''}"><span class="cr-img">${imgSab(s.nome)}</span><span class="nm">${esc(s.nome)}</span>${q ? `<div class="stepper"><button data-act="cupom-esc" data-id="${s.id}" data-d="-1" aria-label="Menos ${esc(s.nome)}">${ic('minus')}</button><input readonly tabindex="-1" value="${q}"><button data-act="cupom-esc" data-id="${s.id}" data-d="1" aria-label="Mais ${esc(s.nome)}" ${pode ? '' : 'disabled'}>${ic('plus')}</button></div>` : `<button class="btn sm" data-act="cupom-esc" data-id="${s.id}" data-d="1" ${pode ? '' : 'disabled'}>Escolher</button>`}</div>`; }).join('')}</div>`;
  } else if (e.ok && cp.tipo === 'cookie') msg = `<p class="cup-msg bom">${ic('check')} ${esc(cp.descricao || 'Cookie grátis')} no seu pedido.</p>`;
  const exi = Array.isArray(cp.exigencias) && cp.exigencias.length ? `<p class="cup-exi">Exigências: ${cp.exigencias.map(esc).join(' · ')}</p>` : '';
  return `<section class="fs cup3"><h3>Cupom</h3><div class="cup-ok ${e.ok ? '' : 'off'}"><span class="cup-tag">${ic('tag')}<b>${esc(cp.codigo)}</b></span><span class="cup-d">${esc(cp.descricao || '')}</span><button class="cup-x" data-act="cupom-tirar" aria-label="Tirar o cupom">${ic('x')}</button></div>${msg}${exi}${escolha}</section>`;
}
function lerCampos() {
  const v = id => { const e = $('#' + id); return e ? e.value : null; };
  if (v('d-nome') !== null) dados.nome = v('d-nome').trim();
  if (v('d-telefone') !== null) dados.telefone = v('d-telefone').trim();
  if (v('d-endereco') !== null) dados.endereco = v('d-endereco').trim();
  if (v('d-bairro-outro') !== null) dados.bairro = v('d-bairro-outro').trim();
  if (v('d-obs') !== null) ck.obs = v('d-obs').trim();
  salvar();
}
async function enviar() {
  lerCampos(); const L = C.loja; const t = totais();
  const erro = (m, foco) => { toast(m); if (foco) mostraErro(foco); };
  if (natalCarrinho()) ck.tipo = 'retirada';
  if (!podePedir()) return erro(feriasOn() ? 'Estamos de férias. Os pedidos voltam junto com a gente.' : 'Os pedidos estão pausados no momento.');
  if (natalCarrinho() && natalEncerrado()) return erro(`Os pedidos do cardápio de Natal foram até ${ddmmISO(natalRegra().ate)}.`);
  if (!t.n) return erro('Sua caixa está vazia.');
  if (dados.nome.length < 2) return erro('Digite seu nome.', 'd-nome');
  if (digits(dados.telefone).length < 10) return erro('Digite seu WhatsApp com DDD.', 'd-telefone');
  if (!ck.data) return erro('Escolha o dia.', 'p-dia');
  if (faixasDe(ck.data).length && !ck.faixa) return erro(ck.tipo === 'retirada' ? 'Escolha o horário de retirada.' : 'Escolha o período da entrega.', 'p-hora');
  if (ck.tipo === 'entrega' && !dados.bairro) return erro('Escolha o bairro.', 'd-bairro');
  if (ck.tipo === 'entrega' && dados.endereco.length < 5) return erro('Digite o endereço da entrega.', 'd-endereco');
  if (cart.cup && cart.cup.d) {
    const d = await buscarCupom(cart.cup.d.codigo).catch(() => undefined);
    if (d === null) { cart.cup = null; salvar(); render(); return erro('Esse cupom não existe mais. Tiramos do pedido.'); }
    if (d) { cart.cup.d = d; salvar(); }
    const tc = totais(); render();
    if (tc.cup.motivo) return erro(tc.cup.motivo + ' Tire o cupom para continuar.');
    if (tc.cup.pend === 'CONTA') return erro('Este cupom é só para clientes cadastrados. Crie sua conta ou entre — ou tire o cupom.');
    if (tc.cup.pend) return erro(tc.cup.pend.replace(/\.$/, '') + ' — ou tire o cupom.');
    if (tc.cup.falta) return erro(`Faltam ${fmt(tc.cup.falta)} para usar o cupom. Adicione mais cookies ou tire o cupom.`);
    if (d && d.tipo === 'cookie' && !d.saborId && Object.values(cookiesCupom()).reduce((a, b) => a + b, 0) !== (+d.qtd || 1)) return erro('Escolha o cookie grátis do cupom.');
  }
  for (const [id, q] of Object.entries(usoPorSabor())) { const s = sabPub(id); if (!s || q > s.max) return erro(`Não temos ${q} de ${s ? s.nome : 'um dos sabores'} disponíveis. Ajuste a sua caixa.`); }
  if (!C.uid) { try { await firebase.auth().signInAnonymously(); C.uid = firebase.auth().currentUser.uid; assinarPedidos(); } catch (e) { return erro('Não conseguimos conectar. Confira sua internet e tente de novo.'); } }
  const itens = [];
  for (const [id, q] of Object.entries(cart.s)) { const s = sabPub(id); if (s && q) itens.push({ tipo: 'sabor', refId: id, nome: s.nome, precoUnit: s.preco, qtd: q }); }
  for (const l of cart.c) { const c = comboPub(l.comboId); if (!c) continue; itens.push(c.tipo === 'livre' ? { tipo: 'combo', fixo: false, refId: c.id, nome: c.nome, precoUnit: c.preco, qtd: 1, sabores: Object.entries(l.escolha).filter(([, q]) => q > 0).map(([i, q]) => ({ saborId: i, nome: (sabPub(i) || {}).nome || '', qtd: q })) } : { tipo: 'combo', fixo: true, refId: c.id, nome: c.nome, precoUnit: c.preco, qtd: l.qtd, sabores: c.itens.map(i => ({ saborId: i.saborId, nome: i.nome, qtd: i.qtd * l.qtd })) }); }
  const pres = brindeNoCarrinho();
  if (pres) { if (C.anon !== false || !situacaoBrinde().ok) { cart.b = null; salvar(); render(); return erro('O presente de aniversário não está mais liberado. Tiramos da caixa.'); } itens.push({ tipo: 'sabor', refId: pres.id, nome: pres.nome + ' (presente de aniversário)', precoUnit: 0, qtd: 1, brinde: 'aniversario' }); }
  const tf = totais(), cupOk = !!(tf.cup && tf.cup.ok);
  if (cupOk && tf.cup.cp.tipo === 'cookie') for (const [id, q] of Object.entries(cookiesCupom())) { const s = sabPub(id); if (s) itens.push({ tipo: 'sabor', refId: id, nome: `${s.nome} (cupom ${tf.cup.cp.codigo})`, precoUnit: 0, qtd: q, cupom: true }); }
  const p = {
    uid: C.uid, origem: 'app', status: 'novo', pago: false, numero: 0, cliente: dados.nome, telefone: dados.telefone,
    dataPedido: todayISO(), dataEntrega: ck.data, horaEntrega: '', periodo: ck.faixa || '', tipoEntrega: ck.tipo,
    endereco: ck.tipo === 'entrega' ? dados.endereco : '', bairro: ck.tipo === 'entrega' ? dados.bairro : '',
    taxaEntrega: t.taxa, taxaPendente: t.taxaPendente, desconto: round2(tf.desconto + tf.cupDesc),
    descontoMotivo: [tf.desconto ? '5% pedido antecipado (seg/ter)' : '', cupOk ? `Cupom ${tf.cup.cp.codigo}: ${tf.cup.cp.descricao || ''}` : ''].filter(Boolean).join(' + '),
    pagamento: ck.pagamento, obs: ck.obs, itens, criadoEm: Date.now()
  };
  if (pres) p.brinde = 'aniversario';
  if (cupOk) p.cupom = { codigo: tf.cup.cp.codigo, tipo: tf.cup.cp.tipo, valor: +tf.cup.cp.valor || 0 };
  C.envioId = C.envioId || uid(); C.enviando = true; render();
  const aviso = setTimeout(() => toast('Ainda enviando… não feche esta página.'), 8000);
  try {
    await db.collection('pedidos').doc(C.envioId).set(p);
    clearTimeout(aviso);
    C.ultimo = { ...p, id: C.envioId }; C.envioId = null; C.enviando = false;
    cart = { s: {}, c: [] }; salvar(); C.secao = 'sabores'; C.tela = 'enviado'; render(); confete(); if (NT.on) { nSom('natal'); [0, 350, 800, 1400].forEach((ms, i) => setTimeout(() => nBrilho(26, innerWidth * [.5, .22, .78, .5][i], innerHeight * [.3, .22, .26, .4][i], 1.5), ms)); }
  } catch (e) {
    clearTimeout(aviso); C.enviando = false; render();
    toast(e && e.code === 'permission-denied' ? 'O pedido não foi aceito. Atualize a página e tente de novo.' : `Não deu para enviar agora. Confira a internet e ${TOQUE ? 'toque' : 'clique'} em Enviar de novo.`);
  }
}
/* Pix: o QR só aparece com o pedido confirmado e o valor fechado */
const PIX_CIDADE = 'Bom Jesus dos Perdões';
function pixDoPedido(p) {
  const L = C.loja; if (!p || p.pagamento !== 'pix' || !L || !L.pix || !L.pix.chave || p.pago || p.taxaPendente || ['novo', 'cancelado'].includes(p.status)) return '';
  const v = valorPedido(p); if (!(v > 0)) return '';
  return pixPayload({ chave: L.pix.chave, nome: L.pix.titular || 'Dona Liz Cookies', cidade: L.pix.cidade || PIX_CIDADE, valor: v, txid: p.numero ? 'DL' + pad(p.numero) : 'DL' + String(p.id || '').slice(0, 12) });
}
function blocoPix(p) {
  const L = C.loja; if (!p || p.pagamento !== 'pix' || !L || !L.pix || !L.pix.chave) return '';
  if (valorPedido(p) <= 0 && !p.taxaPendente) return ''; // presente de aniversário sozinho: nada a pagar
  if (p.pago) return `<section class="fs pix3 ok"><div class="pago3">${ic('check')}<div><b>Pagamento recebido</b><span>Obrigado! Seu Pix já foi confirmado.</span></div></div></section>`;
  if (p.status === 'cancelado') return '';
  const code = pixDoPedido(p);
  if (!code) return `<section class="fs pix3"><h3>${ic('pix')} Pagamento por Pix</h3><p class="hint" style="margin:0">Assim que a Dona Liz confirmar o pedido${p.taxaPendente ? ' e a taxa de entrega' : ''}, o QR Code do Pix aparece aqui com o valor certinho. Não precisa recarregar a página.</p></section>`;
  return `<section class="fs pix3"><h3>${ic('pix')} Pague com Pix</h3>
    <div class="qr-wrap">${QR.svg(code)}</div>
    <div class="valor3"><span>Valor</span><b>${fmt(valorPedido(p))}</b></div>
    <button class="btn primary" data-act="copiar-pixcode" data-id="${esc(p.id || '')}">${ic('copy')} Copiar código Pix</button>
    <p class="hint" style="margin:0;text-align:center">No app do banco, escolha <b>Pix › Ler QR Code</b> ou <b>Pix Copia e Cola</b>. O valor e o nome de quem recebe já vêm preenchidos${L.pix.titular ? ` (<b>${esc(L.pix.titular)}</b>)` : ''}.</p>
    <p class="hint" style="margin:0;text-align:center">Depois de pagar, se puder, mande o comprovante no WhatsApp.</p></section>`;
}
const valorPedido = p => Math.max(0, (p.itens || []).reduce((s, i) => s + i.qtd * i.precoUnit, 0) - (+p.desconto || 0) + (p.tipoEntrega === 'entrega' ? (+p.taxaEntrega || 0) : 0));
function waLink(p, motivo) {
  const t = `Olá! ${motivo || 'Sobre o meu pedido'}${p.numero ? ' #' + pad(p.numero) : ''} · ${p.cliente} · ${p.tipoEntrega === 'entrega' ? 'entrega' : 'retirada'} ${wdShort(p.dataEntrega)} ${ddmm(p.dataEntrega)}${p.periodo ? ' (' + p.periodo + ')' : ''}`;
  return `https://wa.me/55${C.loja.whatsapp}?text=${encodeURIComponent(t)}`;
}
const ST = { novo: ['Recebido', 'Aguardando confirmação', 'acc'], confirmado: ['Confirmado', 'Estamos preparando', 'info'], parcial: ['Confirmado', 'Parte já entregue', 'info'], entregue: ['Entregue', 'Bom apetite!', 'ok'], cancelado: ['Cancelado', '', 'bad'] };
function pedidoCard(p, aberto) {
  const st = ST[p.status] || ST.novo; const passos = ['novo', 'confirmado', 'entregue']; const at = p.status === 'parcial' ? 1 : passos.indexOf(p.status);
  return `<article class="card meu-ped"><div class="row"><div style="flex:1"><div class="ped-num">${p.numero ? 'Pedido #' + pad(p.numero) : 'Pedido enviado'} · ${fmtDate(p.dataPedido)}</div>
    <div class="t">${p.tipoEntrega === 'entrega' ? 'Entrega' : 'Retirada'} ${wdLong(p.dataEntrega).replace('-', '\u2011')} ${ddmm(p.dataEntrega)}${p.periodo ? ' · ' + esc(p.periodo) : ''}</div></div><span class="pill ${st[2]}">${st[0]}</span></div>
    ${p.status !== 'cancelado' ? `<div class="passos">${['Recebido', 'Confirmado', p.tipoEntrega === 'entrega' ? 'Entregue' : 'Retirado'].map((n, i) => `<div class="passo ${i <= at ? 'on' : ''}"><i></i><span>${n}</span></div>`).join('')}</div>` : ''}
    <div class="s">${(p.itens || []).map(i => `${i.qtd}× ${esc(i.nome)}`).join(' · ')}</div>
    <div class="row"><b class="money" style="flex:1">${fmt(valorPedido(p))}${p.taxaPendente ? ' + taxa' : ''}</b>${valorPedido(p) <= 0 && !p.taxaPendente ? '<span class="pill ok">Presente · nada a pagar</span>' : `<span class="pill ${p.pago ? 'ok' : 'warn'}">${p.pago ? 'Pago' : 'Pagamento pendente'} · ${p.pagamento === 'pix' ? 'Pix' : 'Dinheiro'}</span>`}</div>
    ${!aberto && pixDoPedido(p) ? `<button class="btn primary sm" data-act="pix-qr" data-id="${esc(p.id || '')}" style="align-self:flex-start">${ic('pix')} Pagar com Pix · ${fmt(valorPedido(p))}</button>` : ''}
    ${!aberto && p.status !== 'cancelado' && p.status !== 'entregue' ? `<div class="row">${C.loja && C.loja.whatsapp ? `<a class="btn sm" href="${waLink(p, 'Quero alterar o meu pedido')}" target="_blank" rel="noopener">${ic('wa')} Alterar pelo WhatsApp</a>` : ''}${p.status === 'novo' ? `<button class="btn sm ghost danger" data-act="cancelar" data-id="${p.id}">Cancelar pedido</button>` : ''}</div>` : ''}
  </article>`;
}
function tPedidos() {
  const l = Object.values(C.pedidos).sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
  return `${l.length ? l.map(p => (pedidoBrinde(p) && p.status === 'novo' ? avisoDoc(true) : '') + pedidoCard(p)).join('') : `<div class="card empty"><strong>Nenhum pedido ainda</strong>Os pedidos feitos neste celular aparecem aqui.<div><button class="btn primary" data-act="ir" data-t="cardapio">Ver cardápio</button></div></div>`}
  <p class="hint" style="text-align:center">Os pedidos ficam salvos neste navegador.</p>`;
}

/* ---------- janelas ---------- */
let sheetEl = null;
function confete() {
  if (REDUZ) return; const box = document.createElement('div'); box.className = 'confete';
  const cores = ['#5a2814', '#c46f12', '#e8b77c', '#f1e9de', '#8a4a24'];
  for (let i = 0; i < 34; i++) { const s = document.createElement('i'); const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 160; s.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 60}px;--r:${Math.random() * 540 - 270}deg;background:${cores[i % 5]};${i % 3 ? '' : 'border-radius:50%;'}`; box.appendChild(s); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 1300);
}

/* ---------- eventos ---------- */
/* guarda o que está sendo digitado no cupom, para não sumir se a tela atualizar no meio */
document.addEventListener('input', e => { if (e.target && e.target.id === 'd-cupom') C.cupDig = e.target.value; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'd-cupom') { e.preventDefault(); const b = document.querySelector('[data-act=cupom-aplicar]'); if (b) b.click(); } });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (NT.on) { NT.x = e.clientX; NT.y = e.clientY;
    if (a === 'natal-som') { NT.mudo = !NT.mudo; try { localStorage.setItem('dl_natal_mudo', NT.mudo ? '1' : '0'); } catch (_) { } renderTopo(); if (!NT.mudo) nSom('liga'); toast(NT.mudo ? 'Sons desligados' : 'Sons ligados'); return; }
    if (a === 'sq') { if (+b.dataset.d > 0) { if (sobra(id) > 0) { nSom('add'); nBrilho(9); } } else nSom('menos'); }
    else if (['combo', 'ficha', 'brinde'].includes(a)) nSom('abre');
    else if (['combo-add', 'pk-ok', 'brinde-escolher'].includes(a)) { nSom('kit'); nBrilho(20, innerWidth / 2, innerHeight * .45, 1.4); }
    else if (['ir', 'tipo', 'data', 'faixa', 'pag', 'pk', 'conta-modo'].includes(a)) nSom('tick'); }
  if (['ir', 'tipo', 'data', 'faixa', 'pag', 'enviar'].includes(a) && C.tela === 'carrinho') lerCampos();
  switch (a) {
    case 'ir': C.tela = b.dataset.t; render(); break;
    case 'secao': C.secao = b.dataset.v; render(); break;
    case 'fechar': fecharSheet(); break;
    case 'ficha': sheetSabor(id); break;
    case 'cupom-aplicar': {
      const cod = codCupom(($('#d-cupom') || {}).value || C.cupDig); C.cupDig = null;
      if (cod.length < 3) { cart.cup = { digitado: cod, erro: 'Digite o código do cupom.' }; render(); break; }
      C.cupBusca = true; render();
      let d; try { d = await buscarCupom(cod); } catch (er) { d = undefined; }
      C.cupBusca = false;
      if (d === undefined) cart.cup = { digitado: cod, erro: 'Não deu para conferir agora. Confira a internet e tente de novo.' };
      else if (!d) cart.cup = { digitado: cod, erro: 'Não encontramos esse cupom. Confira o código.' };
      else { const m = motivoCupom(d); cart.cup = m ? { digitado: cod, erro: m } : { d, esc: {} }; if (!m) toast(`Cupom ${cod} aplicado`); }
      salvar(); render(); break; }
    case 'cupom-tirar': cart.cup = null; salvar(); render(); break;
    case 'gav-criar': case 'gav-entrar': if (sheetEl) fecharSheet(); if (C.tela === 'carrinho') lerCampos(); C.contaGaveta = true; C.contaVolta = false; AC.modo = a === 'gav-criar' ? 'criar' : 'entrar'; C.tela = 'conta'; render(); $('#view').scrollTop = 0; break;
    case 'gav-ver': if (sheetEl) fecharSheet(); C.tela = 'cardapio'; render(); break;
    case 'gav-ok': if (sheetEl) fecharSheet(); break;
    case 'gav-conta': if (sheetEl) fecharSheet(); C.tela = 'conta'; render(); $('#view').scrollTop = 0; break;
    case 'gav-usar': { const k = b.dataset.id, d = C.gavCup[k]; if (!d) break; if (sheetEl) fecharSheet();
      const m = motivoCupom(d); if (m) { toast(m); break; }
      const vazio = !totais().n; cart.cup = { d, esc: {} }; salvar(); if (C.tela !== 'carrinho') C.tela = vazio ? 'cardapio' : 'carrinho'; render(); toast(`Cupom ${k} aplicado${vazio ? ': agora é só escolher os cookies' : ''}`); break; }
    case 'cupom-conta': lerCampos(); C.contaVolta = true; AC.modo = 'criar'; C.tela = 'conta'; render(); break;
    case 'cupom-esc': { if (!cart.cup) break; const e0 = cart.cup.esc = cart.cup.esc || {}; const tot = +(cart.cup.d || {}).qtd || 1, ja = Object.values(e0).reduce((a, b) => a + b, 0), dd = +b.dataset.d;
      if (dd > 0 && (ja >= tot || sobra(id) <= 0)) break; e0[id] = Math.max(0, (e0[id] || 0) + dd); if (!e0[id]) delete e0[id]; salvar(); render(); break; }
    case 'sq': { const s = sabPub(id); if (!s) break; const d = +b.dataset.d; if (d > 0 && sobra(id) <= 0) { toast('Esse é o máximo disponível desse sabor agora.'); break; } const novo = d > 0 && !cart.s[id] && C.tela === 'cardapio'; const de = novo && document.querySelector(`[data-sab="${id}"] .ph img`); const r0 = de && de.getBoundingClientRect(); cart.s[id] = Math.max(0, (cart.s[id] || 0) + d); if (!cart.s[id]) delete cart.s[id]; salvar(); render(); if (r0) voar(srcSab(s.nome), r0); if (b.dataset.ficha) { if (d > 0 && cart.s[id] === 1) toast(s.nome + ' na caixa'); sheetSabor(id); } break; }
    case 'combo': abrirCombo(id); break;
    case 'combo-add': if (addComboFixo(id)) { fecharSheet(); render(); } break;
    case 'combo-montar': PK = { comboId: id, escolha: {} }; sheetCombo(); break;
    case 'cq': { const l = cart.c.find(x => x.key === id); if (!l) break; const c = comboPub(l.comboId); const d = +b.dataset.d; if (d > 0 && maxCombo(c) <= 0) { toast('Esse é o máximo disponível agora.'); break; } l.qtd += d; if (l.qtd <= 0) cart.c = cart.c.filter(x => x !== l); salvar(); render(); break; }
    case 'parabens': if (!tocarParabens()) toast('Não deu para tocar o som neste aparelho.'); break;
    case 'privacidade': e.preventDefault(); sheetPrivacidade(); break;
    case 'excluir-conta': await excluirConta(); break;
    case 'limpar-local': if (!await ask('Apagar os dados deste aparelho?', 'Saem a sua caixa, seu nome e WhatsApp guardados neste navegador. Seus pedidos continuam na loja.', 'Apagar')) break;
      cart.s = {}; cart.c = []; cart.b = null; dados.nome = ''; dados.telefone = ''; dados.endereco = ''; dados.bairro = ''; salvar();
      try { ['dl_fotos', 'dl_festa_som', 'dl_natal_mudo', 'dl_clima', 'dl_abre_ms', 'dl_ferias_bola', 'dl_cup_pend'].forEach(k => localStorage.removeItem(k)); } catch (_) { }
      fecharSheet(); render(); toast('Dados deste aparelho apagados.'); break;
    case 'brm': cart.b = null; salvar(); render(); break;
    case 'brinde': sheetBrinde(); break;
    case 'brinde-escolher': cart.b = id; salvar(); fecharSheet(); C.tela = 'carrinho'; render();
      if (faltaDoc()) abrirSheet(`<header class="sh-head"><h2>Presente na caixa</h2><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></header><div class="sh-body">${avisoDoc()}<p class="hint">Você pode enviar o documento agora ou logo depois de enviar o pedido.</p></div><footer class="sh-foot"><button class="btn primary" data-act="fechar" style="flex:1">Continuar para o pedido</button></footer>`);
      else toast('Presente na caixa. É só enviar o pedido.');
      break;
    case 'conta-modo': AC.modo = b.dataset.v; render(); break;
    case 'conta': await contaAcao(b.dataset.v); break;
    case 'crm': cart.c = cart.c.filter(x => x.key !== id); salvar(); render(); break;
    case 'pk': { const c = comboPub(PK.comboId); const tot = Object.values(PK.escolha).reduce((x, y) => x + y, 0); const d = +b.dataset.d; if (d > 0 && tot >= c.qtdLivre) break; PK.escolha[id] = Math.max(0, (PK.escolha[id] || 0) + d); sheetCombo(); break; }
    case 'pk-ok': { const c = comboPub(PK.comboId); cart.c.push({ key: uid(), comboId: c.id, qtd: 1, escolha: { ...PK.escolha } }); salvar(); fecharSheet(); toast(`${c.nome} na caixa.`); render(); break; }
    case 'ir-envio': { const e = document.querySelector('.enviar'); if (e) e.scrollIntoView({ behavior: REDUZ ? 'auto' : 'smooth', block: 'end' }); break; }
    case 'tipo': ck.tipo = natalCarrinho() ? 'retirada' : b.dataset.v; ck.faixa = null; render(); break;
    case 'data': ck.data = b.dataset.v; ck.faixa = null; render(); break;
    case 'faixa': ck.faixa = b.dataset.v; render(); break;
    case 'pag': ck.pagamento = b.dataset.v; render(); break;
    case 'enviar': enviar(); break;
    case 'copiar-pixcode': { const p = C.pedidos[id] || (C.ultimo && C.ultimo.id === id ? C.ultimo : null); const code = pixDoPedido(p); if (!code) break; try { await navigator.clipboard.writeText(code); toast('Código Pix copiado. Cole no app do banco em Pix Copia e Cola.'); } catch (er) { abrirSheet(`<header class="sh-head"><h2>Código Pix</h2><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></header><div class="sh-body"><p class="hint">Toque e segure para copiar:</p><textarea readonly class="pixcode3" onfocus="this.select()">${esc(code)}</textarea></div>`); } break; }
    case 'pix-qr': { const p = C.pedidos[id]; if (!p) break; abrirSheet(`<header class="sh-head"><h2>${p.numero ? 'Pedido #' + pad(p.numero) : 'Seu pedido'}</h2><button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></header><div class="sh-body">${blocoPix(p)}</div>`); break; }
    case 'copiar-pix': try { await navigator.clipboard.writeText(C.loja.pix.chave); toast('Chave Pix copiada.'); } catch (er) { toast('Copie a chave: ' + C.loja.pix.chave); } break;
    case 'cancelar': { if (!await ask('Cancelar este pedido?', 'A Dona Liz é avisada na hora. Se já estiver confirmado, fale pelo WhatsApp.', 'Cancelar pedido', true)) break; try { await db.collection('pedidos').doc(id).update({ status: 'cancelado', canceladoEm: Date.now(), canceladoPor: 'cliente' }); toast('Pedido cancelado.'); } catch (er) { toast('Não deu para cancelar. Ele pode já ter sido confirmado: fale pelo WhatsApp.'); } break; }
  }
});
/* campos da tela de conta ficam em AC para sobreviver às atualizações da tela */
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.ac; if (k) AC[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; });
document.addEventListener('change', e => {
  if (e.target.id === 'd-bairro') { lerCampos(); const v = e.target.value; ck.bairroOutro = v === '__outro'; dados.bairro = ck.bairroOutro ? '' : v; salvar(); render(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetEl && !sheetEl.dataset.trava) fecharSheet(); const t = e.target.closest && e.target.closest('[data-act="ficha"][role="button"]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sheetSabor(t.dataset.id); } });
