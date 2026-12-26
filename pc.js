/* Computador: o que responde ao mouse e as partes que chegam ao rolar. No celular este arquivo não faz nada. */
(() => {
  const PC = matchMedia('(min-width:900px) and (min-height:521px)'); if (TOQUE) return;

  /* cartazes dos sabores inclinam na direção do mouse; o cookie anda um pouco mais que o cartaz */
  let alvo = null, caixa = null, ev = null, marcado = 0; const limpa = el => { if (!el) return; el.classList.remove('pega'); ['--rx', '--ry', '--fx', '--fy'].forEach(v => el.style.removeProperty(v)); };
  const inclina = () => { marcado = 0; if (!alvo || !ev) return; caixa ||= alvo.getBoundingClientRect(); const x = prende((ev.clientX - caixa.left) / caixa.width) - .5, y = prende((ev.clientY - caixa.top) / caixa.height) - .5, s = alvo.style; alvo.classList.add('pega'); s.setProperty('--ry', (x * 11).toFixed(2) + 'deg'); s.setProperty('--rx', (-y * 8).toFixed(2) + 'deg'); s.setProperty('--fx', (x * 18).toFixed(1) + 'px'); s.setProperty('--fy', (y * 12).toFixed(1) + 'px'); s.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); s.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%'); };
  if (!CALMO) {
    document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !PC.matches) return; const t = e.target.closest ? e.target.closest('.tl') : null; if (t !== alvo) { limpa(alvo); alvo = t; caixa = null; } ev = e; if (alvo && !marcado) marcado = requestAnimationFrame(inclina); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { limpa(alvo); alvo = null; });
    addEventListener('scroll', () => { caixa = null; }, { passive: true });
  }

  /* clicar no cookie grande abre a ficha dele */
  $('#paineis').addEventListener('click', e => { if (!PC.matches || !e.target.closest('.ck')) return; const T = P.find(t => t.el.contains(e.target)); if (T) sheetSabor(T.s.id); });

  /* combos e cartazes chegam quando entram na tela, uma vez só */
  if (CALMO || !window.IntersectionObserver) return; const vistos = new WeakSet(), io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('espera'); io.unobserve(e.target); } }), { threshold: .2 });
  window.chegadas = () => { if (!PC.matches) return; const fim = innerHeight * .9; $$('.cbo,.mural .tl').forEach(el => { if (vistos.has(el)) return; vistos.add(el); if (el.getBoundingClientRect().top < fim) return; if (el.classList.contains('tl')) el.style.setProperty('--i', [...el.parentNode.children].indexOf(el) % 4); el.classList.add('espera'); io.observe(el); }); };
})();
