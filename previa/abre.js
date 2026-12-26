/* Telas de carregamento. Cada época conta uma cena enquanto o site se prepara por trás:
   padrão: o cookie recebe as gotas e voa para o lugar dele no logo
   natal: as luzes da guirlanda acendem na porta de chocolate, que abre com o sino
   férias: o cookie ganha óculos escuros e vai para a praia
   aniversário: o bolo é montado camada por camada, no lugar exato do bolo em 3D da festa
   Tudo se move por animações do navegador, que seguem lisas mesmo com o 3D sendo preparado. */
/* aparelho com as animações desligadas (Windows, iPhone, Android): o site fica parado, a não ser que a pessoa peça para ver com animações */
window.APARELHO_PARADO = matchMedia('(prefers-reduced-motion:reduce)').matches;
window.SEM_MOV = APARELHO_PARADO && (() => { try { return localStorage.getItem('dl_mov') !== '1'; } catch (e) { return true; } })();
(() => {
  const EL = document.getElementById('abre'), PARADO = window.SEM_MOV;
  const le = (g, k) => { try { return g().getItem(k); } catch (e) { return null; } }, poe = (g, k, v) => { try { g().setItem(k, v); } catch (e) { } }, L = () => localStorage, S = () => sessionStorage;
  const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const rel = () => document.timeline && document.timeline.currentTime || 0, espera = ms => new Promise(r => setTimeout(r, ms)), lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mexe = (el, q, o) => el.animate(q, { fill: 'both', ...o });

  /* onde ficam as gotas (px de 446) e as camadas do bolo (% do quadro) */
  const GOTAS = [[242, 37, 310, 91], [81, 62, 145, 125], [334, 115, 405, 192], [227, 136, 281, 191], [126, 163, 197, 230], [34, 174, 84, 229], [379, 246, 413, 289], [60, 264, 124, 331], [318, 266, 379, 330], [191, 268, 255, 334], [167, 357, 199, 385], [103, 360, 151, 403], [217, 364, 277, 414]], ORDEM = [4, 2, 9, 1, 12, 5, 8, 0, 7, 3, 11, 6, 10];
  const BOLO = { prato: [7.79, 68.95, 84.42, 22.44], c1: [15.35, 56.16, 69.65, 21.05], r1: [18.26, 53.6, 63.26, 12.44], c2: [20.47, 43.14, 59.65, 16.16], r2: [22.09, 40.35, 55.58, 11.28], c3: [24.3, 31.16, 51.28, 13.14], calda: [31.28, 30.23, 37.67, 5.7], vela: [47.44, 12.67, 5.12, 18.6] };

  let modo = '', on = false, saindo = false, venceu = false, forcou = false, tempos = [], vez = 0, t0 = 0, falta = [], aoAbrir = null, ensaio = false, depois = []; const prontos = new Set();

  const largo = () => innerWidth >= 900 && innerHeight > 520;
  /* bandeirinhas de ponta a ponta, só no computador: iguais no carregamento e na festa */
  const bandeiras = () => { if (!largo()) return ''; const Lg = innerWidth, Al = Math.min(innerHeight * .22, 220), A = [-1, 32.6, 67.4, 101], cor = ['#f2a134', '#ffe9c2', '#e2572a', '#9a5a34', '#f6b75c'], fios = [], bs = []; for (let s = 0; s < 3; s++) { const a = A[s], b = A[s + 1], c = s === 1 ? 88 : 148; fios.push(`M${a} 3Q${(a + b) / 2} ${c} ${b} 3`); for (let i = 1; i < 11; i++) { const u = i / 11, x = a + (b - a) * u, y = 3 + 2 * u * (1 - u) * (c - 3), r = Math.atan2((2 * (1 - 2 * u) * (c - 3)) / 100 * Al, (b - a) / 100 * Lg) * 57.3; bs.push(`<i style="left:${x.toFixed(2)}%;top:${y.toFixed(1)}%;--r:${r.toFixed(1)}deg;--c:${cor[(i + s * 2) % 5]};--a:-${(i * .37 + s) % 2.6}s"></i>`); } } return `<div class="bandei" data-k="bandei" data-fixo aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${fios.join('')}"/></svg>${bs.join('')}</div>`; };
  /* fio de luzes de Natal em cima da porta, uma volta de cada lado */
  const fioLuzes = () => { if (!largo()) return ''; let d = '', bs = ''; [[-2, 37], [63, 102]].forEach(([a, b], s) => { d += `M${a} 2Q${(a + b) / 2} 150 ${b} 2`; for (let i = 0; i < 11; i++) { const u = (i + .5) / 11, x = a + (b - a) * u, y = 2 + 2 * u * (1 - u) * 148, o = s ? 21 - i : i; bs += `<i class="c${o % 4}" data-o="${o}" style="left:${x.toFixed(2)}%;top:${y.toFixed(1)}%;--r:${(o * 5 % 3 - 1) * 9}deg"><b></b></i>`; } }); return `<div class="ab-fio" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}"/></svg>${bs}</div>`; };

  /* ---------- as três cenas: cada uma devolve quanto tempo precisa ---------- */
  const CENAS = {
    padrao(rapido) {
      EL.innerHTML = `<div class="ab-fundo"></div><div class="ab-ck"><div class="ab-gira"><img src="img/l-massa.webp" alt="">${GOTAS.map(([a, b, c, d]) => { const w = c - a, h = d - b; return `<i style="left:${a / 4.46}%;top:${b / 4.46}%;width:${w / 4.46}%;height:${h / 4.46}%;background-size:${44600 / w}% ${44600 / h}%;background-position:${a / (446 - w) * 100}% ${b / (446 - h) * 100}%"></i>`; }).join('')}</div></div><p class="ab-tx">Irresistível em cada mordida</p>`;
      const ck = EL.querySelector('.ab-ck'), gira = EL.querySelector('.ab-gira'), gs = [...EL.querySelectorAll('.ab-ck i')], tx = EL.querySelector('.ab-tx'); if (PARADO) return 500;
      const ant = +le(L, 'dl_abre_ms') || 2000, vao = rapido ? 620 : lim(ant * .62, 1050, 2100), alto = innerHeight * .62, lg = largo();
      mexe(ck, [{ transform: 'scale(.72)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)' });
      gs.forEach((g, i) => { const k = ORDEM.indexOf(i), at = 260 + vao * k / 12, lado = (k % 2 ? 1 : -1) * (20 + k * 9 % 60); const an = -Math.PI * (1.1 - 1.2 * ((k * 5) % 13) / 12), de = lg ? `translate(${Math.cos(an) * innerWidth * .56}px,${Math.sin(an) * innerHeight * .66}px)` : `translate(${lado}px,${-alto}px)`;   // no computador vêm de todos os lados da tela
        mexe(g, [{ transform: `${de} rotate(${lado * 7}deg) scale(${lg ? 2.3 : 1.7})`, opacity: 1, easing: 'cubic-bezier(.5,.05,.9,.7)' }, { transform: 'translate(0,0) rotate(0) scale(1.16)', offset: .76, easing: 'ease-out' }, { transform: 'scale(.92)', offset: .88 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: at });
        gira.animate([{ transform: 'scale(1)' }, { transform: `scale(1.018,.972) translateY(3px) rotate(${lado / 40}deg)`, offset: .35 }, { transform: 'scale(1)' }], { duration: 190, delay: at + 392, easing: 'ease-out', composite: 'add' }); });
      mexe(tx, [{ opacity: 0, clipPath: 'inset(-20% 100% -20% 0)' }, { opacity: 1, offset: .1 }, { opacity: 1, clipPath: 'inset(-20% -4% -20% 0)' }], { duration: vao + 300, delay: 300, easing: 'cubic-bezier(.4,.1,.5,1)' });
      /* se demorar mais, o cookie fica balançando */
      gira.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], { duration: 2600, delay: 900 + vao, iterations: Infinity, easing: 'ease-in-out', composite: 'add' });
      return 260 + vao + 640;
    },
    natal(rapido) {
      const N = 24, luz = Array.from({ length: N }, (_, i) => { const a = Math.PI / 2 + (i + .5) / N * Math.PI * 2, r = 36.5 + (i % 2 ? 5.2 : -4.4) + (i * 7 % 5) * .5; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r, i]; }), lado = e => luz.filter(([x]) => e ? x < 50 : x >= 50).map(([x, y, i]) => `<i style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" class="c${i % 4}" data-i="${i}"><b></b></i>`).join('');
      const folha = e => `<div class="ab-pt ${e}"><div class="ab-gl"><img src="img/l-guirlanda.webp" alt="">${lado(e === 'e')}</div><img class="ab-mao" src="img/l-bengala.webp" alt=""></div>`;
      EL.innerHTML = `<div class="ab-porta">${folha('e')}${folha('d')}</div><div class="ab-bri"></div><div class="ab-ck g"><div class="ab-gira"><img src="img/l-gorrudo.webp" alt=""></div></div><img class="ab-lc" src="img/l-laco.webp" alt=""><p class="ab-tx">Feliz Natal</p>${fioLuzes()}<div class="ab-gc"></div><div class="ab-nv">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;--s:${2.5 + i * 7 % 5}px;--d:${5 + i * 3 % 6}s;--a:-${(i * 1.7) % 9}s;--x:${(i % 2 ? 1 : -1) * (12 + i * 5 % 30)}px"></i>`).join('')}</div><svg class="ab-chao" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 62C140 22 280 40 430 58S720 84 880 50 1100 30 1200 60V120H0Z" fill="#d9cdb9"/><path d="M0 84C170 44 330 66 520 82S860 100 1010 70 1140 62 1200 78V120H0Z" fill="#fffaf0"/></svg>`;
      const $ = s => EL.querySelector(s); if (PARADO) { EL.querySelectorAll('.ab-gl b,.ab-fio b').forEach(b => { b.style.opacity = 1; }); return 900; }
      const vao = rapido ? 700 : 1650;
      EL.querySelectorAll('.ab-gl i').forEach(l => { const i = +l.dataset.i, at = 380 + vao * i / N, b = l.firstChild; mexe(b, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.5)', offset: .4 }, { opacity: .85, transform: 'scale(1)' }], { duration: 380, delay: at, easing: 'ease-out' }); b.animate([{ opacity: .85 }, { opacity: .35 }, { opacity: .85 }], { duration: 1500, delay: 500 + vao + (i % 4) * 260, iterations: Infinity, easing: 'ease-in-out' }); });
      EL.querySelectorAll('.ab-fio b').forEach(b => { const o = +b.parentNode.dataset.o, d = Math.min(o, 21 - o), at = 300 + vao * d / 10; mexe(b, [{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: .92 }], { duration: 300, delay: at }); b.animate([{ opacity: .92 }, { opacity: .45 }, { opacity: .92 }], { duration: 1700, delay: 450 + vao + (o % 4) * 300, iterations: Infinity, easing: 'ease-in-out' }); });
      mexe($('.ab-bri'), [{ opacity: 0 }, { opacity: 1 }], { duration: vao, delay: 380 });
      mexe($('.ab-tx'), [{ opacity: 0, clipPath: 'inset(-30% 100% -30% -5%)' }, { opacity: 1, offset: .12 }, { opacity: 1, clipPath: 'inset(-30% -6% -30% -5%)' }], { duration: vao * .8, delay: 420, easing: 'cubic-bezier(.4,.1,.5,1)' });
      $('.ab-ck .ab-gira').animate([{ transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }], { duration: 1500, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
      return rapido ? 1500 : 2600;   // no Natal a abertura é sempre vista
    },
    aniv(rapido, o) {
      EL.innerHTML = `<div class="festa-abre ab-fe">${bandeiras()}<div class="palcoF"></div><div class="fa-cx"><p style="visibility:hidden">A Dona Liz preparou esta semana para você.</p><p class="ab-mt">${o.nome ? `Montando o bolo de ${html(o.nome)}` : 'Montando o seu bolo'}</p></div></div><div class="ab-bolo"><div class="ab-halo"></div>${Object.entries(BOLO).map(([k, [x, y, w]]) => `<img src="img/l-b-${k}.webp" alt="" data-p="${k}" style="left:${x}%;top:${y}%;width:${w}%">`).join('')}<span class="ab-ch"></span></div>`;
      lugarBolo(); if (PARADO) return 700; const ps = [...EL.querySelectorAll('.ab-bolo img')], passo = rapido ? 90 : 215, b = EL.querySelector('.ab-bolo');
      ps.forEach((p, i) => { const at = 160 + passo * i, vela = i === 7, h = innerHeight * .7; mexe(p, i ? [{ transform: `translateY(${-h}px) rotate(${(i % 2 ? 1 : -1) * 7}deg)`, easing: 'cubic-bezier(.5,.05,.85,.6)' }, { transform: 'translateY(0)', offset: .68, easing: 'ease-out' }, { transform: vela ? 'translateY(3px)' : 'translateY(5px) scale(1.035,.93)', offset: .8 }, { transform: 'translateY(-2px) scale(.99,1.02)', offset: .9 }, { transform: 'none' }] : [{ transform: 'translateY(60%) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: i ? 520 : 380, delay: at, easing: 'ease-out' }); });
      const at = 160 + passo * 8 + 430, ch = EL.querySelector('.ab-ch'), ha = EL.querySelector('.ab-halo'); mexe(ch, [{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: .5 }, { transform: 'scale(1)' }], { duration: 420, delay: at, easing: 'ease-out' }); mexe(ha, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: at });
      ch.animate([{ transform: 'scale(1,1) rotate(0)' }, { transform: 'scale(.95,1.08) rotate(2deg)' }, { transform: 'scale(1.04,.94) rotate(-2deg)' }, { transform: 'scale(1,1) rotate(0)' }], { duration: 560, delay: at + 420, iterations: Infinity }); b.dataset.ok = 1;
      return at + 620;
    }
  };
  /* férias: o cookie ganha os óculos escuros antes de ir para a praia */
  CENAS.ferias = rapido => {
    EL.innerHTML = `<div class="ab-ceu"><i></i></div><div class="ab-ck"><div class="ab-gira"><img src="img/l-massa.webp" alt=""><img class="gt" src="img/l-gotas.webp" alt=""><img class="oc" src="img/l-oculos.webp" alt=""></div></div><p class="ab-tx">Passando o protetor</p><div class="ab-mar"><svg viewBox="0 0 2400 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C200 0 400 0 600 40S1000 80 1200 40 1600 0 1800 40 2200 80 2400 40V120H0Z" fill="#fff8ea"/><path d="M0 58C200 18 400 18 600 58S1000 98 1200 58 1600 18 1800 58 2200 98 2400 58V120H0Z" fill="#1f9aa3"/></svg></div>`;
    if (PARADO) return 600; const $ = s => EL.querySelector(s), k = rapido ? .62 : 1, g = $('.ab-gira');
    mexe($('.ab-ck'), [{ transform: 'translateY(40vh) scale(.6) rotate(-40deg)', opacity: 0 }, { transform: 'translateY(-3vh) scale(1.04) rotate(6deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 620 * k, easing: 'ease-out' });
    mexe($('.oc'), [{ transform: 'translateY(-62vh) rotate(-24deg)', easing: 'cubic-bezier(.5,.05,.85,.6)' }, { transform: 'none', offset: .56, easing: 'ease-out' }, { transform: 'translateY(-9%) rotate(3deg)', offset: .74, easing: 'ease-in' }, { transform: 'none', offset: .88 }, { transform: 'none' }], { duration: 900 * k, delay: 620 * k });
    g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05,.94) translateY(5px)', offset: .3 }, { transform: 'scale(.99,1.015)', offset: .65 }, { transform: 'scale(1)' }], { duration: 380 * k, delay: 1120 * k, composite: 'add', easing: 'ease-out' });
    g.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 2200, delay: 1500 * k, iterations: Infinity, easing: 'ease-in-out', composite: 'add' });
    mexe($('.ab-tx'), [{ opacity: 0, clipPath: 'inset(-20% 100% -20% 0)' }, { opacity: 1, offset: .1 }, { opacity: 1, clipPath: 'inset(-20% -4% -20% 0)' }], { duration: 900 * k, delay: 700 * k, easing: 'cubic-bezier(.4,.1,.5,1)' });
    return 1750 * k;
  };
  /* mesma conta da câmera da festa em 3D (caixa.js): o bolo daqui fica por cima do bolo de lá */
  function lugarBolo() {
    const b = EL.querySelector('.ab-bolo'), P = EL.querySelector('.palcoF'); if (!b || !P) return; const r = P.getBoundingClientRect(), tg = Math.tan(11 * Math.PI / 180), z = Math.max(4.35 / (2 * tg * r.width / r.height), 5.15 / (2 * tg)), pas = lim((innerHeight / 2 - r.top - r.height / 2) / innerHeight, -.6, .6);
    const cy = .75 + pas * .5, n = Math.hypot(cy + .06, z), s = (cy + .06) / n, c = z / n, dy = -1.12 - cy, dz = .35 - z, fundo = -dy * s - dz * c, sobe = dy * c - dz * s, ppu = r.height / (2 * fundo * tg), T = 3.0747 * ppu; Object.assign(b.style, { width: T + 'px', height: T + 'px', left: r.left + r.width / 2 - T / 2 + 'px', top: r.top + r.height / 2 - sobe * ppu - T / 2 + 'px' });
  }
  addEventListener('resize', () => { if (on && modo === 'aniv') lugarBolo(); });

  /* ---------- entra ---------- */
  function mostra(m, o = {}) {
    const troca = on && modo !== m; tempos.forEach(clearTimeout); tempos = []; const eu = ++vez; modo = m; on = true; saindo = venceu = forcou = false; aoAbrir = o.porta || aoAbrir; ensaio = !!o.ensaio; falta = ensaio ? [] : o.falta || ['loja', 'cena']; api.pousou = false; t0 = rel();
    EL.className = 'on'; EL.dataset.m = m; EL.setAttribute('aria-label', m === 'natal' ? 'Feliz Natal. Abrindo a loja' : m === 'ferias' ? 'A Dona Liz está de férias' : 'Abrindo a Dona Liz'); document.documentElement.classList.add('abrindo');
    const chave = 'dl_abre_' + m, rapido = !o.inteiro && le(S, chave) === '1'; poe(S, chave, '1'); const dur = CENAS[m](rapido, o), ims = [...EL.querySelectorAll('img')];
    /* a cena só anda quando as imagens dela chegaram */
    const an = EL.getAnimations ? EL.getAnimations({ subtree: true }) : []; an.forEach(a => a.pause()); EL.classList.add('vazio');
    Promise.race([Promise.all(ims.map(i => i.decode ? i.decode().catch(() => { }) : 0)), espera(1600)]).then(() => { if (eu !== vez) return; EL.classList.remove('vazio'); an.forEach(a => a.play()); if (troca && m === 'natal' && !PARADO) EL.querySelectorAll('.ab-pt').forEach((p, i) => p.animate([{ transform: `translateX(${i ? 102 : -102}%)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.9,.3,1)' }));
      tempos.push(setTimeout(() => { venceu = true; confere(); }, dur)); });
    tempos.push(setTimeout(() => { forcou = venceu = true; confere(); }, m === 'aniv' ? 9500 : 8000));
  }
  const confere = () => { if (on && !saindo && venceu && (forcou || falta.every(k => prontos.has(k)))) sai(); };

  /* ---------- sai ---------- */
  /* o cookie da tela pousa em cima do cookie do logo (medidas do arquivo do logo) */
  function voo(ck, giro, alvo) {
    if (alvo) { const r = ck.getBoundingClientRect(), k = alvo.r * 2 / r.width, x = alvo.x - r.left - r.width / 2, y = alvo.y - r.top - r.height / 2; return mexe(ck, [{ transform: 'none', easing: 'cubic-bezier(.4,0,.7,.7)' }, { transform: `translate(${x * .45}px,${Math.min(y, 0) * .5 - 110}px) scale(${1 + (k - 1) * .4 + .12}) rotate(${giro * .5}deg)`, offset: .5, easing: 'cubic-bezier(.3,.3,.6,1)' }, { transform: `translate(${x}px,${y}px) scale(${k}) rotate(${giro}deg)` }], { duration: 760 }).finished.catch(() => { }); }
    const naFrente = document.documentElement.hasAttribute('data-natal') ? 'natal' : document.documentElement.hasAttribute('data-aniv') ? 'aniv' : 'padrao', topoP = typeof M === 'object' && M.logo && scrollY < 4 && !document.querySelector('.festa-abre:not(.ab-fe)') && naFrente === modo; if (!topoP) return null;
    const r = ck.getBoundingClientRect(), s = M.logo.w / 717, d = modo === 'natal' ? r.width * .8097 : r.width, cx = r.left + r.width * (modo === 'natal' ? .5419 : .5), cy = r.top + r.height * (modo === 'natal' ? .6161 : .5), k = 398 * s / d, x = M.logo.x + 154 * s - cx, y = M.logo.y - 149 * s - cy;
    ck.style.transformOrigin = modo === 'natal' ? '54.19% 61.61%' : '50% 50%'; return mexe(ck, [{ transform: 'none', easing: 'cubic-bezier(.45,0,.75,.6)' }, { transform: `translate(${x * .4}px,${y * .4 - 60}px) scale(${1 + (k - 1) * .4 + .16}) rotate(${giro * .45}deg)`, offset: .46, easing: 'cubic-bezier(.25,.4,.5,1)' }, { transform: `translate(${x}px,${y}px) scale(${k}) rotate(${giro}deg)` }], { duration: 640 }).finished.catch(() => { });
  }
  const anda = () => { if (typeof acorda === 'function') acorda(); };
  async function sai() {
    saindo = true; const eu = vez, $ = s => EL.querySelector(s), some = (s, o) => { const e = $(s); if (e) mexe(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: 260, easing: 'ease-out', ...o }); }; if (!ensaio) poe(L, 'dl_abre_ms', Math.round(rel() - t0));
    const pousa = () => { api.pousou = true; anda(); }; EL.classList.add('sai'); anda();
    if (PARADO) { pousa(); if (modo === 'ferias') { FERIAS.comeca(); FERIAS.pousa(); } some('.ab-fundo'); mexe(EL, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); if (aoAbrir) aoAbrir(); await espera(300); }
    else if (modo === 'padrao') { some('.ab-tx'); some('.ab-fundo', { duration: 480 }); const v = voo($('.ab-ck'), 360); if (!v) some('.ab-ck', { duration: 380 }); await (v || espera(480)); pousa(); await espera(70); }
    else if (modo === 'natal') {
      some('.ab-tx', { duration: 200 }); some('.ab-nv', { duration: 600 }); mexe($('.ab-lc'), [{ transform: 'none', easing: 'cubic-bezier(.3,0,.6,0)' }, { transform: 'translateY(-26px) rotate(-6deg)', offset: .28, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(90vh) rotate(38deg)' }], { duration: 760 }); await espera(230); if (eu !== vez) return;
      if (aoAbrir) { aoAbrir(); aoAbrir = null; } const lz = $('.ab-bri'); mexe(lz, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.7)', offset: .35 }, { opacity: 0, transform: 'scale(2.6)' }], { duration: 1000, easing: 'ease-out' });
      EL.querySelectorAll('.ab-pt').forEach((p, i) => mexe(p, [{ transform: 'rotateY(0)' }, { transform: `rotateY(${i ? -104 : 104}deg)` }], { duration: 1150, easing: 'cubic-bezier(.55,.02,.25,1)' })); mexe($('.ab-chao'), [{ transform: 'none' }, { transform: 'translateY(110%)' }], { duration: 700, delay: 260, easing: 'ease-in' }); mexe($('.ab-gc'), [{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 520, delay: 120, easing: 'ease-in' }); if ($('.ab-fio')) mexe($('.ab-fio'), [{ transform: 'none' }, { transform: 'translateY(-190%)' }], { duration: 560, delay: 60, easing: 'ease-in' });
      await espera(330); if (eu !== vez) return; const v = voo($('.ab-ck'), 0); if (!v) some('.ab-ck', { duration: 420 }); await (v || espera(500)); pousa(); await espera(60); const c = $('.ab-ck'); if (c && eu === vez) c.style.visibility = 'hidden'; await espera(280);
    }
    else if (modo === 'ferias') { api.pousou = true; FERIAS.comeca(); some('.ab-tx', { duration: 180 }); some('.ab-ceu', { duration: 460 }); mexe($('.ab-mar'), [{ transform: 'none' }, { transform: 'translateY(110%)' }], { duration: 420, easing: 'ease-in' }); const a = FERIAS.alvo && FERIAS.on ? FERIAS.alvo() : null, v = a && voo($('.ab-ck'), 360, a); if (!v) some('.ab-ck', { duration: 380 }); await (v || espera(460)); FERIAS.pousa(); await espera(50); }
    else { api.pousou = true; some('.fa-cx', { duration: 160 }); await espera(120); if (eu !== vez) return; mexe(EL, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in-out' }); await espera(420); }
    if (eu !== vez) return; on = saindo = false; EL.className = ''; EL.innerHTML = ''; EL.getAnimations && EL.getAnimations().forEach(a => a.cancel()); document.documentElement.classList.remove('abrindo'); anda(); const f = depois; depois = []; f.forEach(c => c());
  }

  EL.addEventListener('wheel', e => e.preventDefault(), { passive: false }); EL.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  const api = window.ABRE = {
    pousou: false, mostra, bandeiras, get on() { return on; }, get modo() { return modo; },
    /* o 3D da abertura só começa a contar quando a pessoa vai ver */
    festa: false, get segura() { return (on && !saindo) || api.festa || !!(window.FERIAS && FERIAS.on); }, get cobre() { return on; },
    pronto(k) { prontos.add(k); confere(); }, esquece(k) { prontos.delete(k); }, precisa(k) { if (on && !falta.includes(k)) falta.push(k); }, depois(f) { on ? depois.push(f) : f(); }, porta(f) { aoAbrir = f; },
    /* guarda a época para a próxima visita já começar com a tela certa */
    guarda(m, x) { const v = JSON.stringify({ m, ...x }); if (le(L, 'dl_clima') !== v) poe(L, 'dl_clima', v); }
  };
  let c = null; try { c = JSON.parse(le(L, 'dl_clima')); } catch (e) { } if (window.CLIMA && window.NATAL_TESTE) c = { m: 'natal' }; else if (!c && window.CLIMA === 'ferias') c = { m: 'ferias' }; if (!c || !CENAS[c.m] || (c.ate && c.ate < hoje())) c = { m: 'padrao' };
  mostra(c.m, { nome: c.nome, falta: c.m === 'ferias' ? ['loja', 'praia'] : c.m === 'aniv' && le(S, 'dl_festa') !== hoje() ? ['loja', 'festa'] : undefined });
})();
