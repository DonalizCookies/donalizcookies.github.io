/* Arte dos sabores que têm foto recortada. Nome, preço, texto e estoque vêm do cardápio (regras.js).
   O palco mostra os sabores do cardápio que têm arte, mesmo esgotados (ver ordemPalco). */
const ARTE = {
  tradicional: { sil:['TRA','DI','CIO','NAL'], em:2.06, h:549, txt:'Massa de baunilha macia com gotas generosas de chocolate blend.',
    cor:{ l:'#5a2c17', b:'#3a1a0d', t:'#fbeedb', n:'#80401f', m:'#f6b75c', bt:'#f6b75c', btt:'#2b1006' }, notas:[['massa de baunilha',4,103,'M8 40C4 24 12 10 26 2',72,-46],['chocolate blend',50,116,'M20 42C30 30 26 14 14 2',62,-52]] },
  nutella: { sil:['NU','TEL','LA'], em:1.7, h:533, txt:'Massa com toque de baunilha, muita Nutella e gotas de chocolate.',
    cor:{ l:'#f8be6a', b:'#eda649', t:'#2b1006', n:'#4a2110', m:'#4a2110', bt:'#2b1006', btt:'#fff1dd' }, notas:[['muita Nutella',6,108,'M8 42C10 26 24 12 42 4',96,-46],['gotas de chocolate',44,124,'M40 42C46 28 40 12 30 0',88,-56]] },
  ferrero: { sil:['FER','RE','RO'], em:1.72, h:617, txt:'Massa de cacau 100% com brigadeiro de Nutella e avelã, finalizada com bombom.',
    cor:{ l:'#9c422a', b:'#7c2f1b', t:'#fdebd0', n:'#e9b457', m:'#ffd68a', bt:'#ffd68a', btt:'#2b1006' }, notas:[['brigadeiro de Nutella<br>com avelã',5,104,'M14 42C16 28 30 14 48 6',104,-46],['bombom<br>por cima',81,-24,'M36 2C32 18 20 28 4 32',-26,56]] },
  galak: { sil:['GA','LAK'], em:1.94, h:516, txt:'Massa com toque de baunilha, brigadeiro e tablete de Galak.',
    cor:{ l:'#fff6cb', b:'#f7e7a4', t:'#3a1a0d', n:'#c98a2b', m:'#6d3218', bt:'#4a2110', btt:'#fff1dd' }, notas:[['brigadeiro de Galak',5,108,'M14 42C16 26 30 12 48 4',110,-46],['toque de baunilha',48,126,'M40 42C48 28 44 12 34 0',80,-54]] },
  lakadark: { sil:['LA','KA','DARK'], em:2.7, h:474, txt:'Massa de cacau 100% com gotas 50% cacau e brigadeiro de Laka.',
    cor:{ l:'#40201a', b:'#1f0d08', t:'#f6e6c4', n:'#f3dfae', m:'#f6b75c', bt:'#f3dfae', btt:'#1f0d08' }, notas:[['brigadeiro de Laka',5,108,'M14 42C16 26 30 12 48 4',110,-46],['gotas 50% cacau',52,126,'M40 42C48 28 44 12 34 0',70,-54]] },
  ovomaltine: { sil:['OVO','MAL','TINE'], em:2.22, h:542, txt:'Massa de chocolate com brigadeiro e creme de Ovomaltine crocante.',
    cor:{ l:'#f27e46', b:'#e2612a', t:'#2b1006', n:'#4a1408', m:'#2b1006', bt:'#2b1006', btt:'#fff1dd' }, notas:[['creme crocante',5,106,'M14 42C16 26 30 12 48 4',96,-46],['massa de chocolate',44,122,'M40 42C48 28 44 12 34 0',84,-54]] }
};
const $$ = s => [...document.querySelectorAll(s)];
const prende = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = t => t * t * (3 - 2 * t);
const trecho = (t, a, b) => prende((t - a) / (b - a));           // parte de uma transição
const freia = t => 1 - Math.pow(1 - t, 3.4);                      // chega e assenta
const quica = t => { const c = 1.35; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const CALMO = !!window.SEM_MOV;
const TOQUE = matchMedia('(hover:none) and (pointer:coarse)').matches;
let DEST = [], N = 0, P = [], elos = [];
const raiz = document.documentElement; if (CALMO) raiz.classList.add('calmo'); if (TOQUE) raiz.classList.add('toque');

/* ---------- palco ---------- */
const MAIS = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2.500V15.500M2.500 9H15.500"/></svg>', MENOS = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2.500 9H15.500"/></svg>';
const passador = (s, q, trava, longo) => `<div class="pm" data-q="${q}"><button class="menos" data-act="sq" data-id="${s.id}" data-d="-1" aria-label="Tirar um ${esc(s.nome)}">${MENOS}</button><output>${longo ? q + ' na caixa' : q}</output><button class="mais" data-act="sq" data-id="${s.id}" data-d="1" aria-label="Colocar um ${esc(s.nome)}"${trava ? ' disabled' : ''}>${MAIS}</button></div>`;
const compraDe = s => { const q = cart.s[s.id] || 0, atual = sabPub(s.id) || s, resta = sobra(s.id), pode = resta > 0 && podeItem(atual), tx = fichaCurta(atual), desc = temDesconto();
  return `<h3>${esc(atual.nome)}</h3><span class="pr">${desc ? `<s>${fmt(atual.preco)}</s>` : ''}${fmt(desc ? round2(atual.preco * .95) : atual.preco)}</span><p>${esc(tx.t)}${tx.mais ? ` <button class="lm" data-act="ficha" data-id="${s.id}">Ler mais</button>` : ''}</p>
    <div class="acao" data-q="${q}">${atual.max <= 0 ? '<button class="bt" disabled>Esgotado</button>' : `<button class="bt" data-act="sq" data-id="${s.id}" data-d="1"${pode ? '' : ' disabled'}>${podePedir() ? 'Colocar na caixa' : 'Pedidos pausados'}</button>`}${passador(atual, q, !pode, true)}</div>${atual.max > 0 && atual.max <= 5 ? `<span class="ult">${dispHtml(atual, resta, q > 0)}</span>` : ''}`; };
/* texto do app vem primeiro; sem ele, a frase curta da arte */
const fichaCurta = s => { const app = String(s.descricao || '').trim(), t = app || (ARTE[chaveFoto(s.nome)] || {}).txt || fichaSab(s); return t.length > 118 ? { t: t.slice(0, 104).replace(/[\s,.;]+\S*$/, '') + '…', mais: true } : { t, mais: false }; };
/* migalhas: [x%, y%, tamanho, giro] em volta do cookie; as maiores ficam nas bordas */
const MIG = [[6, 2, 46, 20], [91, 12, 34, -40], [-1, 80, 30, 70], [97, 76, 56, 15], [32, -15, 24, 120]];
const carregaPainel = T => T && T.el.querySelectorAll('[data-src]').forEach(im => { im.src = im.dataset.src; delete im.dataset.src; if (im.decode) im.decode().catch(() => { }); });
/* Tradicional sempre abre; depois os disponíveis e, no fim, os esgotados (cada grupo na ordem do cardápio) */
const ordemPalco = L => { const peso = s => chaveFoto(s.nome) === 'tradicional' ? 0 : s.max > 0 ? 1 : 2; return L.filter(s => !s.natal && ARTE[chaveFoto(s.nome)]).sort((a, b) => peso(a) - peso(b)); };
function montaPalco(lista) {
  DEST = lista; N = DEST.length;
  $('#paineis').innerHTML = DEST.map((s, i) => { const k0 = chaveFoto(s.nome), A = ARTE[k0], c = A.cor, foto = (k, x) => `<img class="${x}" data-src="img/${k0}-${k}.webp" alt="${k === 'a' ? `Cookie ${esc(s.nome)} partido ao meio` : ''}" width="900" height="${A.h}" decoding="async">`;
    return `<section class="sb ar-${k0}" id="s2-${s.id}" aria-label="${esc(s.nome)}" style="z-index:${i + 1};--b:${c.b};--l:${c.l};--t:${c.t};--n:${c.n};--m:${c.m};--bt:${c.bt};--btt:${c.btt};--em:${A.em};--r:${A.sil.length};--ab:${i ? .62 : 1}">
    <svg class="onda" aria-hidden="true"><path fill="${c.b}"/><path fill="none" stroke="#e0a13c" stroke-width="2"/></svg>
    <h2 class="sil" aria-label="${esc(s.nome)}">${A.sil.map((l, k) => `<span aria-hidden="true"><b style="--k:${k}">${l}</b></span>`).join('')}</h2>
    <div class="ck"><div class="chaoz"></div><div class="g" style="aspect-ratio:900/${A.h}"><div class="bo"><div class="mt b">${foto('bs', 'sm')}${foto('b', 'ft')}</div><div class="mt a">${foto('as', 'sm')}${foto('a', 'ft')}</div></div>
      <div class="mgs">${MIG.map((m, k) => `<i class="mg" style="--z:${m[2]}px;--gi:${m[3]}deg;--x:${50 - m[0]};--y:${50 - m[1]};left:${m[0]}%;top:${m[1]}%;background-image:url(img/${k0}-m.webp);background-position:${k * 20}% 0"></i>`).join('')}</div></div>
      ${A.notas.map((n, k) => `<span class="nt n${k + 1}${n[2] < 0 ? ' ja' : ''}" style="left:${n[1]}%;top:${n[2]}%"><span>${n[0]}</span><svg style="left:${n[4]}px;top:${n[5]}px" viewBox="0 0 54 46"><path pathLength="1" d="${n[3]}"/></svg><svg class="sg" viewBox="0 0 60 44" aria-hidden="true"><path pathLength="1" d="M57 7C38 1 15 10 4 36"/></svg></span>`).join('')}</div>
    <div class="compra"><div class="in">${compraDe(s)}</div></div></section>`; }).join('');
  $('#show').style.setProperty('--telas', N + 1); $('#pontos').innerHTML = '<i></i>'.repeat(N + 1);
  $('#trilho').innerHTML = DEST.map(s => `<a href="#s-${s.id}" aria-label="${esc(s.nome)}"><img src="img/${chaveFoto(s.nome)}-mini.webp" alt=""><span aria-hidden="true">${esc(s.nome)}</span></a>`).join(''); elos = $$('#trilho a');
  P = $$('.sb').map((el, i) => ({ el, i, s: DEST[i], cor: ARTE[chaveFoto(DEST[i].nome)].cor, onda: el.querySelector('.onda'), ck: el.querySelector('.ck'), g: el.querySelector('.g'), ch: el.querySelector('.chaoz'), in: el.querySelector('.in'), sil: el.querySelector('.sil'), mgs: el.querySelector('.mgs'), vis: null, y: null, cl: {} }));
  if (CALMO) P.forEach(T => { T.el.id = 's-' + T.s.id; T.el.classList.add('l', 'ab', 'c', 'n'); carregaPainel(T); });
  else { M.W = 0; carregaPainel(P[0]); carregaPainel(P[1]); setTimeout(() => P.forEach(carregaPainel), 900); }
  ficou = null; tela = null;
}

/* ---------- cookie voando para a caixa ---------- */
function voarCookie(src, r) {
  if (CALMO || modoBarra === 'pedir' || !r || r.bottom < 0 || r.top > innerHeight) return; const cxT = $('#cxTopo'), alto = M.largo && getComputedStyle(cxT).visibility === 'visible' ? cxT.getBoundingClientRect() : null, b = alto ? cxT : $('#barra'), im = new Image(); im.src = src; im.className = 'voa'; im.alt = ''; document.body.append(im);
  const x0 = r.left + r.width / 2 - 65, y0 = r.top - 70, bx = alto ? alto.left - 40 : M.baixinho ? innerWidth * .56 : 30, by = alto ? alto.top - 36 : innerHeight - 96, xm = alto ? x0 + (bx - x0) * .3 : (x0 + bx) / 2, ym = alto ? Math.min(y0, by) + (y0 - by) * .1 - 60 : Math.min(y0, by) - 170;
  const q = []; for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t; q.push({ transform: `translate(${u * u * x0 + 2 * u * t * xm + t * t * bx}px,${u * u * y0 + 2 * u * t * ym + t * t * by}px) rotate(${-300 * t}deg) scale(${1 - (alto ? .8 : .68) * t})` }); }
  im.animate(q, { duration: 720, easing: 'cubic-bezier(.35,.1,.6,1)' }).onfinish = () => { im.remove(); b.querySelector('img').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-18deg)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); };
}
/* assinatura de caramelo escrita na tampa (caixa sem 3D) */
function escreverLiz(svg) { const g = $('#liz').cloneNode(true); g.removeAttribute('id'); svg.replaceChildren(g); [...g.children].forEach((p, i) => { p.style.strokeDasharray = '1 1.1'; p.animate([{ strokeDashoffset: 1.05 }, { strokeDashoffset: 0 }], { duration: [900, 1000, 120][i], delay: [0, 800, 1800][i], easing: 'ease-in-out', fill: 'backwards' }); }); }

/* ---------- movimento ----------
   A rolagem só diz para qual sabor ir; quem dita o ritmo é a animação, com velocidade máxima.
   A cada quadro o JavaScript mexe em três coisas: o painel, a onda e o tamanho do cookie.
   Letras, metades, migalhas e textos são transições de CSS disparadas por classe: rodam na placa
   de vídeo e não dependem do processador. */
const RITMO = 1.35, CORTE = .34;
const mira = { x: 0, y: 0, sx: 0, sy: 0 };
if (!TOQUE) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mira.x = e.clientX / innerWidth * 2 - 1; mira.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
const est = $('#estagio'), hero = $('#heroi'), topo = $('#topo'), trilho = $('#trilho'), crista = $('.crista.viva');
const M = window.M = { W: 0, H: 0, L: 0, largo: true };
const pos = el => { let x = 0, y = 0; for (let n = el; n && n !== est; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };
const yDe = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
function ondaCaminho() { const W = M.W, A = W < 700 ? 15 : M.baixinho ? 14 : 26; M.A = A; const f = (x, d) => 46 + A * (Math.sin(6.28319 * (x + d) / W) + .4 * Math.sin(12.56637 * (x + d) / W)); let a = '', b = ''; const n = 56; for (let k = 0; k <= n; k++) { const x = 2 * W * k / n; a += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + f(x, 0).toFixed(1); b += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + (f(x, W * .07) - 9).toFixed(1); } P.forEach(T => { T.onda.children[0].setAttribute('d', a + `L${2 * W} 92L0 92Z`); T.onda.children[1].setAttribute('d', b); }); }
function medir() {
  const W = innerWidth; M.baixinho = innerHeight <= 520 && W >= 560; M.largo = W >= 900 && !M.baixinho; M.caixa = yDe($('#caixa')); const fe = $('#fechar'); M.fechar = fe && fe.offsetParent ? yDe(fe) + fe.offsetHeight : 0;
  if (CALMO) return; const H = $('#pontos').firstChild.offsetHeight, nova = W !== M.W || H !== M.H; M.W = W; M.H = H; M.L = est.clientHeight; if (nova) ondaCaminho();
  const lg = $('#palco'), [lx, ly] = pos(lg), k = P[0] && P[0].ck; M.logo = { x: lx + lg.offsetWidth / 2, y: ly + lg.offsetHeight / 2, w: lg.offsetWidth };
  const sobra = !M.largo && !M.baixinho ? parseFloat(document.body.style.getPropertyValue('--sobra')) || 0 : 0; M.ck = k ? { x: k.offsetLeft, y: k.offsetTop - sobra * .55, w: k.offsetWidth } : { x: W / 2, y: H * .485, w: W * .8 }; raiz.style.setProperty('--ckw', M.ck.w / 100 + 'px'); acorda();
}
const D3 = window.DL = { hs: 0, q: 0, corte: CORTE, l0: 1, y0: 0, fase: 0, salto: false };
let entrou3D = false, p = 0, vel = 0, q = 0, salto = null, solta = false, ultimo = 0, tocando = false, tela = null, quieto = 0, rodando = false, focar = null;

const poe = (T, c, v) => { if (T.cl[c] !== v) { T.cl[c] = v; T.el.classList.toggle(c, v); } };
const passou = (T, c, v, a) => poe(T, c, v > (T.cl[c] ? a - .12 : a));          // liga num ponto, desliga um pouco antes
function pinta(T, e, s) {
  const um = T.i === 0, tem = um && window.tem3D, fora = !(e > 0 || (um && !salto && p < 1)) || s >= 1;
  /* os vizinhos ficam prontos fora da tela, já desenhados: a passagem não precisa pintar nada */
  const perto = Math.abs(T.i + 1 - p) < 1.6, y = s >= 1 ? -M.L - 120 : (1 - (e * .45 + suave(e) * .55)) * (um && !salto ? M.H - 4 : M.L + 100) - s * M.H * .2;
  const vis = !fora || perto; if (vis !== T.vis) { T.vis = vis; T.el.style.visibility = vis ? 'visible' : 'hidden'; } if (!vis) return;
  if (y !== T.y) { T.y = y; T.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; }
  if (fora || s > 0 && e >= 1 && !tem) { if (s >= 1 || e <= 0) { ['l', 'ab', 'c', 'n'].forEach(c => poe(T, c, s >= 1)); T.gt = null; } return; }
  if (e < 1) T.onda.style.transform = `translate3d(${(-(D3.fase % M.W)).toFixed(1)}px,0,0)`;
  passou(T, 'l', e, .36); passou(T, 'c', e, .5); passou(T, 'ab', tem ? q : e, tem ? CORTE + .03 : .6); passou(T, 'n', tem ? q : e, tem ? .66 : .94);
  let c = tem ? 1 : freia(trecho(e, .3, .98)), sx = .8 + .2 * c, sy = sx; if (tem) { const k = suave(trecho(q, CORTE, CORTE + .15)); sx = D3.l0 + (1 - D3.l0) * k; sy = sx * (.32 + .68 * k); const op = q > CORTE - .006 ? 1 : 0; if (op !== T.op) { T.op = op; T.g.style.opacity = T.ch.style.opacity = op; } }
  const gt = `translate3d(0,${((1 - c) * M.H * .42).toFixed(1)}px,0) ${TOQUE ? '' : `rotateY(${(mira.sx * 9).toFixed(2)}deg) rotateX(${(-mira.sy * 6).toFixed(2)}deg) `}rotate(${((1 - c) * -15).toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`; if (gt !== T.gt) { T.gt = gt; T.g.style.transform = gt; if (M.largo && !TOQUE) { T.sil.style.translate = `${(-mira.sx * 16).toFixed(1)}px ${(-mira.sy * 9).toFixed(1)}px`; T.mgs.style.translate = `${(mira.sx * 30).toFixed(1)}px ${(mira.sy * 20).toFixed(1)}px`; } }
}
/* só roda enquanto algo se mexe; parado, o celular descansa e não esquenta */
function acorda() { quieto = 0; if (!rodando && !CALMO && M.H) { rodando = true; ultimo = 0; requestAnimationFrame(quadro); } }
function quadro(ms) {
  const dt = ultimo ? Math.min(.05, Math.max(.001, (ms - ultimo) / 1000)) : .016; ultimo = ms; const t = ms / 1000, sy = scrollY, f = sy / M.H, ax = mira.sx, ay = mira.sy;
  mira.sx += (mira.x - mira.sx) * Math.min(1, dt * 5); mira.sy += (mira.y - mira.sy) * Math.min(1, dt * 5);
  const longe = f > N + 1.01; D3.fora = longe;
  if (longe) { if (!solta && !salto) { p = N; vel = 0; q = 1; } interfaceTela(-1, sy); }
  else {
    if (salto) { salto.u = Math.min(1, salto.u + dt / 1.05); if (salto.u >= 1) { p = salto.b; vel = 0; q = p >= 1 ? 1 : 0; salto = null; } }
    else if (!solta) {
      let alvo = prende(f, 0, N); if (window.tem3D && p <= 1.001 && alvo > 1 && q < CORTE + .1) alvo = 1; // o primeiro cookie sempre termina de abrir
      const teto = Math.abs(alvo - p) > 2.2 ? 3 : RITMO; for (let k = 0; k < 2; k++) { const h = dt / 2; vel += (120 * (alvo - p) - 21.5 * vel) * h; vel = prende(vel, -teto, teto); p += vel * h; }
      if (Math.abs(alvo - p) < .0008 && Math.abs(vel) < .006) { p = alvo; vel = 0; }
    }
    if (window.tem3D && !entrou3D) { entrou3D = true; if (p < 1) q = 0; }
    if (!salto) q = p >= 1.4 || !window.tem3D ? 1 : prende(q + dt * (p > .94 ? 1 / 1.45 : -3)); else q = salto.a && salto.b ? 1 : 0;
    D3.fase += dt * 46 + Math.abs(vel) * dt * 160; D3.q = q; D3.salto = !!salto;
    const e = [], s = []; let hs;
    if (salto) { for (let i = 0; i < N; i++) e[i] = s[i] = 0; const u = suave(salto.u), { a, b } = salto, cima = Math.max(a, b), baixo = Math.min(a, b), k = b > a ? u : 1 - u; e[cima - 1] = k; if (baixo) { e[baixo - 1] = 1; s[baixo - 1] = Math.min(.999, k); } hs = baixo ? 1 : k; D3.y0 = (1 - (k * .45 + suave(k) * .55)) * (M.L + 100); }
    else { for (let i = 0; i < N; i++) { e[i] = prende(p - i); s[i] = i < N - 1 ? prende(p - i - 1) : 0; } hs = prende(p); D3.y0 = (1 - (hs * .45 + suave(hs) * .55)) * (M.H - 4); }
    if (D3.hs !== hs || !hero.dataset.ok) { D3.hs = hs; hero.dataset.ok = 1; hero.style.visibility = hs < 1 ? 'visible' : 'hidden'; hero.style.transform = `translate3d(0,${(-hs * M.H * .2).toFixed(1)}px,0)`; }
    P.forEach((T, i) => pinta(T, e[i], s[i]));
    let k = 0; e.forEach((v, i) => { if (v > .9) k = i + 1; }); interfaceTela(k, sy);
    const cr = Math.sin(Math.PI * prende(f - N)); if (cr !== M.cr) { M.cr = cr; crista.style.transform = `scaleY(${cr.toFixed(3)})`; }
    if (window.cena3D) window.cena3D(t, dt);
  }
  const parado = !salto && !solta && (longe || p === prende(f, 0, N)) && vel === 0;
  if (parado && p === Math.round(p) && !longe) assentou(p);
  const mexe = !parado || (!longe && (p < 1 || (window.tem3D && q < 1) || D3.poeira)) || Math.abs(ax - mira.sx) > .0008 || Math.abs(ay - mira.sy) > .0008;
  quieto = mexe ? 0 : quieto + 1; if (quieto < 6) requestAnimationFrame(quadro); else rodando = false;
}
/* coisas que obrigam o navegador a refazer contas ficam para quando tudo parou */
let ficou = null; function assentou(k) { if (ficou === k) return; ficou = k; hero.inert = k > 0; P.forEach((T, i) => { T.el.inert = i !== k - 1; T.el.classList.toggle('viva', i === k - 1); }); if (focar !== null) { const F = focaveis(k); (focar < 0 ? F[F.length - 1] : F[0])?.focus({ preventScroll: true }); focar = null; } }
function interfaceTela(k, y) {
  const resto = y > (N + 1) * M.H - 40, cx = resto && y > M.caixa - 40, id = resto ? (cx ? 'cx' : 'ls') : 'k' + k; if (id === tela) return; tela = id; if (k > N) return;
  topo.style.color = trilho.style.color = resto ? (cx ? '#2b1006' : '#4a2110') : k ? P[k - 1].cor.t : 'var(--tinta)'; if (resto) topo.style.setProperty('--fd', cx ? '#e8962c' : '#f1e9de');
  topo.classList.toggle('no-inicio', !resto && !k); topo.classList.toggle('no-sabor', !resto && k > 0); topo.classList.toggle('no-resto', resto && !cx); topo.classList.toggle('na-caixa', cx); elos.forEach((a, i) => a.setAttribute('aria-current', i === k - 1)); trilho.classList.toggle('on', !resto && k > 0);
}
/* barra de baixo: leva à caixa e, dentro dela, vira o botão de pedir enquanto o de verdade não aparece */
let modoBarra = ''; const bEl = $('#barra');
function barra() {
  if (typeof nCaixa !== 'function') return;                       // telas.js ainda não chegou
  const n = nCaixa(), y = scrollY, h = innerHeight; let m = !n || base === 'enviado' || !podePedir() ? '' : y < M.caixa - h * .45 ? 'ver' : M.fechar - 26 > y + h ? 'pedir' : '';
  if (m !== modoBarra) { modoBarra = m; bEl.classList.toggle('on', !!m); bEl.classList.toggle('pedir', m === 'pedir'); if (m) bEl.querySelector('em').textContent = m === 'ver' ? 'Ver a caixa' : 'Continuar'; }
  if (m) { const tx = m === 'ver' ? (n === 1 ? '1 cookie' : n + ' cookies') : resumoEntrega(); if ($('#bQtd').textContent !== tx) $('#bQtd').textContent = tx; }
}
/* a parte de baixo só entra no encaixe depois do último sabor; antes disso, uma arrastada forte pularia todos */
const encaixe = () => { raiz.classList.toggle('embaixo', scrollY > (N - .02) * M.H); raiz.classList.toggle('solto', scrollY > (N + 1) * M.H + 60); };
addEventListener('scroll', () => { encaixe(); barra(); acorda(); }, { passive: true });

/* ---------- navegação ---------- */
const irY = (y, liso) => scrollTo({ top: y, behavior: liso ? 'smooth' : 'instant' });
const aoFim = cb => { let n; const ok = () => { clearTimeout(n); removeEventListener('scrollend', ok); cb(); }; setTimeout(() => addEventListener('scrollend', ok), 60); n = setTimeout(ok, 1300); };
function irPasso(k) {                                              // vai direto a um sabor, com uma única transição
  const f = scrollY / M.H; if (salto || solta) return; acorda();
  if (f <= N + .02) { const a = Math.round(p); irY(k * M.H); if (Math.abs(k - a) > 1) salto = { a, b: k, u: 0 }; }
  else { p = k; vel = 0; q = k ? 1 : 0; ficou = null; solta = true; irY(N * M.H, true); aoFim(() => { irY(k * M.H); solta = false; acorda(); }); }
}
function irSecao(id, cb) { const y = id === 'lista' ? (N + 1) * M.H : M.caixa, fim = () => { medir(); const n = id === 'lista' ? (N + 1) * M.H : M.caixa; if (n !== y && Math.abs(scrollY - y) < 4) irY(n, true); if (cb) cb(); }; focar = null; raiz.classList.add('embaixo'); if (scrollY < N * M.H) { solta = true; irY(N * M.H); requestAnimationFrame(() => irY(y, true)); aoFim(() => { solta = false; p = N; vel = 0; q = 1; acorda(); fim(); }); } else { irY(y, true); aoFim(fim); } }
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || a.dataset.act || CALMO) return; e.preventDefault(); const id = a.hash.slice(1), k = id === 'inicio' ? 0 : DEST.findIndex(s => 's-' + s.id === id) + 1; if (id === 'inicio' || k) irPasso(k); else irSecao(id); });
const focaveis = k => [...(k ? P[k - 1].el : hero).querySelectorAll('a,button')].filter(b => getComputedStyle(b).visibility === 'visible');
if (CALMO) {   // sem animação: o topo só troca de cor conforme a parte da página
  const topoCalmo = () => { const em = el => { const r = el.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; }, T = P.find(t => em(t.el)), res = $('#resto').getBoundingClientRect().top < 60, cx = $('#caixa').getBoundingClientRect().top < 40;
    topo.style.color = T ? T.cor.t : cx ? '#2b1006' : res ? '#4a2110' : 'var(--tinta)'; topo.style.setProperty('--fd', cx ? '#e8962c' : '#f1e9de'); topo.classList.toggle('no-inicio', !T && !res); topo.classList.toggle('no-resto', res && !cx); topo.classList.toggle('na-caixa', cx); topo.classList.toggle('no-sabor', !!T); };
  addEventListener('scroll', topoCalmo, { passive: true }); setTimeout(topoCalmo, 400);
}
else {
  const passo = d => { const b = Math.round(scrollY / M.H), n = b + d; if (n < 0 || salto || solta || coberto()) return; acorda(); if (n > N) irSecao('lista'); else irY(n * M.H); };
  /* Tab passa por todos os sabores, um de cada vez, e só depois chega à lista */
  addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.altKey || e.ctrlKey || coberto()) return; const f = scrollY / M.H, a = document.activeElement, d = e.shiftKey ? -1 : 1, lista = focoLista();
    if (d < 0 && a === lista) { e.preventDefault(); focar = -1; ficou = null; irPasso(N); return; }
    if (f > N + .5) return; if (salto || solta || focar !== null) { e.preventDefault(); return; } const k = Math.round(p), F = focaveis(k), i = F.indexOf(a); if (i < 0 || (d > 0 ? i < F.length - 1 : i > 0) || (d < 0 && !k)) return;
    e.preventDefault(); if (k + d > N) irSecao('lista', () => focoLista().focus({ preventScroll: true })); else { focar = d; ficou = null; passo(d); }
  });
  const focoLista = () => [...$$('#cardapio button, #cardapio a')].find(b => getComputedStyle(b).visibility === 'visible');
  if (!TOQUE) {
    /* mouse e trackpad: um gesto, um sabor */
    let trava = 0, antes = 0, pico = 0; const noShow = d => { const f = scrollY / M.H; return d > 0 ? f < N + .5 : f < N + 1.02; }, chegou = () => Math.abs(p - Math.min(N, scrollY / M.H));
    addEventListener('wheel', e => { if (e.ctrlKey || coberto() || !noShow(e.deltaY)) return; e.preventDefault(); const h = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1), novo = h - antes > 170 || d > pico * 1.3 + 3; antes = h; pico = h - trava > 900 ? d : Math.max(pico * .95, d); if (!novo || h < trava || d < 3 || chegou() > .3) return; trava = h + 420; pico = d; passo(Math.sign(e.deltaY)); }, { passive: false });
    addEventListener('keydown', e => { const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]; if (!d || coberto() || e.target.closest('input,select,textarea') || !noShow(d) || (e.key === ' ' && e.target.closest('button,a'))) return; e.preventDefault(); if (chegou() < .4) passo(d); });
    addEventListener('pointermove', () => { if (scrollY < (N + 1) * M.H) acorda(); }, { passive: true });
  }
  /* se a rolagem parar entre dois sabores, assenta no mais próximo */
  let n; const assenta = () => { const f = scrollY / M.H; if (!tocando && !solta && !salto && f < N + 1 && Math.abs(f - Math.round(f)) > .004) irY(Math.round(f) * M.H, true); };
  addEventListener('scroll', () => { clearTimeout(n); n = setTimeout(assenta, 220); }, { passive: true });
  /* rede de segurança: aparelho que não deixa rolar a parte de baixo perde o encaixe */
  let y1 = 0, ya = 0, descendo = true; addEventListener('touchstart', () => { tocando = true; }, { passive: true }); const solto = () => { tocando = false; y1 = scrollY; const base = (N + 1) * M.H; if (y1 > base + 70 && !raiz.classList.contains('livre')) { const c = y1; setTimeout(() => { if (!tocando && Math.abs(scrollY - base) < 3 && y1 === c && descendo) { raiz.classList.add('livre'); irY(c, true); } }, 900); } };
  addEventListener('touchend', solto, { passive: true }); addEventListener('touchcancel', solto, { passive: true });
  addEventListener('scroll', () => { if (tocando) { descendo = scrollY >= ya; ya = scrollY; } }, { passive: true });
}
/* espera a tela ficar parada antes de um trabalho pesado; se a pessoa já estiver na caixa, só cede a vez */
window.folga = () => new Promise(r => { if (window.ABRE && ABRE.segura) { setTimeout(r, 0); return; } const ver = () => { if (window.ABRE && ABRE.segura) return r(); const ja = scrollY > (N + .3) * M.H; if (ja || (!tocando && !rodandoMuito())) (window.requestIdleCallback && !ja ? c => requestIdleCallback(c, { timeout: 900 }) : c => setTimeout(c, 0))(() => r()); else setTimeout(ver, 160); }; ver(); });
const rodandoMuito = () => vel !== 0 || !!salto || solta || (p > 0 && p < 1) || (p === 1 && window.tem3D && q < 1);
addEventListener('resize', () => { medir(); barra(); });
/* foto que chega depois muda a altura do cardápio: a posição da caixa é refeita */
if (window.ResizeObserver) new ResizeObserver(() => { if (M.H || CALMO) { medir(); barra(); } }).observe($('#cardapio'));
addEventListener('load', medir); if (document.fonts) document.fonts.ready.then(medir);
/* começa na posição em que a página abriu */
function largada() { medir(); if (!CALMO) { encaixe(); p = prende(scrollY / M.H, 0, N); q = p >= 1 ? 1 : 0; acorda(); } }
