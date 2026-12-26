/* Cena 3D: o logo da marca em chocolate, cookie e caramelo. 1 unidade = 1 px da tela. */
/* traço do Liz medido no logo: [x, y, raio] */
window.LOGO_TR = [[[403,624,6],[397,602,8],[399,578,8.5],[410,551,9],[427,527,9],[444,514,8.5],[458,511,8],[467,520,8],[468,535,8],[463,560,8],[452,592,8],[438,625,8],[425,660,8],[411,695,8],[398,728,8.5],[393,740,8.5],[404,735,8.5],[418,726,8],[440,717,8],[470,707,7.5],[498,701,7],[515,702,6],[527,708,5],[535,714,3.5]],
    [[493,634,7.5],[484,648,8],[477,663,8],[476,676,8],[485,684,8],[500,680,8],[525,665,7.5],[550,648,7],[575,637,7.5],[598,629,8],[608,627,8],[606,634,8],[597,649,8],[587,662,8],[576,671,8],[584,677,8],[595,682,8.5],[598,700,8],[593,722,8],[582,745,8],[567,767,8],[555,771,8],[546,762,8],[548,742,8],[560,719,8],[577,697,8],[592,684,8],[612,674,7.5],[640,660,7.5],[671,643,7]]];
{const cv = $('#cena');
let R3 = null; try { if (!CALMO && window.THREE) R3 = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { }
if (!R3 && window.ABRE) ABRE.pronto('cena');
if (R3) (async () => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  let novoCookie; try { novoCookie = await cookieLogo(); } catch (e) { if (window.ABRE) ABRE.pronto('cena'); return; }
  R3.toneMapping = T.NoToneMapping; R3.outputColorSpace = T.SRGBColorSpace; R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFShadowMap;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 10, 9000);

  /* luz de vitrine: um estúdio simples vira o reflexo do chocolate e do caramelo */
  { const E = new T.Scene(), painel = (w, h, p, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); E.add(m); };
    E.background = new T.Color('#4a2f1e'); painel(9, 5, [-6, 7, 6], '#fff4e2', 7); painel(3, 9, [9, 1, 3], '#ffd9a8', 3.2); painel(12, 2, [0, -7, 4], '#ffb873', 1.2); painel(6, 3, [2, 6, -8], '#ffffff', 2.4);
    const P = new T.PMREMGenerator(R3); cena.environment = P.fromScene(E, .035).texture; }
  const sol = new T.DirectionalLight('#fff0da', 2.1); sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); sol.shadow.radius = 6; sol.shadow.bias = -.0006; sol.shadow.normalBias = 2; cena.add(sol, sol.target);
  const brilho = new T.PointLight('#ffe8cc', 1.6, 0, 0); cena.add(brilho);
  cena.add(new T.HemisphereLight('#fff6e8', '#6b3a1c', .55));

  /* chocolate da onda "engole" as letras: corte no shader com a mesma curva do SVG */
  const U = { uP: { value: 1e6 }, uF: { value: 0 }, uH: { value: 1 }, uW: { value: 1 }, uD: { value: 1 }, uA: { value: 15 } }, Uc = { ...U, uP: { value: 1e6 } };
  const afunda = (m, V = U) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, V); s.fragmentShader = 'uniform float uP,uF,uH,uW,uD,uA;\n' + s.fragmentShader.replace('void main() {', `void main() {
    { float X = (gl_FragCoord.x/uD + uF)/uW*6.28319, Y = uH - gl_FragCoord.y/uD; if (Y > uP + uA*(sin(X) + .4*sin(2.*X))) discard; }`); }; m.customProgramCacheKey = () => 'afunda'; return m; };

  /* letras medidas no logo original (px do arquivo) */
  const CX = 548.5, CY = 616.5, f = (x, y) => [x - CX, CY - y];
  const forma = (S, pts) => { pts.forEach((p, i) => p.length === 2 ? S[i ? 'lineTo' : 'moveTo'](...f(...p)) : S.bezierCurveTo(...f(p[0], p[1]), ...f(p[2], p[3]), ...f(p[4], p[5]))); return S; };
  const D = forma(new T.Shape(), [[196, 313], [330, 313], [435, 313, 493, 372, 493, 466], [493, 568, 430, 625, 322, 625], [196, 625], [196, 313]]); D.holes.push(forma(new T.Path(), [[290.5, 383.5], [290.5, 554.5], [326, 554.5], [372, 554.5, 395, 524, 395, 468], [395, 412, 372, 383.5, 328, 383.5], [290.5, 383.5]]));
  const N = forma(new T.Shape(), [[196.5, 653.5], [285, 653.5], [421.5, 811], [421.5, 653.5], [509, 653.5], [509, 964.5], [424.5, 964.5], [288.5, 803], [288.5, 964.5], [196.5, 964.5], [196.5, 653.5]]);
  const A = forma(new T.Shape(), [[649.5, 653.5], [763.5, 653.5], [879, 964.5], [777, 964.5], [761, 912], [644, 912], [627, 964.5], [528.5, 964.5], [649.5, 653.5]]); A.holes.push(forma(new T.Path(), [[702.5, 731.5], [666.5, 846], [739.5, 846], [702.5, 731.5]]));
  const choc = afunda(new T.MeshPhysicalMaterial({ color: '#edd5ae', roughness: .36, clearcoat: .8, clearcoatRoughness: .2, envMapIntensity: .62 }));
  const logo = new T.Group(); cena.add(logo);
  [D, N, A].forEach(s => { const g = new T.ExtrudeGeometry(s, { depth: 34, bevelEnabled: true, bevelThickness: 13, bevelSize: 11, bevelOffset: -11, bevelSegments: 7, curveSegments: 26 }); g.translate(0, 0, -47); const m = new T.Mesh(g, choc); m.castShadow = m.receiveShadow = true; logo.add(m); });

  /* parede: só recebe a sombra */
  const parede = new T.Mesh(new T.PlaneGeometry(9000, 6000), afunda(new T.ShadowMaterial({ color: '#140300', opacity: .52 }))); parede.position.z = -84; parede.receiveShadow = true; logo.add(parede);

  /* Liz: fio de caramelo com espessura do traço original */
  const caramelo = afunda(new T.MeshPhysicalMaterial({ color: '#e58a17', roughness: .16, clearcoat: 1, clearcoatRoughness: .06, emissive: '#8a3c00', emissiveIntensity: .32, envMapIntensity: 1.15 }));
  const TR = window.LOGO_TR;
  const altura = (x, y) => { const d = Math.hypot(x - 702.5, y - 467.5); return 8 + 78 * suave(prende((244 - d) / 62)); };
  const fios = TR.map(P => {
    const c = new T.CatmullRomCurve3(P.map(p => V(...f(p[0], p[1]), altura(p[0], p[1]))), false, 'centripetal'), n = P.length * 9, L = 12;
    const pos = [], nor = [], idx = [], pts = []; const F = c.computeFrenetFrames(n, false), q = V(0, 0, 0);
    for (let i = 0; i <= n; i++) { const u = i / n, p = c.getPointAt(u), t = c.getUtoTmapping(u) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), r = P[k][2] + (P[k + 1][2] - P[k][2]) * (t - k); pts.push([p, r]);
      for (let j = 0; j < L; j++) { const a = j / L * 6.2832; q.copy(F.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); nor.push(q.x, q.y, q.z); pos.push(p.x + q.x * r, p.y + q.y * r, p.z + q.z * r * .82); if (i < n) { const m = i * L + j, o = i * L + (j + 1) % L; idx.push(m, o, m + L, o, o + L, m + L); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new T.Mesh(g, caramelo); m.castShadow = true; m.frustumCulled = false; const bola = () => { const b = new T.Mesh(new T.SphereGeometry(1, 18, 12), caramelo); b.castShadow = true; logo.add(b); return b; };
    logo.add(m); const ini = bola(), pon = bola(); ini.position.copy(pts[0][0]); ini.scale.setScalar(pts[0][1]);
    return { m, n, L, pts, ini, pon, vai(k) { const i = Math.round(prende(k) * n); m.geometry.setDrawRange(0, i * L * 6); ini.visible = pon.visible = k > 0; const [p, r] = pts[i]; pon.position.copy(p); pon.scale.setScalar(r * (k > 0 && k < 1 ? 1.35 : 1)); } };
  });
  const pingo = new T.Mesh(new T.SphereGeometry(1, 20, 14), caramelo); pingo.position.set(...f(511, 600), 9); pingo.scale.set(8.5, 13.5, 8); pingo.rotation.z = -.25; pingo.castShadow = true; logo.add(pingo);

  /* caramelo que escorre do alto da tela (no Natal, glacê branco) e pedaços soltos em volta do logo */
  const lisa = g => { const p = g.attributes.position, m = new Map(), v = [], ix = []; for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 20)},${Math.round(p.getY(i) * 20)},${Math.round(p.getZ(i) * 20)}`; let n = m.get(k); if (n === undefined) { n = v.length / 3; m.set(k, n); v.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(n); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(v, 3)); o.setIndex(ix); o.computeVertexNormals(); o.computeBoundingBox(); const zm = o.boundingBox.max.z, nn = o.attributes.normal; for (let i = 0; i < nn.count; i++) if (v[i * 3 + 2] > zm - .01) nn.setXYZ(i, 0, 0, 1); g.dispose(); return o; };
  const calda = new T.Mesh(new T.BufferGeometry(), afunda(new T.MeshPhysicalMaterial({ color: '#ea9321', roughness: .13, clearcoat: 1, clearcoatRoughness: .05, emissive: '#a04a00', emissiveIntensity: .3, envMapIntensity: 1.2 }))); calda.castShadow = true; calda.frustumCulled = false; cena.add(calda);
  /* [posição na largura, meia largura, comprimento]: gotas desiguais, mais curtas perto do meio para não tapar o logo */
  const fazCalda = () => { const larg = W >= 900, B = M.baixinho ? 50 : larg ? 72 : 66, k = M.baixinho ? .5 : larg ? 1.15 : 1, G = [[.03, 15, 56], [.155, 12, 28], [.285, 16, 84], [.42, 11, 20], [.545, 13, 42], [.68, 11, 18], [.8, 14, 60], [.905, 11, 24], [.99, 14, 72]], n = Math.max(1, Math.round(W / 460)), S = new T.Shape(), b = 9.5 * k, y0 = H / 2 - B + b; S.moveTo(-W / 2 - 60, H / 2 + 60); S.lineTo(-W / 2 - 60, y0);   // contorno menor; a borda arredondada cresce para fora
    const P = []; for (let r = 0; r < n; r++) for (const [u, w0, l0] of G) P.push([-W / 2 + W * (r + (r % 2 ? 1 - u : u)) / n, w0 * k, Math.max(l0 * k, w0 * k * 2.3)]);
    let fim = -1e9; P.sort((a, d) => a[0] - d[0]).forEach(([x, w1, l]) => { const w = Math.max(3 * k, w1 - b), f = 8 * k + b, t = w * 1.22, y = y0 - b - l + w1 - w; if (x - w - f < fim + 1) return; fim = x + w + f; S.lineTo(x - w - f, y0); S.quadraticCurveTo(x - w, y0, x - w, y0 - f); const m = Math.max(2, y0 - f - y); S.bezierCurveTo(x - w, y0 - f - m * .35, x - t, y + m * .4, x - t, y); S.bezierCurveTo(x - t, y - t * 1.32, x + t, y - t * 1.32, x + t, y); S.bezierCurveTo(x + t, y + m * .4, x + w, y0 - f - m * .35, x + w, y0 - f); S.quadraticCurveTo(x + w, y0, x + w + f, y0); });
    S.lineTo(W / 2 + 60, y0); S.lineTo(W / 2 + 60, H / 2 + 60); calda.geometry.dispose(); calda.geometry = lisa(new T.ExtrudeGeometry(S, { depth: 5, bevelEnabled: true, bevelThickness: 13 * k, bevelSize: b, bevelOffset: 0, bevelSegments: 7, curveSegments: 9 })); };
  const gotaG = (() => { const p = []; for (let i = 0; i <= 18; i++) { const t = i / 18, r = Math.sin(Math.PI * Math.min(1, t * 1.02) ** .62) ** .8 * (1 - t * .18); p.push(new T.Vector2(i === 0 || i === 18 ? 0 : r * .62, t * 1.25 - .5)); } return new T.LatheGeometry(p, 22); })(), quadG = (() => { const s = new T.Shape(), a = .62, r = .16; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); const g = new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelThickness: .17, bevelSize: .15, bevelOffset: -.15, bevelSegments: 4 }); g.translate(0, 0, -.15); return g; })();
  const PF = (cor, x) => afunda(new T.MeshPhysicalMaterial({ color: cor, roughness: .3, clearcoat: .9, clearcoatRoughness: .15, envMapIntensity: 1, ...x }));
  /* onde flutuam: [x, y] em larguras do logo a partir do centro, profundidade, tamanho */
  const SOLTOS = [[gotaG, PF('#4a1d0b'), [[-.57, .2, 60, .05], [.6, -.06, 90, .052], [-.27, .57, -30, .032]]], [quadG, PF('#8d4a26'), [[-.585, -.19, 110, .046], [.57, .5, -20, .036], [-.5, .47, 30, .034]]], [quadG, PF('#ea9321', { roughness: .14, emissive: '#8a3c00', emissiveIntensity: .3 }), [[.56, -.3, 40, .034], [-.6, .02, -20, .028], [.27, .56, 40, .026]]], [gotaG, PF('#f0d6a8'), [[.62, .22, -40, .034], [-.56, -.38, 60, .034]]]].map(([g, m, L]) => { const I = new T.InstancedMesh(g, m, L.length); I.frustumCulled = false; cena.add(I); return [I, L]; });

  /* o cookie do logo */
  const cookie = novoCookie(m => afunda(m, Uc)); cookie.rotation.order = 'YXZ'; cena.add(cookie);

  /* gorro de Natal e chapéu de festa ficam em sabores3d.js; aqui só entram no cookie do logo */
  let gorro = null, chapeu = null;

  /* migalhas */
  const NM = 90, mig = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: .9, envMapIntensity: .6 }), NM); mig.frustumCulled = false; mig.visible = false; cena.add(mig);
  const tons = ['#d9903f', '#b96a24', '#eab063', '#4a2110', '#331509'].map(c => new T.Color(c)); let grãos = [], est0 = -9, dur = 1.5; const aux = new T.Object3D();
  function estourar(x, y, forca, n, t) { est0 = t; grãos = []; for (let i = 0; i < NM; i++) { const a = Math.random() * 6.283, v = forca * (.35 + Math.random()); grãos.push({ x: x + Math.cos(a) * forca * .12, y: y + Math.sin(a) * forca * .05, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 + forca * .55, vz: (Math.random() - .3) * v, s: i < n ? 2 + Math.random() ** 2 * 11 : 0, r: Math.random() * 9 }); mig.setColorAt(i, tons[i % 5]); } mig.instanceColor.needsUpdate = true; mig.visible = true; }

  let W = 0, H = 0, dist = 0, nivel = 1, soma = 0, conta = 0; const medir3 = () => { W = M.W; H = M.L; const dp = devicePixelRatio || 1, d = Math.max(Math.min(dp, 1.2), Math.min(dp, W < 900 ? 2 : 1.75) * nivel); R3.setPixelRatio(d); R3.setSize(W, H, false); dist = H / 2 / Math.tan(13 * Math.PI / 180); cam.aspect = W / H; cam.position.set(0, 0, dist); cam.far = dist + 3000; cam.near = dist * .2; cam.updateProjectionMatrix(); U.uH.value = Uc.uH.value = H; U.uW.value = W; U.uD.value = d; U.uA.value = M.A; fazCalda(); };
  let t0 = null, giro = -9, passou = scrollY > M.H * .5, pousou = passou, mostra = null; const o = V(0, 0, 0);
  $('#girar').onclick = () => { giro = performance.now() / 1000; acorda(); const c = cookie.position; estourar(c.x, c.y, 260, 34, giro); };
  const fora = t => 1 - Math.pow(1 - t, 3), mola = t => t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5);
  const D0 = document.documentElement, veste = () => { const nat = D0.hasAttribute('data-natal'), fes = !nat && D0.hasAttribute('data-aniv'); if (nat && !gorro) cookie.add(gorro = fazGorro()); if (fes && !chapeu) cookie.add(chapeu = fazChapeu()); return [nat, fes]; };
  /* deixa tudo pronto atrás da tela de carregamento: roupa da época, materiais e texturas já no aparelho */
  let tp = null; for (let k = 0; k < 40 && !(C.loja || C.erroLoja); k++) await new Promise(r => setTimeout(r, 60)); while (window.FERIAS && FERIAS.on) await new Promise(r => setTimeout(r, 700)); veste();
  medir3(); if (R3.compileAsync) await R3.compileAsync(cena, cam).catch(() => { }); else R3.compile(cena, cam); R3.render(cena, cam);
  window.cena3D = (t, dt) => {
    if (window.ABRE && ABRE.segura) return;
    let { hs, q, corte, salto } = DL; if (t0 === null && hs < 1) q = 0; const ativo = !DL.fora && ((hs < 1 || q < corte + .02) && (!salto || hs < 1) || t - est0 < dur);
    DL.poeira = t - est0 < dur; if (ativo !== mostra) { mostra = ativo; cv.style.visibility = ativo ? 'visible' : 'hidden'; } if (!ativo) return;
    if (t0 === null) { t0 = t; window.tem3D = true; document.body.classList.add('tem3d'); }
    if (W !== M.W || H !== M.L) medir3();
    /* aparelho mais simples: baixa a resolução do 3D antes de engasgar */
    if (t - t0 > 1.2 && !window.qualidadeFixa) { soma += dt; if (++conta === 45) { if (soma / 45 > .0235 && nivel > .5) { nivel *= .78; medir3(); if (nivel < .62) R3.shadowMap.autoUpdate = false; } soma = conta = 0; } }
    if (window.ABRE && !ABRE.pousou) { tp = null; pousou = hs > .5; } else if (tp === null) tp = t;
    const i = t - t0, ip = tp === null ? 0 : t - tp, s = M.logo.w / 717, p1 = salto ? 0 : hs; U.uF.value = Uc.uF.value = DL.fase; U.uP.value = DL.y0 - 44; Uc.uP.value = salto ? DL.y0 - 44 : 1e6;
    const lx = M.logo.x - W / 2, ly = H / 2 - M.logo.y + hs * M.H * .2, tx = !M.largo ? Math.sin(t * .7) * .1 : mira.sx * .2, ty = !M.largo ? Math.sin(t * .53) * .05 : mira.sy * .11;
    logo.visible = hs < 1; logo.position.set(lx, ly, 0); logo.scale.setScalar(s); logo.rotation.set(ty + p1 * .22, tx, 0); parede.quaternion.copy(logo.quaternion).invert();
    brilho.position.set(lx + (!M.largo ? Math.sin(t * .55) * 260 : mira.sx * 340 + Math.sin(t * .4) * 90) * s, ly + (150 + Math.cos(t * .43) * 90) * s, 300 * s);
    fios[0].vai(fora(prende((i - .55) / 1.05))); fios[1].vai(prende((i - 1.45) / 1.05)); const pg = mola(prende((i - 2.45) / .7)); pingo.visible = i > 2.45; pingo.scale.set(8.5 * pg, 13.5 * pg, 8 * pg);
    { const nat = document.documentElement.hasAttribute('data-natal'); if (calda.userData.nat !== nat) { calda.userData.nat = nat; const m = calda.material; m.color.set(nat ? '#fffaf0' : '#ea9321'); m.emissive.set(nat ? '#b9a88c' : '#a04a00'); m.roughness = nat ? .4 : .13; m.clearcoat = nat ? .5 : 1; }
      const d = prende((i - .15) / 1.5); calda.visible = hs < 1; calda.position.set(0, (1 - mola(d)) * 190 + hs * M.H * .2 * .55 - (Math.sin(t * .6) + 1) * 1.6, -100 * s); calda.scale.y = 1;
      const L = M.logo.w; SOLTOS.forEach(([I, P], a) => { I.visible = hs < 1; P.forEach(([x, y, z, e], b) => { const f = t * (.42 + b * .07) + a * 2 + b * 1.7, q = suave(prende((i - .5 - (a + b) * .09) / 1)); aux.position.set(lx + (x + tx * z * .0016) * L + Math.sin(f * .7) * 5, ly + (y - ty * z * .0016) * L + Math.sin(f) * 7 + hs * (120 + z), z); aux.rotation.set(f * .5 + a, f * .37 + b, Math.sin(f * .5) * .7); aux.scale.setScalar(Math.max(.001, e * L * q)); aux.updateMatrix(); I.setMatrixAt(b, aux.matrix); }); I.instanceMatrix.needsUpdate = true; }); }
    /* cookie: mora no O, sai rolando e vai partir ao meio */
    o.set(...f(702.5, 467.5), 16).applyEuler(logo.rotation).multiplyScalar(s).add(logo.position); const R0 = 199 * s, ax = M.ck.x - W / 2, ay = H / 2 - M.ck.y, R1 = Math.min(M.ck.w * .47, M.H * (M.baixinho ? .33 : M.largo ? .3 : .24)); DL.l0 = prende(R1 * 2 / (M.ck.w * .95), .4, 1);
    const e = suave(p1), g = prende((t - giro) / 1.1), en = prende(ip / 1.25), pulo = Math.sin(Math.PI * en) + (g < 1 ? Math.sin(Math.PI * g) : 0), virar = suave(prende(q / corte)), arco = Math.sin(Math.PI * e);
    cookie.position.set(o.x + (ax - o.x) * e - arco * W * .045, o.y + (ay - o.y) * e + Math.sin(Math.PI * virar) * 26, o.z + 26 * s + pulo * 130 * s + arco * 150);
    cookie.scale.setScalar(R0 + (R1 - R0) * e);
    cookie.rotation.set(ty * (1 - e) - virar * 1.52 + arco * .5, tx * (1 - e) + 6.2832 * suave(en) + 6.2832 * suave(g) + Math.sin(t * .8) * .1 * e * (1 - virar), -6.2832 * e + virar * .1);
    if (!pousou && en >= .97) { pousou = true; if (hs < .3) estourar(o.x, o.y - R0 * .97, R0 * 1.15, 18, t); }
    { const D = document.documentElement, nat = D.hasAttribute('data-natal'), fes = !nat && D.hasAttribute('data-aniv'), some = (g, on) => { if (!g) return; const k = on ? 1 - suave(prende(p1 * 3)) : 0; g.visible = k > .01; g.scale.setScalar(Math.max(.01, k)); g.position.y = (1 - k) * 1.6; }; veste(); some(gorro, nat); some(chapeu, fes); }
    const vivo = q < corte && (!salto || hs < 1); cookie.visible = vivo && (tp !== null || hs > .02);
    if (!vivo !== passou) { passou = !vivo; if (!salto && t - est0 > .3) estourar(ax, ay, Math.min(W, H) * .95, NM, t); }
    sol.target.position.set(cookie.visible ? 0 : ax, cookie.visible && logo.visible ? ly : ay, 0); sol.position.set(sol.target.position.x - 330 * s, sol.target.position.y + 560 * s, 760 * s); const B = 620 * s, Bx = Math.max(B, W * .72), By = Math.max(B, H * .7); Object.assign(sol.shadow.camera, { left: -Bx, right: Bx, top: By, bottom: -B, near: -Bx, far: 2200 * s + Bx }); sol.shadow.camera.updateProjectionMatrix();
    const k0 = t - est0; mig.visible = k0 < dur; if (mig.visible) { for (let k = 0; k < NM; k++) { const m = grãos[k]; aux.position.set(m.x + m.vx * k0 * (1 - k0 * .22), m.y + m.vy * k0 - 640 * k0 * k0, 90 + m.vz * k0); aux.rotation.set(m.r + k0 * 6, m.r * 2 + k0 * 5, 0); aux.scale.set(m.s, m.s * .75, m.s * .85).multiplyScalar(prende((dur - k0) / .5)); aux.updateMatrix(); mig.setMatrixAt(k, aux.matrix); } mig.instanceMatrix.needsUpdate = true; }
    R3.render(cena, cam);
  };
  if (window.ABRE) ABRE.pronto('cena'); acorda();
})(); }
