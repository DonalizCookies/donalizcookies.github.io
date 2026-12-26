/* Telas do site novo. As contas e validações vêm de regras.js; aqui é só desenho e caminho entre as telas. */

/* ---------- atualiza só o que mudou: não pisca, não perde o foco nem o que está sendo digitado ---------- */
const chaveNo = n => n.nodeType === 1 ? n.dataset.k || n.id || '' : '';
function morfa(el, html) { const t = document.createElement('template'); t.innerHTML = html; concilia(el, t.content); }
function concilia(a, b) {
  const comChave = new Map(); for (const n of a.childNodes) { const k = chaveNo(n); if (k) comChave.set(k, n); }
  let at = a.firstChild;
  for (const nb of [...b.childNodes]) {
    const k = chaveNo(nb); let na = k ? comChave.get(k) : at; if (!k) while (na && chaveNo(na)) na = na.nextSibling;
    if (na && na.nodeName === nb.nodeName) { if (na !== at) a.insertBefore(na, at); else at = at.nextSibling; casa(na, nb); } else a.insertBefore(nb, at);
  }
  while (at) { const p = at.nextSibling; at.remove(); at = p; }
}
function casa(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  if ('fixo' in a.dataset) return;
  const ativo = a === document.activeElement;
  if (a.nodeName === 'INPUT') { if (a.type === 'checkbox') a.checked = b.hasAttribute('checked'); else if (!ativo && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value') || ''; return; }
  if (a.nodeName === 'TEXTAREA') { if (!ativo && a.value !== b.textContent) a.value = b.textContent; return; }
  concilia(a, b); if (a.nodeName === 'OPTION') a.selected = b.hasAttribute('selected');
}

/* ---------- estado do desenho ---------- */
let base = 'montar', telaAnt = 'cardapio', palcoOk = false, tampaF = false, naCaixa3 = '', ultAto = '';
const nCaixa = () => totais().n;
const id3d = nome => ARTE[chaveFoto(nome)] ? chaveFoto(nome) : receitaDe(nome) ? 's3:' + receitaDe(nome) : '_';
const temConta = () => anivOn() || temGaveta() || logado() || contaPeloCupom();
const naFolha = () => C.tela === 'pedidos' || C.tela === 'conta';
const coberto = () => !!(ABRE.on || FERIAS.on || sheetEl || naFolha() || document.querySelector('.overlay,.festa-abre'));
const horaBoa = f => /[1-9]/.test(String(f || ''));               // "00" não é horário
function limpaHorarios() { const L = C.loja; if (!L || L._h) return; L._h = 1; ['retirada', 'entrega'].forEach(k => { for (const d in L[k] || {}) { const h = L[k][d] || [], bons = h.filter(horaBoa); L[k][d] = bons.length || !h.length ? bons : ['a combinar']; } }); }
function proxima(tipo) { const t = ck.tipo; ck.tipo = tipo; const d = datasDisponiveis()[0]; ck.tipo = t; return d || ''; }
const diaTxt = d => `${wdLong(d).replace('-feira', '')}, ${ddmm(d)}`;
const resumoEntrega = () => ck.data ? `${ck.tipo === 'entrega' ? 'Entrega' : 'Retirada'} ${wdShort(ck.data)}, ${ddmm(ck.data)}` : 'Falta escolher o dia';
/* o que aparece dentro da caixa 3D: avulsos, cookies dos combos, presente e cupom */
function itens() {
  const L = []; const poeN = (nome, q) => { for (let i = 0; i < q; i++) L.push({ id: id3d(nome) }); };
  if (base === 'enviado') { const p = pedidoAtual(); (p ? p.itens : []).forEach(i => i.sabores ? i.sabores.forEach(s => poeN(s.nome, s.qtd)) : poeN((sabPub(i.refId) || i).nome, i.qtd)); }
  else if (C.loja) { const u = usoPorSabor(); C.loja.sabores.forEach(s => poeN(s.nome, u[s.id] || 0)); }
  return L.slice(0, 9);
}
const pedidoAtual = () => (C.ultimo && C.pedidos[C.ultimo.id]) || C.ultimo;
const LUGAR = []; for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) LUGAR.push([(x - 1) * 30 + (z % 2 ? 5 : -3), z]);
function poeNaCaixa(forca) {
  const L = itens(), k = L.map(s => s.id).join(); if (k === naCaixa3 && !forca) return; naCaixa3 = k; if (window.caixa3D) caixa3D.itens(L); if (!$('.vitrine').classList.contains('sem3d')) return; const cx = $('#dentro');
  while (cx.children.length > L.length) cx.lastChild.remove();
  L.forEach((s, i) => { let im = cx.children[i]; if (!im) { im = new Image(); im.alt = ''; cx.append(im); } im.src = s.id === '_' ? BRAND.cookie : s.id.startsWith('s3:') ? `img/s3-${s.id.slice(3)}.webp` : `img/${s.id}-mini.webp`; const [x, z] = LUGAR[i]; im.style.transform = `translate3d(${x * 1.55}%,${-8 - (i % 2) * 5}%,calc(var(--d)*${(z - 1) * .3})) rotateY(20deg) rotateX(12deg) rotate(${(i * 37 % 13) - 6}deg)`; });
}
window.arrumar = () => poeNaCaixa(true);
function tampa(f) { if (f === tampaF) return; tampaF = f; $('#cx').classList.toggle('fechada', f); if (window.caixa3D) caixa3D.fechar(f); const fora = $('.fora svg'); if (f && !CALMO) { fora.style.opacity = 0; setTimeout(() => { fora.style.opacity = 1; escreverLiz(fora); }, 950); } }

/* ---------- desenha tudo ---------- */
function render() {
  limpaHorarios(); aplicarFerias(); aplicarNatal(); aplicarFesta(); climaAtual();
  if (C.tela === 'enviado' && C.loja && nCaixa()) C.tela = 'cardapio';                    // começou outra caixa
  if (C.tela === 'conta' && C.loja && !temConta()) C.tela = 'cardapio';
  if (!naFolha()) base = C.tela === 'enviado' ? 'enviado' : 'montar';
  if (C.loja && !palcoOk) { palcoOk = true; montaPalco(C.loja.sabores.filter(s => !s.natal && s.max > 0 && ARTE[chaveFoto(s.nome)]).slice(0, 5)); largada(); }
  const foco = document.activeElement, linha = foco && foco.closest && foco.closest('#resumo li');
  P.forEach(T => morfa(T.in, compraDe(T.s)));
  morfa($('.abre'), heroHtml() + (CALMO && window.APARELHO_PARADO ? '<p class="mov" data-k="mov">As animações estão desligadas neste aparelho. <button data-tela="mov">Ver com animações</button></p>' : '')); morfa($('#menu'), menuHtml()); morfa($('#cardapio'), cardapioHtml());
  morfa($('#pedido'), !C.loja ? '<h2 id="cxTit" tabindex="-1">Sua caixa</h2>' : base === 'enviado' ? enviadoHtml() : caixaHtml());
  if (linha && !linha.isConnected) ($('#resumo .mais') || $('#cxTit')).focus({ preventScroll: true });
  if (naFolha()) { morfa($('#view'), C.tela === 'conta' ? (anivOn() ? `<div class="palcoF daConta" data-k="festaC" data-festa="${esc(nomeFesta())}" data-fixo></div>` : '') + tConta() : pedidosHtml()); $('#fTit').textContent = C.tela === 'conta' ? 'Minha conta' : 'Meus pedidos'; $('#folha').classList.toggle('comFesta', C.tela === 'conta' && anivOn()); $$('#folha nav button').forEach(b => { b.setAttribute('aria-current', b.dataset.t === C.tela); b.hidden = b.dataset.t === 'conta' && !temConta(); }); }
  const n = C.loja ? nCaixa() : 0, on = n > 0 && base === 'montar' && podePedir();
  if (C.loja) $('#bTotal').textContent = fmt(totais().total); caixaTopo(on ? n : 0);
  document.body.classList.toggle('cheia', on); document.body.style.setProperty('--sobra', on && !M.largo ? '82px' : '0px');
  $('#pedido').classList.toggle('vazia', !n && base === 'montar'); poeNaCaixa();
  requestAnimationFrame(() => { medir(); barra(); ligaQuadros(); if (window.chegadas) chegadas(); });
  if (C.tela !== telaAnt) { const de = telaAnt; telaAnt = C.tela; navega(C.tela, de); }
}
/* botão da caixa no topo (só no computador) */
function caixaTopo(n) { const b = $('#cxTopo'); b.classList.toggle('tem', n > 0); b.querySelector('span').textContent = n ? plural(n, 'cookie') : 'Sua caixa'; b.querySelector('b').textContent = n ? fmt(totais().total) : ''; b.setAttribute('aria-label', n ? `Ver sua caixa, ${plural(n, 'cookie')}, ${fmt(totais().total)}` : 'Ver sua caixa'); }
/* férias: a praia em 3D cobre o site inteiro enquanto estiver ligada no app; quem já tem pedido continua acompanhando */
function aplicarFerias() {
  if (!C.loja) return; const on = feriasOn(); if (!on) { if (FERIAS.on) { FERIAS.desliga(); camadas(); ABRE.pousou = true; medir(); acorda(); toast('Voltamos! Já dá para pedir.'); } else if (ABRE.on && ABRE.modo === 'ferias' && !natalOn()) ABRE.mostra('padrao'); return; }
  const f = C.loja.ferias, d = { volta: f.volta, recado: f.recado, whatsapp: C.loja.whatsapp, pedidos: Object.keys(C.pedidos || {}).length > 0, verPedidos: () => { ultAto = 'ir'; C.tela = 'pedidos'; render(); } };
  if (FERIAS.on) return FERIAS.muda(d); if (sheetEl && !sheetEl.dataset.trava) fecharSheet(); if (naFolha()) C.tela = 'cardapio';
  const chega = FERIAS.liga(d); ABRE.esquece('praia'); if (!(ABRE.on && ABRE.modo === 'ferias')) ABRE.mostra('ferias', { falta: ['loja', 'praia'] }); camadas(); chega.then(() => ABRE.pronto('praia'));
}
/* avisa a tela de carregamento e guarda a época para a próxima visita */
function climaAtual() {
  if (!C.loja) { if (C.erroLoja) { ABRE.pronto('loja'); ABRE.pronto('festa'); } return; }
  const an = emSemanaAniv(); if (!an && (C.anon === true || C.contaPronta)) ABRE.pronto('festa');
  if (feriasOn()) ABRE.guarda('ferias', { ate: C.loja.ferias.volta || '' }); else if (natalOn()) ABRE.guarda('natal', { ate: natalRegra().fim }); else if (an) ABRE.guarda('aniv', { nome: primNome().slice(0, 14), ate: (situacaoBrinde().semana || {}).fim || todayISO() }); else if (C.anon === true || C.contaPronta) ABRE.guarda('padrao');
  ABRE.pronto('loja');
}
function renderTopo() { render(); }
const tCardapio = () => '';

/* ---------- caminho entre as telas ---------- */
let voltaFoco = null, soFecha = false;
function navega(t, de) {
  const f = $('#folha'), fica = soFecha; soFecha = false;
  if (naFolha()) { if (f.hidden) { voltaFoco = document.activeElement; f.hidden = false; void f.offsetWidth; } f.classList.add('on'); $('#view').scrollTop = 0; camadas(); $('#fTit').focus({ preventScroll: true }); return; }
  if (!f.hidden && f.classList.contains('on')) { f.classList.remove('on'); setTimeout(() => { if (!f.classList.contains('on')) f.hidden = true; }, CALMO ? 0 : 420); camadas(); if (voltaFoco && voltaFoco.isConnected) voltaFoco.focus({ preventScroll: true }); }
  if (fica) return;
  if (t === 'carrinho' || t === 'enviado') { requestAnimationFrame(() => { medir(); verCaixa(); }); if (t === 'enviado') { setTimeout(() => { tampa(true); $('#cxTit').focus({ preventScroll: true }); }, 700); } }
  else if (['ir', 'gav-usar', 'gav-ver'].includes(ultAto) && de !== 'enviado') requestAnimationFrame(() => { medir(); CALMO ? irY(yDe($('#lista'))) : irSecao('lista'); });
  if (t !== 'enviado') tampa(false);
}
const verCaixa = () => CALMO ? irY(M.caixa) : irSecao('caixa');
/* o que está embaixo de uma janela sai do alcance do teclado e do leitor de tela */
function camadas() { const jan = document.querySelector('.overlay:not(.saindo)'), fo = naFolha(); $('main').inert = $('#topo').inert = $('#barra').inert = !!jan || fo || FERIAS.on; $('#folha').inert = !!jan; const fe = $('#ferias'); if (fe) { fe.inert = !!jan || fo; FERIAS.pausa(!!jan || fo); } }

/* ---------- topo e abertura ---------- */
function menuHtml() {
  const at = Object.values(C.pedidos).filter(p => ['novo', 'confirmado', 'parcial'].includes(p.status)).length, pres = C.loja && C.anon === false && situacaoBrinde().ok && !cart.b;
  return `${C.loja && natalOn() ? `<button class="som" data-act="natal-som" aria-pressed="${!NT.mudo}" aria-label="${NT.mudo ? 'Ligar' : 'Desligar'} os sons">${ic(NT.mudo ? 'mudo' : 'som')}</button>` : ''}<a href="#lista">Cardápio</a><button data-act="ir" data-t="pedidos">Pedidos${at ? `<i>${at}</i>` : ''}</button>${temConta() ? `<button data-act="ir" data-t="conta">Conta${pres || (pendGaveta() && !logado()) ? '<i class="pt"></i>' : ''}</button>` : ''}`;
}
function heroHtml() {
  const L = C.loja, disp = L ? L.sabores.filter(s => s.max > 0 && !s.natal) : [], min = disp.length ? fmt(Math.min(...disp.map(s => temDesconto() ? round2(s.preco * .95) : s.preco))) : '', d = L ? proxima('retirada') : '';
  const linhas = [d ? `Retirada a partir de <b>${diaTxt(d)}</b>` : 'Escolha seus sabores da semana', min && `Cookies a partir de <b>${min}</b>`].filter(Boolean).join('<br>');
  const ver = `<a class="bt cheio" href="${N ? '#s-' + DEST[0].id : '#lista'}">Conhecer os sabores</a>`, ja = N ? '<a class="bt texto" href="#lista">Já sei o que quero</a>' : '';
  if (L && !podePedir()) return `<h1 class="selo"><b>Cookies</b> <span>artesanais</span></h1><p><b>Pedidos pausados no momento.</b><br>Dá para ver os sabores e falar com a gente.</p><div class="acoes">${ver}${L.whatsapp ? `<a class="bt texto" href="${waLoja()}" target="_blank" rel="noopener">Chamar no WhatsApp</a>` : ja}</div>`;
  if (L && emSemanaAniv()) { const st = situacaoBrinde(); return `<h1>Feliz aniversário, ${esc(primNome())}!</h1><p>${st.ok ? 'Seu cookie de presente está liberado.<br>Escolha qualquer sabor da semana.' : 'Esta semana é sua.<br>A Dona Liz deseja um dia bem doce.'}</p><div class="acoes">${st.ok ? `<button class="bt cheio" data-act="brinde">${brindeNoCarrinho() ? 'Trocar meu presente' : 'Escolher meu presente'}</button>` : ver}<button class="bt texto" data-act="parabens">${ic('nota')} Ouvir os parabéns</button></div>`; }
  if (L && natalOn()) return `<h1>Natal Dona Liz</h1><p>${natalEncerrado() ? 'O cardápio de Natal já encerrou.' : `Pedidos de Natal até <b>${ddmmISO(natalRegra().ate)}</b>.`}<br>Retirada de <b>${ddmmISO(natalRegra().de)}</b> a <b>${ddmmISO(natalRegra().fim)}</b>.</p><div class="acoes"><a class="bt cheio" href="#lista">Ver o especial de Natal</a>${ja.replace('#lista', N ? '#s-' + DEST[0].id : '#lista').replace('Já sei o que quero', 'Sabores de sempre')}</div>`;
  return `<h1 class="selo"><b>Cookies</b> <span>artesanais</span></h1><p>${linhas}</p><div class="acoes">${ver}${ja}</div>`;
}
const waLoja = () => { const w = digits((C.loja || {}).whatsapp); return `https://wa.me/${w.length <= 11 ? '55' + w : w}`; };

/* ---------- cardápio ---------- */
const precoHtml = (v, desc) => desc ? `<s>${fmt(v)}</s> ${fmt(round2(v * .95))}` : fmt(v);
/* foto: a enviada pelo app, a recortada do portfólio ou, na falta das duas, o cookie da marca */
const tipoFoto = nome => fotoAppDe(nome) ? 'app' : ARTE[chaveFoto(nome)] ? 'corte' : 'marca';
const fotoMural = nome => tipoFoto(nome) === 'app' ? fotoSab(nome) : tipoFoto(nome) === 'corte' ? `img/${chaveFoto(nome)}-med.webp` : srcSab(nome);
const mini = nome => `<span class="fo ${tipoFoto(nome)}"><img src="${srcSab(nome)}" alt="" loading="lazy" decoding="async"></span>`;
/* nome em bloco, no jeito do logo: as linhas são quebradas para ocupar a mesma largura */
const travas = {};
function trava(nome, alvo, teto) {
  const k = nome + alvo + teto; if (travas[k]) return travas[k]; const ps = nome.replace(/\(.*?\)/g, '').trim().toUpperCase().split(/\s+/).filter(Boolean).slice(0, 5), larg = s => [...s].reduce((a, c) => a + (c === ' ' ? 300 : (LETRAS[c] || LETRAS[c.normalize('NFD')[0]] || [800])[0]), 0) * .985; let melhor = null;
  for (let m = 0; m < 1 << Math.max(0, ps.length - 1); m++) { const L = [ps[0]]; ps.slice(1).forEach((p, i) => { if (m >> i & 1) L.push(p); else L[L.length - 1] += ' ' + p; }); const h = L.map(l => Math.min(teto, 970 / larg(l))), H = h.reduce((a, b) => a + b, 0) + .05 * (L.length - 1), sobraL = L.reduce((a, l, i) => a + Math.max(0, 970 / larg(l) - h[i]), 0), nota = Math.abs(H - alvo) + (Math.max(...h) - Math.min(...h)) * .35 + sobraL * .8; if (!melhor || nota < melhor.nota) melhor = { L, h, nota, H }; }
  return travas[k] = `<span class="tv" aria-hidden="true">${melhor.L.map((l, i) => `<b style="font-size:${(melhor.h[i] * 100 / .714).toFixed(2)}cqw">${esc(l)}</b>`).join('')}</span>`;
}
/* cor de cada sabor: a da arte, a da receita ou, para os novos, uma da paleta */
const COR3 = { ice: ['#fff0c8', '#f6d995', '#3a1a0d'], icenutella: ['#f0cd9a', '#dda463', '#3a1a0d'], baiana: ['#fff7e6', '#f3dfb8', '#6b2f12'], caramelo: ['#f9b954', '#e8952a', '#3a1607'], matilda: ['#4b241c', '#26100b', '#f6dcb4'], ninhonutella: ['#fbe3bd', '#ecbf83', '#4a2110'], brigadeiro: ['#7a4029', '#54230f', '#fbe3c1'], biscoito: ['#e9d9c4', '#cdb291', '#24130d'], panetone: ['#c2343a', '#8b1a21', '#ffe6bd'], gengibre: ['#2b6a4c', '#173f2c', '#f8e3b4'] };
const PALETA = [['#f9b954', '#e8952a', '#3a1607'], ['#9c422a', '#7c2f1b', '#fdebd0'], ['#fbe3bd', '#ecbf83', '#4a2110'], ['#5a2c17', '#3a1a0d', '#fbeedb']];
const corDe = s => { const a = ARTE[chaveFoto(s.nome)]; return a ? [a.cor.l, a.cor.b, a.cor.t] : COR3[receitaDe(s.nome)] || PALETA[[...s.nome].reduce((x, c) => x + c.charCodeAt(0), 0) % 4]; };
const vars = c => `--l:${c[0]};--b:${c[1]};--t:${c[2]}`;
function linhaSab(s) {
  const q = cart.s[s.id] || 0, resta = sobra(s.id), tf = tipoFoto(s.nome), pouco = s.max <= 5 ? (resta <= 0 ? 'todos na sua caixa' : resta === 1 ? 'resta só 1' : `últimos ${resta}`) : '';
  return `<li data-k="${s.id}" class="tl ${tf}${q ? ' tem' : ''}" style="${vars(corDe(s))}"><button class="ab" data-act="ficha" data-id="${s.id}" aria-label="${esc(s.nome)}, ver ingredientes">${trava(s.nome, .5, .42)}<span class="fo"><img src="${fotoMural(s.nome)}"${fgAttr(s.nome)} alt="" loading="lazy" decoding="async"></span>${pouco ? `<span class="pou">${pouco}</span>` : ''}<span class="ds" aria-hidden="true">${esc(fichaCurta(s).t)}</span></button><span class="v">${precoHtml(s.preco, temDesconto())}</span>${passador(s, q, resta <= 0 || !podeItem(s))}</li>`;
}
/* esgotados saem do mural e viram uma lista curta */
const esgotados = L => L.length ? `<div class="fora-hoje"><h4>Esgotados por enquanto</h4><ul>${L.map(s => `<li data-k="${s.id}"><button data-act="ficha" data-id="${s.id}">${mini(s.nome)}<b>${esc(s.nome)}</b></button></li>`).join('')}</ul></div>` : '';
const economia = c => c.tipo === 'livre' ? 0 : Math.max(0, round2((c.itens || []).reduce((a, i) => a + ((sabPub(i.saborId) || {}).preco || 0) * i.qtd, 0) - c.preco));
/* cada combo é um cartaz com a própria caixa em 3D, já com o que vem dentro */
const CORCB = [['#f3ab4a', '#e08a1e', '#2b1006', '#cc7313', '#2b1006', '#fff1dd'], ['#9c422a', '#73291a', '#fdebd0', '#b5553a', '#ffd68a', '#2b1006'], ['#fbe3bd', '#efc588', '#3a1a0d', '#dfa85f', '#4a2110', '#fff1dd'], ['#5f301a', '#3a1a0d', '#fbeedb', '#7d4122', '#f6b75c', '#2b1006']], CORNT = ['#c93a40', '#8b1a21', '#fff0dc', '#e2646a', '#f0c873', '#2b1006'];
function dentroCombo(c) {
  if (c.tipo !== 'livre') return c.itens.flatMap(i => Array(i.qtd).fill(id3d((sabPub(i.saborId) || i).nome))).slice(0, 9);
  const op = C.loja.sabores.filter(s => s.max > 0 && (!s.natal || c.natal)).map(s => id3d(s.nome)), un = [...new Set(op)]; return Array.from({ length: Math.min(9, c.qtdLivre) }, (_, i) => un[i % un.length]).filter(Boolean);
}
function cartaoCombo(c, i) {
  const livre = c.tipo === 'livre', soma = C.loja.sabores.reduce((a, s) => a + Math.max(0, sobra(s.id)), 0), ok = livre ? soma >= c.qtdLivre : maxCombo(c) > 0, qn = cart.c.filter(l => l.comboId === c.id).reduce((a, l) => a + l.qtd, 0), eco = economia(c), capa = capaCombo(c), k = c.natal ? CORNT : CORCB[i % 4], pode = ok && podeItem(c), n = livre ? c.qtdLivre : c.itens.reduce((a, x) => a + x.qtd, 0);
  return `<article class="cbo${ok ? '' : ' fim'}" data-k="${c.id}" style="${vars(k)};--n:${k[3]};--bt:${k[4]};--btt:${k[5]}"><svg class="crista" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true"><path fill="${k[1]}" d="M0 46C180 6 330 14 520 46S880 92 1200 46V91H0Z"/></svg>
    <div class="letras">${trava(c.nome, .62, .46)}</div>
    <div class="palco3" data-caixa="${dentroCombo(c).join()}" data-lado="${i % 2 ? -1 : 1}" data-fixo></div>
    <div class="cbi"><h4>${esc(c.nome)}</h4><span class="pr">${ok ? fmt(c.preco) : 'Esgotado'}</span><p>${livre ? `Você escolhe ${plural(c.qtdLivre, 'cookie')}, misturando os sabores do seu jeito.` : esc(c.descricao || plural(n, 'cookie'))}${ok && eco >= .5 ? `<em>economize ${fmt(eco)}</em>` : ''}</p>
      <button class="bt" data-act="${livre ? 'combo-montar' : 'combo-add'}" data-id="${c.id}"${pode ? '' : ' disabled'}>${!podePedir() ? 'Pedidos pausados' : !ok ? 'Esgotado' : livre ? 'Montar minha caixa' : qn ? 'Colocar mais um' : 'Colocar na caixa'}</button>
      <div class="cbm"><button data-act="combo" data-id="${c.id}">${(c.fotos || []).length || capa ? 'Ver fotos e detalhes' : 'Ver o que vem'}</button>${qn ? `<span>${qn} na sua caixa</span>` : ''}</div></div>
    ${capa ? `<button class="capa" data-act="combo" data-id="${c.id}" aria-label="Ver fotos de ${esc(c.nome)}"><img src="${capa}" alt=""></button>` : ''}</article>`;
}

/* ---------- aniversário: a cena em 3D leva o nome da pessoa ---------- */
const nomeFesta = () => primNome().slice(0, 12) || 'seu/nome';
function anivHtml() {
  if (!anivOn()) return ''; const lg = C.anon === false, st = lg ? situacaoBrinde() : {}, sem = lg && emSemanaAniv(), b = brindeNoCarrinho(), quando = s => s ? `de ${dataBR(s.ini)} a ${dataBR(s.fim)}` : 'no seu aniversário';
  const [h, p, a] = !lg || !C.conta ? ['Seu aniversário ganha um cookie', 'Crie sua conta e, na semana do seu aniversário, o site entra em festa com o seu nome e você escolhe um cookie por nossa conta.', '<button class="bt" data-act="ir" data-t="conta">Criar minha conta</button>']
    : st.ok ? [b ? 'Seu presente já está na caixa' : 'Seu cookie de presente está liberado', b ? `Você escolheu ${esc(b.nome)}. É só enviar o pedido.` : `Escolha qualquer sabor da semana. Vale até ${dataBR(st.semana.fim)}.`, `<button class="bt" data-act="brinde">${b ? 'Trocar o sabor' : 'Escolher meu cookie'}</button>`]
    : sem ? ['Feliz aniversário!', st.motivo === 'usado' ? 'Seu presente deste ano já foi pedido. Bom apetite!' : `Seu primeiro presente libera ${quando(st.prox)}.`, '']
    : ['Seu presente está guardado', `Ele libera na semana do seu aniversário, ${quando(st.prox)}.`, ''];
  return `<section class="aniv" aria-label="Aniversário"><svg class="crista" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true"><path fill="#250d05" d="M0 46C180 6 330 14 520 46S880 92 1200 46V91H0Z"/></svg>${ABRE.bandeiras()}<div class="palcoF" data-festa="${esc(nomeFesta())}" data-fixo></div><div class="anvt"><h3>${h}</h3><p>${p}</p>${a}<button class="sopro" data-tela="soprar">Assoprar a velinha</button></div></section>`;
}
/* liga cada espaço da página ao motor 3D */
const Q3 = new Map(); let festaAbre = null;
function ligaQuadros() {
  if (!window.estudio) return; for (const [el, Q] of Q3) if (!el.isConnected) { estudio.tira(Q); Q3.delete(el); }
  $$('[data-caixa]').forEach(el => { const ids = el.dataset.caixa.split(',').filter(Boolean), Q = Q3.get(el); if (Q) estudio.troca(Q, ids); else Q3.set(el, estudio.combo(el, ids, { lado: +el.dataset.lado || 1 })); });
  $$('[data-festa]').forEach(el => { const Q = Q3.get(el); if (Q) Q.nome = el.dataset.festa; else Q3.set(el, estudio.festa(el, el.dataset.festa)); });
  $$('[data-globo]').forEach(el => { if (!Q3.get(el)) Q3.set(el, estudio.globo(el)); });
}
window.aoTerEstudio = ligaQuadros;
/* abertura da semana do aniversário: a mesma cena, em tela cheia */
function abrirFesta() {
  let visto = false; try { visto = sessionStorage.getItem('dl_festa') === todayISO(); sessionStorage.setItem('dl_festa', todayISO()); } catch (e) { } if (visto) { parabensUmaVezPorDia(); return; }
  const o = document.createElement('div'); o.className = 'festa-abre'; o.setAttribute('role', 'status'); o.innerHTML = `${ABRE.bandeiras()}<div class="palcoF" data-festa="${esc(nomeFesta())}"></div><div class="fa-cx"><span class="so-leitor">Feliz aniversário, ${esc(primNome())}!</span><p>A Dona Liz preparou esta semana para você.</p></div>`; document.body.append(o); parabensUmaVezPorDia(); ABRE.festa = true; ligaQuadros();
  const feita = window.estudio && estudio.pronta; if (!feita && window.estudio !== null) ABRE.esquece('festa');
  if (!ABRE.on || ABRE.modo === 'padrao') { if (!feita) ABRE.mostra('aniv', { nome: primNome().slice(0, 14), falta: ['loja', 'festa'] }); } else ABRE.precisa('festa');
  const fim = () => { o.classList.add('fim'); ABRE.festa = false; ABRE.pousou = true; acorda(); setTimeout(() => { o.remove(); ligaQuadros(); }, 700); }; let ja = 0, n = 0;
  const ver = () => { if (ABRE.on) return setTimeout(ver, 80); n += .12; if (!ja && window.estudio && estudio.pronta) { ja = n; setTimeout(() => window.estudio && estudio.soprar(), 1500); } if ((ja && n - ja > 4.6) || (!ja && n > 1)) fim(); else setTimeout(ver, 120); };
  o.addEventListener('click', e => { if (!e.target.closest('canvas')) fim(); }); ver();
}

function cardapioHtml() {
  const L = C.loja;
  if (C.erroLoja && !L) return `<h2>Ops!</h2><p class="sub">${esc(C.erroLoja)}</p><button class="bt cheio" data-tela="recarregar">Tentar de novo</button>`;
  if (!L) return '<h2>Todos os sabores</h2><p class="sub">Abrindo o cardápio…</p><ul class="linhas osso" aria-hidden="true"><li></li><li></li><li></li><li></li></ul>';
  if (!(L.sabores || []).length) return `<h2>Cardápio saindo do forno</h2><p class="sub">Os sabores desta semana ainda não foram colocados. Volte em breve${L.whatsapp ? ` ou <a href="${waLoja()}" target="_blank" rel="noopener">chame no WhatsApp</a>` : ''}.</p>`;
  const lib = combosLiberados(), desc = temDesconto(), ord = l => [...l].sort((a, b) => (a.max <= 0) - (b.max <= 0)), nt = natalOn();
  const SR = ord(L.sabores.filter(s => !s.natal)), SN = nt ? ord(L.sabores.filter(s => s.natal)) : [], CR = (L.combos || []).filter(c => !c.natal), CN = nt ? (L.combos || []).filter(c => c.natal) : [], temNt = SN.length || CN.length;
  const r = proxima('retirada'), e = proxima('entrega');
  const TR = SR.filter(s => s.max > 0), EG = SR.filter(s => s.max <= 0), aniv = `<div data-k="aniv">${anivHtml()}</div>`, noTopo = emSemanaAniv();
  const combos = !CR.length ? '' : lib ? `<section data-k="combos" class="cbs" aria-label="Combos">${CR.map(cartaoCombo).join('')}</section>` : '<p data-k="combos" class="volta">Os combos voltam na quarta. Hoje os sabores estão com 5% de desconto.</p>';
  return `<div data-k="cab"><h2>Cardápio</h2><p class="sub">${podePedir() ? `${TOQUE ? 'Toque' : 'Clique'} no + e o cookie vai direto para a sua caixa.` : 'Pedidos pausados no momento. Você pode ver os sabores.'}</p>
    <ul class="infos">${podePedir() ? `${r ? `<li>${ic('store')}<span>Retirada a partir de <b>${diaTxt(r)}</b></span></li>` : ''}${e ? `<li>${ic('truck')}<span>Entrega a partir de <b>${diaTxt(e)}</b></span></li>` : ''}${!r && !e ? `<li>${ic('cal')}<span>Sem datas abertas agora</span></li>` : ''}<li class="${desc ? 'on' : ''}">${ic('tag')}<span>${desc ? '<b>5% de desconto hoje</b> nos sabores' : '5% de desconto nos sabores toda segunda e terça'}</span></li>` : `<li>${ic('wa')}<span><a href="${waLoja()}" target="_blank" rel="noopener">Fale com a gente no WhatsApp</a></span></li>`}</ul></div>
    ${noTopo ? aniv : ''}
    <div data-k="natal">${areaNatal(SN.filter(s => s.max > 0).map(linhaSab), CN.map(cartaoCombo), !lib)}</div>
    ${lib ? combos : ''}
    <section data-k="sab" class="msb"><h3>${temNt ? 'Sabores de sempre' : 'Sabores'}</h3><ul class="mural">${TR.map(linhaSab).join('')}</ul>${esgotados(EG.concat(SN.filter(s => s.max <= 0)))}</section>
    ${lib ? '' : combos}${noTopo ? '' : aniv}`;
}

/* ---------- ficha do sabor ---------- */
function sheetSabor(id) {
  const s = sabPub(id); if (!s) return; const q = cart.s[id] || 0, resta = sobra(id), esg = s.max <= 0, desc = temDesconto(), ficha = fichaSab(s), tf = tipoFoto(s.nome), k = chaveFoto(s.nome), A = ARTE[k], pr = fmt(desc ? round2(s.preco * .95) : s.preco);
  const img = tf === 'app' ? `<img class="app" src="${fotoSab(s.nome)}"${fgAttr(s.nome)} alt="Cookie ${esc(s.nome)}">` : tf === 'corte' ? `<img class="b" src="img/${k}-b.webp" alt=""><img class="a" src="img/${k}-a.webp" alt="Cookie ${esc(s.nome)}">` : `<img class="mr${receitaDe(s.nome) ? ' s3' : ''}" src="${srcSab(s.nome)}" alt="Ilustração do cookie ${esc(s.nome)}">`;
  const html = `<div class="cartaz ${tf}"${tf !== 'app' ? ` style="${vars(corDe(s))}"` : ''}>${img}<button class="icon-btn" data-act="fechar" aria-label="Fechar">${ic('x')}</button></div>
  <div class="sh-body ficha"><h2>${esc(s.nome)}</h2><p class="pv">${precoHtml(s.preco, desc)} ${dispHtml(s, resta, q > 0)}</p>${ficha ? `<p>${esc(ficha)}</p>` : ''}</div>
  <footer class="sh-foot">${esg ? '<button class="btn" data-act="fechar">Voltar ao cardápio</button>' : q ? `${passador(s, q, resta <= 0 || !podeItem(s))}<button class="btn primary" data-act="fechar">Continuar escolhendo</button>` : `<button class="btn primary" data-act="sq" data-id="${id}" data-d="1"${resta <= 0 || !podeItem(s) ? ' disabled' : ''}>${podePedir() ? `Colocar na caixa · ${pr}` : 'Pedidos pausados'}</button>`}</footer>`;
  if (sheetEl && sheetEl._sab === id) morfa($('.sheet', sheetEl), html); else { abrirSheet(html); sheetEl._sab = id; }
}

/* ---------- a caixa é o carrinho ---------- */
const op = (ato, v, on, tit, sub, dis) => `<button data-act="${ato}" data-v="${v}" aria-pressed="${on}"${dis ? ' disabled' : ''}><b>${tit}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
const campo = (id, rot, val, x = '') => `<label class="fld" data-k="l-${id}"><span>${rot}</span><input id="${id}" value="${esc(val)}" ${x}></label>`;
function linhaCx(l) {
  const pm = l.stepper ? `<div class="pm"><button class="menos" data-act="${l.id ? 'sq' : 'cq'}" data-id="${l.id || l.key}" data-d="-1" aria-label="Tirar um ${esc(l.nome)}">${MENOS}</button><output>${l.q}</output><button class="mais" data-act="${l.id ? 'sq' : 'cq'}" data-id="${l.id || l.key}" data-d="1" aria-label="Mais um ${esc(l.nome)}"${l.resta <= 0 ? ' disabled' : ''}>${MAIS}</button></div>`
    : l.k.startsWith('cp:') ? '<span></span>' : `<button class="tira" data-act="${l.brinde ? 'brm' : 'crm'}" data-id="${l.key || ''}">Tirar<span class="so-leitor"> ${esc(l.nome)}</span></button>`;
  return `<li data-k="${esc(l.k)}"><span class="nm">${esc(l.nome)}${l.sub ? `<small>${esc(l.sub)}</small>` : ''}</span>${pm}<span class="vl">${l.brinde ? 'Grátis' : fmt(l.q * l.preco)}</span></li>`;
}
function caixaHtml() {
  const L = C.loja, linhas = linhasCarrinho(), t = totais();
  if (!linhas.length) return `<h2 id="cxTit" tabindex="-1">Sua caixa está vazia</h2><p class="vaz">${cart.cup && cart.cup.d ? `O cupom <b>${esc(cart.cup.d.codigo)}</b> já está aplicado. Agora é só escolher os cookies.` : 'Escolha um sabor e ele cai aqui dentro.'}</p><a class="bt cheio largo" href="#lista">Escolher sabores</a>`;
  const nat = natalCarrinho(), temEnt = !!listaDias(L.entrega); if (ck.tipo !== 'retirada' && (nat || !temEnt)) { ck.tipo = 'retirada'; ck.faixa = null; }
  const datas = datasDisponiveis(); if (ck.data && !datas.includes(ck.data)) { ck.data = null; ck.faixa = null; } if (!ck.data && datas.length) ck.data = datas[0];
  const fx = faixasDe(ck.data); if (ck.faixa && !fx.includes(ck.faixa)) ck.faixa = null; if (!ck.faixa && fx.length === 1) ck.faixa = fx[0];
  const ent = ck.tipo === 'entrega', am = addDays(todayISO(), 1), bairros = (L.taxas || []).slice().sort((a, b) => a.bairro.localeCompare(b.bairro, 'pt-BR'));
  return `<h2 id="cxTit" tabindex="-1">${plural(t.n, 'cookie')} na sua caixa</h2>
  <div data-k="li"><ul id="resumo">${linhas.map(linhaCx).join('')}</ul><a class="maisc" href="#lista">Colocar mais cookies</a></div>
  <div data-k="cupom">${blocoCupom(t)}</div>
  <section data-k="dados"><h3>Seus dados</h3><div class="par">${campo('d-nome', 'Nome', dados.nome, 'autocomplete="name" maxlength="80"')}${campo('d-telefone', 'WhatsApp com DDD', dados.telefone, 'inputmode="tel" autocomplete="tel" maxlength="20" placeholder="(11) 90000-0000"')}</div></section>
  <section data-k="receber"><h3>Como quer receber?</h3>${nat ? `<p class="aviso"><b>Pedido com itens de Natal: só retirada.</b> Pedidos até ${ddmmISO(natalRegra().ate)}, retirada de ${ddmmISO(natalRegra().de)} a ${ddmmISO(natalRegra().fim)}.</p>` : `<div class="op meio">${op('tipo', 'retirada', !ent, 'Retirar', 'sem taxa')}${op('tipo', 'entrega', ent, 'Entrega', temEnt ? 'taxa por bairro' : 'sem dias agora', !temEnt)}</div>`}${!ent && L.enderecoRetirada ? `<p class="nota">Retirada em <b>${esc(L.enderecoRetirada)}</b></p>` : ''}</section>
  ${ent ? `<section data-k="onde"><div class="par um"><label class="fld" data-k="l-bairro"><span>Bairro</span><select id="d-bairro"><option value="">Escolha o bairro</option>${bairros.map(b => `<option value="${esc(b.bairro)}"${!ck.bairroOutro && norm(b.bairro) === norm(dados.bairro) ? ' selected' : ''}>${esc(b.bairro)} · ${fmt(b.valor)}</option>`).join('')}<option value="__outro"${ck.bairroOutro ? ' selected' : ''}>Meu bairro não está na lista</option></select></label>${ck.bairroOutro ? campo('d-bairro-outro', 'Qual bairro?', dados.bairro) + '<p class="nota" data-k="n-bairro">A Dona Liz confirma a taxa com você pelo WhatsApp.</p>' : ''}${campo('d-endereco', 'Rua, número e complemento', dados.endereco, 'autocomplete="street-address"')}</div></section>` : ''}
  <section data-k="dia" id="p-dia"><h3>Que dia?</h3>${datas.length ? `<div class="op dias">${datas.map(d => op('data', d, ck.data === d, d === am ? 'amanhã' : wdShort(d), ddmm(d))).join('')}</div>` : `<p class="aviso">Sem datas de ${ck.tipo} abertas agora.${L.whatsapp ? ` <a href="${waLoja()}" target="_blank" rel="noopener">Fale com a gente no WhatsApp</a>.` : ''}</p>`}</section>
  ${ck.data && fx.length ? `<section data-k="hora" id="p-hora"><h3>${ent ? 'Em que período?' : 'Que horário?'}</h3><div class="op">${fx.map(f => op('faixa', esc(f), ck.faixa === f, esc(f))).join('')}</div></section>` : ''}
  <section data-k="pag"><h3>Como quer pagar?</h3><div class="op meio">${op('pag', 'pix', ck.pagamento === 'pix', 'Pix', 'depois que a loja confirmar')}${op('pag', 'dinheiro', ck.pagamento === 'dinheiro', 'Dinheiro', `na ${ent ? 'entrega' : 'retirada'}`)}</div>
    <label class="fld" data-k="l-obs"><span>Observações (opcional)</span><textarea id="d-obs" rows="2" maxlength="300" placeholder="Ex.: é para presente">${esc(ck.obs)}</textarea></label></section>
  <section data-k="tot" class="conta"><p><span>Produtos</span><b>${fmt(t.sub)}</b></p>${t.desconto ? `<p><span>Desconto de 5% de hoje</span><b>− ${fmt(t.desconto)}</b></p>` : ''}${t.cupDesc ? `<p><span>Cupom ${esc(t.cup.cp.codigo)}</span><b>− ${fmt(t.cupDesc)}</b></p>` : ''}${ent ? `<p><span>Taxa de entrega</span><b>${t.taxaPendente ? 'a confirmar' : t.taxa ? fmt(t.taxa) : 'escolha o bairro'}</b></p>` : ''}<p class="tt"><span>Total</span><b>${fmt(t.total)}${t.taxaPendente ? ' + taxa' : ''}</b></p></section>
  <button id="fechar" class="bt cheio largo enviar" data-act="enviar"${C.enviando || !podePedir() ? ' disabled' : ''}>${C.enviando ? 'Enviando…' : podePedir() ? `Enviar pedido · ${fmt(t.total)}` : 'Pedidos pausados'}</button>
  <p class="nota" data-k="fim">Para mudar algo depois de enviar, é só chamar no WhatsApp. Usamos seus dados só para preparar e entregar o pedido. <a href="#privacidade" data-act="privacidade">Como cuidamos deles</a></p>`;
}
/* o que ainda falta preencher, na ordem da tela */
function faltando() { if (dados.nome.trim().length < 2) return 'd-nome'; if (digits(dados.telefone).length < 10) return 'd-telefone'; if (ck.tipo === 'entrega') { if (!dados.bairro) return ck.bairroOutro ? 'd-bairro-outro' : 'd-bairro'; if (dados.endereco.trim().length < 5) return 'd-endereco'; } if (!ck.data) return 'p-dia'; if (faixasDe(ck.data).length && !ck.faixa) return 'p-hora'; return ''; }
function vaiCampo(id, foca) { const e = document.getElementById(id); if (!e) return; const r = e.getBoundingClientRect(); irY(scrollY + r.top - innerHeight * .3, !CALMO); if (foca && /INPUT|SELECT|TEXTAREA/.test(e.nodeName)) e.focus({ preventScroll: true }); return e; }
function mostraErro(id) { const e = vaiCampo(id, true); if (!e) return; e.classList.add('erro'); const sai = () => { e.classList.remove('erro'); ['input', 'click', 'change'].forEach(v => e.removeEventListener(v, sai)); }; ['input', 'click', 'change'].forEach(v => e.addEventListener(v, sai)); }

/* ---------- depois de enviar ---------- */
function enviadoHtml() {
  const p = pedidoAtual(); if (!p) return caixaHtml(); const L = C.loja, novo = p.status === 'novo', canc = p.status === 'cancelado';
  return `<h2 id="cxTit" tabindex="-1">${novo ? 'Pedido enviado!' : canc ? 'Pedido cancelado' : p.status === 'entregue' ? 'Bom apetite!' : 'Pedido confirmado!'}</h2><p class="vaz">${novo ? 'A Dona Liz já recebeu e vai confirmar em instantes.' : canc ? 'Se precisar, fale com a gente no WhatsApp.' : p.status === 'entregue' ? 'Obrigado por pedir na Dona Liz.' : 'Seus cookies estão reservados.'}</p>
  <div data-k="doc">${pedidoBrinde(p) && novo ? avisoDoc() : ''}</div><div data-k="ped">${pedidoCard(p, true)}</div><div data-k="pix">${blocoPix(p)}</div>
  <div class="dois" data-k="bts"><button class="bt cheio" data-act="ir" data-t="pedidos">Ver meus pedidos</button>${L.whatsapp ? `<a class="bt texto" href="${waLink(p)}" target="_blank" rel="noopener">Falar no WhatsApp</a>` : ''}<button class="bt texto" data-tela="outra">Montar outra caixa</button></div>`;
}
function pedidosHtml() { const n = Object.keys(C.pedidos).length; return n ? `${tPedidos()}` : '<div class="nada"><h3>Nenhum pedido ainda</h3><p>Os pedidos feitos neste aparelho aparecem aqui, com a situação e o Pix.</p><button class="btn primary" data-tela="lista">Ver o cardápio</button></div>'; }

/* ---------- janelas ---------- */
function abrirSheet(html, manter, trava) {
  const antes = sheetEl ? sheetEl._volta : document.activeElement, troca = !!sheetEl; if (sheetEl) sheetEl.remove(); const o = sheetEl = document.createElement('div'); o.className = 'overlay' + (trava ? ' trava' : '') + (troca ? ' troca' : ''); if (trava) o.dataset.trava = '1'; o._volta = antes;
  o.innerHTML = `<div class="sheet" role="${trava ? 'alertdialog' : 'dialog'}" aria-modal="true" tabindex="-1">${html}</div>`; const h = o.querySelector('h2'); if (h) { h.id = 'shTit'; o.firstChild.setAttribute('aria-labelledby', 'shTit'); }
  o.addEventListener('click', e => { if (e.target === o && !o.dataset.trava) fecharSheet(); }); segura(o); document.body.append(o); camadas(); o.firstChild.focus({ preventScroll: true });
}
function fecharSheet() { if (!sheetEl) return; const el = sheetEl; sheetEl = null; PK = null; el.classList.add('saindo'); camadas(); setTimeout(() => el.remove(), CALMO ? 0 : 260); if (el._volta && el._volta.isConnected) el._volta.focus({ preventScroll: true }); }
function ask(title, text, ok, danger) {
  return new Promise(res => { const antes = document.activeElement, o = document.createElement('div'); o.className = 'overlay centro'; o.innerHTML = `<div class="sheet perg" role="alertdialog" aria-modal="true" aria-labelledby="pgT" tabindex="-1"><h3 id="pgT">${esc(title)}</h3><p>${esc(text)}</p><div class="dois"><button class="btn" data-r="0">Voltar</button><button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button></div></div>`;
    const fim = v => { res(v); o.classList.add('saindo'); if (sheetEl) sheetEl.inert = false; camadas(); setTimeout(() => o.remove(), CALMO ? 0 : 200); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); };
    o.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b || e.target === o) fim(!!b && b.dataset.r === '1'); }); o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fim(false); } });
    segura(o); document.body.append(o); if (sheetEl) sheetEl.inert = true; camadas(); o.firstChild.focus({ preventScroll: true }); });
}
/* arrastar dentro da janela não mexe na página de trás */
function segura(o) { const f = e => { for (let n = e.target; n && n !== o; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return; if (e.cancelable) e.preventDefault(); }; o.addEventListener('wheel', f, { passive: false }); o.addEventListener('touchmove', f, { passive: false }); }

/* ---------- toques ---------- */
let antesDe = null;
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; ultAto = b.dataset.act; antesDe = ultAto === 'sq' && b.dataset.d === '1' ? { id: b.dataset.id, q: cart.s[b.dataset.id] || 0, r: b.getBoundingClientRect(), b, foco: document.activeElement === b } : ultAto === 'sq' ? { id: b.dataset.id, b, menos: true, foco: document.activeElement === b } : null; }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'), t = e.target.closest('[data-tela]');
  if (b && b.dataset.act === 'sq' && antesDe) { const { id, q, r, foco, menos } = antesDe, dentro = b.closest('#pedido,.overlay'); if (!menos && !dentro && (cart.s[id] || 0) > q) voarCookie(srcSab(sabPub(id).nome), r); const ac = b.closest('.acao'); if (ac && foco) { if (!menos && b.classList.contains('bt')) ac.querySelector('.mais').focus({ preventScroll: true }); else if (menos && !cart.s[id]) ac.querySelector('.bt').focus({ preventScroll: true }); } if (menos && !cart.s[id] && b.closest('.tl')) b.closest('.pm').querySelector('.mais').focus({ preventScroll: true }); }
  if (b && b.dataset.act === 'ir' && C.tela === b.dataset.t && !naFolha()) navega(C.tela, C.tela);
  if (!t) return; const v = t.dataset.tela;
  if (v === 'caixa') verCaixa(); else if (v === 'mov') { try { localStorage.setItem('dl_mov', CALMO ? '1' : '0'); sessionStorage.removeItem('dl_abre_padrao'); } catch (_) { } irY(0); location.reload(); } else if (v === 'fechar-folha') { soFecha = true; C.tela = base === 'enviado' ? 'enviado' : 'cardapio'; render(); }
  else if (v === 'lista') { ultAto = 'ir'; C.tela = 'cardapio'; render(); }
  else if (v === 'outra') { ultAto = 'ir'; C.tela = 'cardapio'; telaAnt = 'cardapio'; tampa(false); render(); CALMO ? irY(yDe($('#lista'))) : irSecao('lista'); }
  else if (v === 'recarregar') location.reload(); else if (v === 'soprar') { if (window.estudio) estudio.soprar(); } else if (v === 'chacoalhar') { if (window.estudio) estudio.chacoalha(); }
});
if (window.APARELHO_PARADO && !CALMO) $('#movPe').hidden = false;
$('#barra').addEventListener('click', () => { if (modoBarra === 'ver') return verCaixa(); const f = faltando(); if (f) vaiCampo(f, true); else { const b = $('#fechar'), r = b.getBoundingClientRect(); irY(scrollY + r.bottom - innerHeight + 40, !CALMO); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheetEl && naFolha() && !document.querySelector('.overlay')) $('#folha [data-tela]').click(); });
$('#folha').addEventListener('click', e => { if (e.target === e.currentTarget) $('#folha [data-tela]').click(); }); segura($('#folha'));
/* o que a pessoa digita fica guardado na hora */
document.addEventListener('input', e => { const i = e.target.id || ''; if (i === 'd-nome') dados.nome = e.target.value; else if (i === 'd-telefone') dados.telefone = e.target.value; else if (i === 'd-endereco') dados.endereco = e.target.value; else if (i === 'd-bairro-outro') dados.bairro = e.target.value; else if (i === 'd-obs') { ck.obs = e.target.value; return; } else return; salvar(); });

/* ---------- Natal: neve leve, desenhada com carimbos prontos ---------- */
function neveNatal(ligar) {
  let cv = $('#natal-fx'); if (!ligar) { cancelAnimationFrame(NT.raf); if (cv) cv.remove(); NT.parts = []; return; } if (cv || REDUZ) return;
  cv = document.createElement('canvas'); cv.id = 'natal-fx'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); const g = cv.getContext('2d'); let W = 0, H = 0, D = 1;
  const carimbo = f => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.translate(24, 24); x.shadowColor = 'rgba(70,45,30,.35)'; x.shadowBlur = 5; x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; f(x); return c; };
  const bola = carimbo(x => { x.beginPath(); x.arc(0, 0, 15, 0, 6.3); x.fill(); }), floco = carimbo(x => { x.lineWidth = 3; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); x.moveTo(0, 0); x.lineTo(c * 17, s * 17); [.9, -.9].forEach(d => { x.moveTo(c * 10, s * 10); x.lineTo(c * 10 + Math.cos(a + d) * 6, s * 10 + Math.sin(a + d) * 6); }); } x.stroke(); });
  const medirN = () => { D = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; luzesNatal(); }; medirN(); addEventListener('resize', medirN);
  const novo = topo => ({ x: Math.random() * W, y: topo ? -12 : Math.random() * H, r: Math.random() < .2 ? 6 + Math.random() * 4 : 1.6 + Math.random() * 2.4, v: .3 + Math.random() * .6, f: Math.random() * 6.3, a: Math.random() * 6.3, o: .6 + Math.random() * .4 });
  NT.flocos = Array.from({ length: 34 }, () => novo(false)); let ant = performance.now();
  (function quadroN(h) { NT.raf = requestAnimationFrame(quadroN); if (document.hidden) { ant = h; return; } const dt = Math.min(40, h - ant) / 16.7; ant = h; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    for (const f of NT.flocos) { f.f += .012 * dt; f.y += f.v * (f.r > 5 ? 1.4 : 1) * dt; f.x += Math.sin(f.f) * .35 * dt; f.a += .006 * dt; if (f.y > H + 12) Object.assign(f, novo(true)); g.globalAlpha = f.o; const k = f.r * 1.5; if (f.r > 5) { g.setTransform(D * Math.cos(f.a), D * Math.sin(f.a), -D * Math.sin(f.a), D * Math.cos(f.a), f.x * D, f.y * D); g.drawImage(floco, -k, -k, 2 * k, 2 * k); g.setTransform(D, 0, 0, D, 0, 0); } else g.drawImage(bola, f.x - k, f.y - k, 2 * k, 2 * k); }
    for (let i = NT.parts.length - 1; i >= 0; i--) { const q = NT.parts[i]; q.t += dt; if (q.t > q.vida) { NT.parts.splice(i, 1); continue; } q.vy += .14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.g += q.vg * dt; const k = 1 - q.t / q.vida, r = q.r * (.5 + k * .5); g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = q.cor; g.beginPath(); for (let j = 0; j < 8; j++) { const a = q.g + j * Math.PI / 4, rr = j % 2 ? r * .38 : r; g.lineTo(q.x + Math.cos(a) * rr, q.y + Math.sin(a) * rr); } g.fill(); }
    g.globalAlpha = 1; })(ant);
}

render(); iniciar();
/* link direto para a política: donalizcookies.github.io/#privacidade */
const abrePriv = () => { if (location.hash === '#privacidade') ABRE.depois(() => setTimeout(() => { if (!sheetEl) sheetPrivacidade(); }, 300)); };
addEventListener('hashchange', abrePriv); abrePriv();
