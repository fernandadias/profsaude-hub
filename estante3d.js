/* Estante em 3D (three.js), 06/12.
   Os livros têm capa, contracapa, lombada e miolo de verdade, e ficam exatamente onde as
   lombadas do HTML estão: os links continuam no DOM (foco, leitor de tela, clique) e o
   canvas desenha por baixo deles. Hover e foco puxam o livro pelo topo, como na versão em CSS.
   Clique: o livro sai da prateleira, vira a capa para quem clicou, a sala escurece, a capa
   abre e a câmera entra na folha de rosto; a página do produto aparece a partir do papel.
   Sem WebGL, com movimento reduzido ou com ?estante=css, fica a estante em CSS.
   Script comum com import() dinâmico, e não módulo: o Chrome bloqueia módulos em file://. */
(async () => {
"use strict";
const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");

const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const forcarCss = /(?:^|[?&])estante=css(?:&|$)/.test(location.search);
const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const PAPEL = "#F6F6F2", TINTA = "#15181C", TINTA2 = "#474D55", TINTA3 = "#60666E";
const MARGEM = { l: 48, r: 48, t: 170, b: 60 };
const INCLINA = THREE.MathUtils.degToRad(16);
const PLACA = 3;    /* espessura da capa */
const SOBRA = 3;    /* quanto a capa passa do miolo */
const T = { puxa: 320, vira: 980, abre: 1500, entra: 1980, some: 340 };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = THREE.MathUtils.lerp;
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sai = (t) => 1 - Math.pow(1 - t, 3);

function webgl() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch { return false; }
}

const fontes = Promise.all([
  document.fonts.load('700 21px "Atkinson Hyperlegible Next"'),
  document.fonts.load('400 16px "Atkinson Hyperlegible Next"'),
  document.fonts.load('500 12px "Atkinson Hyperlegible Mono"'),
]).catch(() => {});

const imagens = new Map();
function imagem(src) {
  if (!imagens.has(src)) {
    imagens.set(src, new Promise((ok) => {
      const i = new Image();
      i.decoding = "async";
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = src;
    }));
  }
  return imagens.get(src);
}

/* Aberto direto do disco (file://), o Chrome trata imagem local como de outra origem: desenhada
   num canvas, ela o "contamina" e o WebGL recusa a textura, que sai preta. Nesse caso as imagens
   vêm em data URL de imagens/estante3d-imagens.js. No site publicado, vêm dos arquivos de sempre. */
const local = location.protocol === "file:";
let dadosLocais = null;
function carregarDadosLocais() {
  if (!dadosLocais) {
    dadosLocais = new Promise((ok) => {
      const s = document.createElement("script");
      s.src = "imagens/estante3d-imagens.js";
      s.onload = () => ok(window.ESTANTE3D_IMAGENS || {});
      s.onerror = () => ok({});
      document.head.append(s);
    });
  }
  return dadosLocais;
}
async function imagemDeTextura(chave, src) {
  if (!local) return imagem(src);
  const dados = await carregarDadosLocais();
  return dados[chave] ? imagem(dados[chave]) : null;
}
/* se mesmo assim o canvas ficar contaminado, a textura sai sem a imagem em vez de preta */
function limpo(c) {
  try { c.getContext("2d").getImageData(0, 0, 1, 1); return true; } catch { return false; }
}

/* ---------- Desenho das texturas (em px de CSS, multiplicado por S) ---------- */

function tela(w, h, S) {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w * S));
  c.height = Math.max(2, Math.round(h * S));
  const x = c.getContext("2d");
  x.scale(S, S);
  return { c, x };
}

function quebrar(x, texto, max) {
  const w = (s) => x.measureText(s).width;
  if (w(texto) <= max) return [texto];
  const p = texto.split(/\s+/);
  let melhor = null;
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).join(" "), b = p.slice(i).join(" ");
    if (w(a) <= max && w(b) <= max) {
      const m = Math.max(w(a), w(b));
      if (!melhor || m < melhor.m) melhor = { m, l: [a, b] };
    }
  }
  if (melhor) return melhor.l;
  const linhas = [];
  let atual = "";
  for (const palavra of p) {
    const t = atual ? `${atual} ${palavra}` : palavra;
    if (w(t) <= max || !atual) atual = t; else { linhas.push(atual); atual = palavra; }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function reticencias(x, texto, max) {
  if (x.measureText(texto).width <= max) return texto;
  let t = texto;
  while (t.length > 1 && x.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}

/* A lombada repete a do CSS: frisos, título e nome de cima para baixo, a cruz no pé */
function desenharLombada(L, cruz) {
  const { w, h, m } = L;
  const { c, x } = tela(w, h, 4);
  x.fillStyle = m.cor; x.fillRect(0, 0, w, h);
  /* o volume da lombada: um pouco mais claro à esquerda, a faixa escura do CSS à direita */
  const g = x.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "rgba(255,255,255,0.10)"); g.addColorStop(0.35, "rgba(255,255,255,0)");
  g.addColorStop(0.8, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.12)");
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = "rgba(255,255,255,0.18)"; x.fillRect(0, 0, 1, h);

  x.globalAlpha = 0.32; x.fillStyle = m.tinta;
  const fx = w * 0.12, fw = w * 0.72;
  for (const y of [m.frisoTopo, h - m.frisoBase - 5]) { x.fillRect(fx, y, fw, 1); x.fillRect(fx, y + 4, fw, 1); }
  x.globalAlpha = 1;

  const comprimento = h - m.padTopo - m.padBase - 64;
  const inicio = m.padTopo + 6;
  x.font = `700 ${m.fsT}px "Atkinson Hyperlegible Next"`;
  const linhas = quebrar(x, L.p.lombada || L.p.titulo, comprimento);
  const larguraBloco = linhas.length * m.lhT + 5 + m.lhA;
  const esquerda = (w - larguraBloco) / 2;
  x.fillStyle = m.tinta; x.textBaseline = "middle";
  linhas.forEach((linha, i) => {
    x.save(); x.translate(esquerda + larguraBloco - m.lhT * (i + 0.5), inicio); x.rotate(Math.PI / 2);
    x.fillText(linha, 0, 0); x.restore();
  });
  x.font = `500 ${m.fsA}px "Atkinson Hyperlegible Mono"`;
  x.letterSpacing = `${m.lsA}px`;
  const autor = reticencias(x, L.autor.toUpperCase(), comprimento);
  x.save(); x.translate(esquerda + m.lhA / 2, inicio); x.rotate(Math.PI / 2); x.fillText(autor, 0, 0); x.restore();
  x.letterSpacing = "0px";

  if (cruz) { const mw = m.marcaW, mh = (mw * 90) / 80; x.drawImage(cruz, (w - mw) / 2, h - m.padBase - mh, mw, mh); }
  return c;
}

function retanguloArredondado(x, X, Y, W, H, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}

/* Capa: cor do produto, título, nome e a arte do trabalho (a mesma thumb dos cards) */
function desenharCapa(L, arte, cruz) {
  const W = L.d - PLACA, H = L.h;
  const { c, x } = tela(W, H, 3);
  const cor = L.p.cores, pad = W * 0.11;
  x.fillStyle = cor.fundo; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W * 0.12, 0);
  g.addColorStop(0, "rgba(0,0,0,0.16)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, W * 0.12, H);

  x.fillStyle = cor.tinta; x.textBaseline = "alphabetic";
  x.font = `500 ${W * 0.034}px "Atkinson Hyperlegible Mono"`; x.letterSpacing = `${W * 0.004}px`;
  x.fillText("PROFSAÚDE · UNIFESP", pad, pad + W * 0.03);
  x.letterSpacing = "0px";
  const fs = W * 0.088;
  x.font = `700 ${fs}px "Atkinson Hyperlegible Next"`;
  let y = pad + W * 0.16;
  for (const linha of quebrar(x, L.p.titulo, W - pad * 2)) { x.fillText(linha, pad, y); y += fs * 1.08; }
  x.font = `500 ${W * 0.038}px "Atkinson Hyperlegible Mono"`; x.letterSpacing = `${W * 0.002}px`;
  x.fillText(reticencias(x, L.autor.toUpperCase(), W - pad * 2), pad, y + W * 0.03);
  x.letterSpacing = "0px";

  const aw = W - pad * 2, ah = (aw * 10) / 16, ay = H - pad - ah - W * 0.06;
  if (arte) {
    x.save(); retanguloArredondado(x, pad, ay, aw, ah, W * 0.02); x.clip();
    x.drawImage(arte, pad, ay, aw, ah); x.restore();
  }
  if (cruz) { const mw = W * 0.045; x.drawImage(cruz, pad, H - pad - mw * 0.6, mw, (mw * 90) / 80); }
  return c;
}

/* Folha de rosto, no papel do hub: é dela que a página do produto aparece */
function desenharRosto(L, S) {
  const W = L.d - PLACA - SOBRA, H = L.h - SOBRA * 2;
  const { c, x } = tela(W, H, S);
  const pad = W * 0.13;
  x.fillStyle = PAPEL; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W * 0.1, 0);
  g.addColorStop(0, "rgba(0,0,0,0.07)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, W * 0.1, H);

  x.textBaseline = "alphabetic";
  x.fillStyle = TINTA3; x.font = `500 ${W * 0.03}px "Atkinson Hyperlegible Mono"`; x.letterSpacing = `${W * 0.004}px`;
  x.fillText("PROFSAÚDE · UNIFESP", pad, pad);
  x.letterSpacing = "0px";
  x.fillStyle = TINTA;
  const fs = W * 0.08;
  x.font = `700 ${fs}px "Atkinson Hyperlegible Next"`;
  let y = pad + W * 0.13;
  for (const linha of quebrar(x, L.p.titulo, W - pad * 2)) { x.fillText(linha, pad, y); y += fs * 1.1; }
  x.fillStyle = TINTA2;
  const fs2 = W * 0.04;
  x.font = `400 ${fs2}px "Atkinson Hyperlegible Next"`;
  y += fs2 * 0.6;
  for (const linha of quebrar(x, L.p.subtitulo || "", W - pad * 2).slice(0, 4)) { x.fillText(linha, pad, y); y += fs2 * 1.4; }

  const rotulo = (r, nome, yy) => {
    x.fillStyle = TINTA3; x.font = `500 ${W * 0.028}px "Atkinson Hyperlegible Mono"`; x.letterSpacing = `${W * 0.003}px`;
    x.fillText(r.toUpperCase(), pad, yy); x.letterSpacing = "0px";
    x.fillStyle = TINTA; x.font = `500 ${W * 0.04}px "Atkinson Hyperlegible Next"`;
    x.fillText(reticencias(x, nome, W - pad * 2), pad, yy + W * 0.055);
  };
  const base = H - pad * 0.8;
  rotulo("Autoria", L.autor, base - W * 0.16);
  rotulo(L.orientacao.papel || "Orientação", L.orientacao.nome, base - W * 0.03);
  /* a faixa de papel em branco entre o texto de cima e o de baixo: é nela que a câmera entra */
  return { c, branco: { de: (y + fs2 * 0.2) / H, ate: (base - W * 0.16 - W * 0.035) / H } };
}

let listras = null;
function desenharMiolo() {
  if (listras) return listras;
  const { c, x } = tela(32, 8, 1);
  x.fillStyle = "#EEE7D8"; x.fillRect(0, 0, 32, 8);
  for (let i = 0; i < 32; i += 2) { x.fillStyle = i % 4 ? "rgba(120,100,70,0.10)" : "rgba(120,100,70,0.05)"; x.fillRect(i, 0, 1, 8); }
  return (listras = c);
}

function vao() {
  const { c, x } = tela(4, 64, 1);
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "#5a5a5a"); g.addColorStop(1, "#141414");
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  return c;
}

/* ---------- Medidas tiradas do HTML ---------- */

function medidas(link) {
  const livro = link.querySelector(".livro");
  const cs = getComputedStyle(livro);
  const t = getComputedStyle(link.querySelector(".livro__titulo"));
  const a = getComputedStyle(link.querySelector(".livro__autor"));
  const fsT = parseFloat(t.fontSize), fsA = parseFloat(a.fontSize);
  const marca = link.querySelector(".livro__marca");
  return {
    cor: cs.backgroundColor, tinta: cs.color,
    padTopo: parseFloat(cs.paddingTop), padBase: parseFloat(cs.paddingBottom),
    fsT, lhT: parseFloat(t.lineHeight) || fsT * 1.1,
    fsA, lhA: parseFloat(a.lineHeight) || fsA * 1.25, lsA: parseFloat(a.letterSpacing) || 0,
    frisoTopo: parseFloat(getComputedStyle(livro, "::before").top) || 9,
    frisoBase: parseFloat(getComputedStyle(livro, "::after").bottom) || 38,
    marcaW: marca ? marca.offsetWidth : 15,
  };
}

/* ---------- A estante ---------- */

let ativa = null;
/* de onde se saiu da estante (rolagem da página), para a volta encontrar a prateleira no mesmo lugar */
let saida = null;
const VEL_VOLTA = 1.15;

const podeTres = () => !reduzido && !forcarCss && webgl();

/* Na volta, o papel cobre a tela até o livro aparecer, para a entrada não piscar por baixo */
function cobrirComPapel() {
  const v = document.createElement("div");
  v.className = "estante3d__veu";
  document.body.append(v);
  v._seguranca = setTimeout(() => descobrir(v, true), 2500);
  return v;
}
function descobrir(v, suave) {
  if (!v || !v.isConnected) return;
  clearTimeout(v._seguranca);
  if (!suave) { v.remove(); return; }
  v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: "ease-out", fill: "forwards" }).finished.then(() => v.remove(), () => v.remove());
}

function montar(nav, opcoes = {}) {
  if (!nav || nav.dataset.tres || !podeTres()) return;
  nav.dataset.tres = "1";
  if (ativa && !ativa.emTransicao) ativa.desmontar();
  const volta = opcoes.volta || null, alvo = opcoes.alvo || null;
  const veu = volta ? cobrirComPapel() : null;
  if (volta && saida) window.scrollTo(0, saida.y);
  fontes.then(() => {
    if (nav.isConnected) ativa = criar(nav, { volta, veu, alvo });
    else descobrir(veu, false);
  });
}

function criar(nav, opcoes = {}) {
  const PTTS = window.PTTS || [], PESSOAS = window.PESSOAS || {};
  const links = [...nav.querySelectorAll(".lombada")];
  const entra = nav.classList.contains("estante--entra");

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.className = "estante3d__tela";
  canvas.setAttribute("aria-hidden", "true");
  nav.prepend(canvas);
  nav.classList.add("estante--3d");

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 6000);
  const ceu = new THREE.HemisphereLight(0xffffff, 0x8d9299, 2.0);
  const sol = new THREE.DirectionalLight(0xffffff, 2.6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 1.2;
  cena.add(ceu, sol, sol.target);

  const anisotropia = renderer.capabilities.getMaxAnisotropy();
  const texturas = [];
  const tex = (c, repetir) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropia;
    if (repetir) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    texturas.push(t);
    return t;
  };
  const mat = (o) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, ...o });
    m.userData.base = m.color.clone();
    return m;
  };

  let E = { w: 0, h: 0 }, D = 0, CY = 0, livros = [], fixos = [], maxD = 0, cruz = null;
  let quadro = 0, ultimo = 0, transicao = null, jaEntrou = false, voltaFeita = false;

  imagemDeTextura("cruz", "imagens/cruz.png").then((i) => { cruz = i; if (livros.length) livros.forEach((L) => redesenharLombada(L)); });

  function limparCena() {
    for (const o of [...livros.map((L) => L.grupo), ...fixos]) {
      cena.remove(o);
      o.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) [].concat(n.material).forEach((m) => m.dispose()); });
    }
    texturas.splice(0).forEach((t) => t.dispose());
    livros = []; fixos = [];
  }

  function montarCena() {
    limparCena();
    E = { w: nav.clientWidth, h: nav.clientHeight };
    if (!E.w || !E.h) return;
    D = E.h / (2 * TAN);
    CY = E.h * 0.6;
    camera.position.set(0, E.h / 2 + CY, D);
    camera.aspect = E.w / E.h;
    encaixarCanvas();

    const dados = links.map((link, i) => {
      const id = (link.getAttribute("href") || "").replace("#/p/", "");
      const p = PTTS.find((x) => x.id === id);
      if (!p) return null;
      const w = link.offsetWidth, h = link.offsetHeight;
      return {
        i, link, p, w, h, d: Math.round(h * 0.68), m: medidas(link),
        autor: (PESSOAS[p.autoria] || {}).nome || "",
        orientacao: PESSOAS[p.orientacao] || { nome: "" },
        x: link.offsetLeft + w / 2 - E.w / 2,
        tilt: 0, alvoTilt: 0, vaoOp: 0, entrada: entra && !jaEntrou && !opcoes.volta ? 0 : 1,
      };
    }).filter(Boolean);
    maxD = Math.max(...dados.map((L) => L.d));

    /* prateleira: a barra escura do CSS, agora com profundidade */
    const prat = new THREE.Mesh(new THREE.BoxGeometry(E.w, 10, maxD + 22), mat({ color: TINTA, roughness: 0.6 }));
    prat.position.set(0, -5, 6 - (maxD + 22) / 2);
    prat.receiveShadow = true;
    /* parede: só recebe sombra, o resto é o papel da página */
    const parede = new THREE.Mesh(new THREE.PlaneGeometry(E.w + 600, E.h + 300), new THREE.ShadowMaterial({ opacity: 0.16 }));
    parede.position.set(0, (E.h + 300) / 2, -(maxD + 16)); /* começa na prateleira, não desce abaixo dela */
    parede.receiveShadow = true;
    fixos = [prat, parede];
    cena.add(prat, parede);

    for (const L of dados) { construirLivro(L); livros.push(L); }
    jaEntrou = true;

    sol.position.set(-80, E.h + 900, 650);
    sol.target.position.set(0, E.h / 2, -maxD / 2);
    const s = sol.shadow.camera;
    s.left = -E.w / 2 - 120; s.right = E.w / 2 + 120; s.top = E.h + 200; s.bottom = -200; s.near = 10; s.far = 4000;
    s.updateProjectionMatrix();
    pedir();
    if (opcoes.volta && !voltaFeita) { voltaFeita = true; comecarVolta(opcoes.volta, opcoes.veu, opcoes.alvo); }
  }

  /* o canvas dentro da estante, com margem para o livro inclinar e para a sombra */
  function encaixarCanvas() {
    const tamanho = { w: E.w + MARGEM.l + MARGEM.r, h: E.h + MARGEM.t + MARGEM.b };
    Object.assign(canvas.style, { left: `${-MARGEM.l}px`, top: `${-MARGEM.t}px`, opacity: "", transition: "" });
    renderer.setSize(tamanho.w, tamanho.h);
    camera.setViewOffset(E.w, E.h, -MARGEM.l, CY - MARGEM.t, tamanho.w, tamanho.h);
  }

  /* A volta: o livro do produto de onde se veio sai do papel, fecha e volta para a prateleira.
     Só quando o lugar dele está à vista; senão o papel só se desfaz */
  function comecarVolta(id, veu, alvo) {
    const L = livros.find((x) => x.p.id === id);
    const r = L && L.link.getBoundingClientRect();
    const aVista = r && r.top > -r.height * 0.3 && r.bottom < innerHeight + r.height * 0.3;
    if (!aVista) {
      /* sem a volta, vale o destino do link ("Todos os produtos" rola até a lista) */
      if (alvo) document.getElementById(alvo)?.scrollIntoView({ block: "start" });
      descobrir(veu, true);
      return;
    }
    const tr = iniciarTransicao(L, "volta");
    tr.aplicar(T.entra);
    descobrir(veu, false);
    pedir();
  }

  function construirLivro(L) {
    const { w, h, d, p } = L;
    const cor = p.cores;
    const grupo = new THREE.Group();
    grupo.rotation.order = "YXZ";
    grupo.position.set(L.x, 0, 0);
    L.grupo = grupo;

    L.texLombada = tex(lombadaSegura(L));
    const borda = mat({ color: L.m.cor });
    const capaCor = mat({ color: cor.fundo });
    const guarda = mat({ color: new THREE.Color(cor.fundo).multiplyScalar(0.82) });
    const miolo = tex(desenharMiolo(), true);
    miolo.repeat.set(Math.max(1, (w - PLACA * 2) / 32), 1);
    const paginas = mat({ map: miolo, roughness: 0.95 });
    /* a folha de rosto termina sem luz nenhuma (só a emissão da própria textura), igual ao papel da página */
    const rostoTex = tex(desenharRosto(L, 1.5).c);
    const rosto = mat({ map: rostoTex, emissive: 0xffffff, emissiveMap: rostoTex, emissiveIntensity: 0, roughness: 0.95 });
    L.matRosto = rosto;
    const faceLombada = mat({ map: L.texLombada });
    L.faceLombada = faceLombada;
    const faceCapa = mat({ color: cor.fundo });
    L.faceCapa = faceCapa;
    imagemDeTextura(p.thumb, `imagens/thumbs/${p.thumb}-800.webp`).then((arte) => {
      if (!L.grupo.parent) return;
      let capaDesenhada = desenharCapa(L, arte, cruz);
      if (!limpo(capaDesenhada)) capaDesenhada = desenharCapa(L, null, null);
      faceCapa.map = tex(capaDesenhada);
      faceCapa.color.set(0xffffff); faceCapa.userData.base = faceCapa.color.clone();
      faceCapa.needsUpdate = true; pedir();
    });

    /* lombada: a face da frente (+z) fica no plano das lombadas do HTML */
    const lombada = new THREE.Mesh(new THREE.BoxGeometry(w, h, PLACA), [borda, borda, borda, borda, faceLombada, borda]);
    lombada.position.set(0, h / 2, -PLACA / 2);
    /* contracapa, à esquerda */
    const contra = new THREE.Mesh(new THREE.BoxGeometry(PLACA, h, d - PLACA), [guarda, capaCor, borda, borda, borda, borda]);
    contra.position.set(-w / 2 + PLACA / 2, h / 2, -PLACA - (d - PLACA) / 2);
    /* capa, à direita, numa dobradiça junto da lombada */
    const dobradica = new THREE.Group();
    dobradica.position.set(w / 2, 0, -PLACA);
    const capa = new THREE.Mesh(new THREE.BoxGeometry(PLACA, h, d - PLACA), [faceCapa, guarda, borda, borda, borda, borda]);
    capa.position.set(-PLACA / 2, h / 2, -(d - PLACA) / 2);
    dobradica.add(capa);
    L.dobradica = dobradica;
    /* miolo: as folhas, com a folha de rosto na face que fica embaixo da capa */
    const mw = w - PLACA * 2 - 0.6, mh = h - SOBRA * 2, md = d - PLACA - SOBRA;
    const folhas = new THREE.Mesh(new THREE.BoxGeometry(mw, mh, md), [rosto, paginas, paginas, paginas, paginas, paginas]);
    folhas.position.set(0, h / 2, -PLACA - md / 2);
    L.miolo = { x: mw / 2, y0: SOBRA, h: mh, z: -PLACA - md / 2, d: md };
    /* o vão escuro que aparece atrás quando o livro sai */
    const vaoMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: tex(vao()), transparent: true, opacity: 0, depthWrite: false });
    const fundoVao = new THREE.Mesh(new THREE.PlaneGeometry(w + 6, h), vaoMat);
    fundoVao.position.set(L.x, h / 2, -(maxD + 15));
    L.vao = vaoMat; L.fundoVao = fundoVao;
    cena.add(fundoVao);
    fixos.push(fundoVao);

    for (const n of [lombada, contra, capa, folhas]) { n.castShadow = true; }
    grupo.add(lombada, contra, dobradica, folhas);
    L.materiais = [borda, capaCor, guarda, paginas, rosto, faceLombada, faceCapa];
    cena.add(grupo);
  }

  function lombadaSegura(L) {
    const c = desenharLombada(L, cruz);
    return limpo(c) ? c : desenharLombada(L, null);
  }

  function redesenharLombada(L) {
    const c = lombadaSegura(L);
    L.texLombada.image = c; L.texLombada.needsUpdate = true; pedir();
  }

  /* ---------- Movimento ---------- */

  function pedir() { if (!quadro) quadro = requestAnimationFrame(passo); }

  function passo(agora) {
    quadro = 0;
    const dt = Math.min(0.05, ultimo ? (agora - ultimo) / 1000 : 0.016);
    ultimo = agora;
    let mexendo = false;

    if (transicao && transicao.depurar) {
      /* conferência quadro a quadro: só redesenha */
    } else if (transicao) {
      mexendo = transicao.quadro(agora) || mexendo;
    } else {
      const k = 1 - Math.exp(-dt * 11);
      for (const L of livros) {
        if (L.entrada < 1) {
          const t = clamp01((agora - (inicioEntrada || (inicioEntrada = agora)) - (L.i * 70 + 120)) / 700);
          L.entrada = t;
          mexendo = true;
        }
        L.tilt += (L.alvoTilt - L.tilt) * k;
        const alvoVao = L.alvoTilt ? 1 : 0;
        L.vaoOp += (alvoVao - L.vaoOp) * k;
        if (Math.abs(L.alvoTilt - L.tilt) > 0.0005 || Math.abs(alvoVao - L.vaoOp) > 0.003) mexendo = true;
        posar(L);
      }
    }
    renderer.render(cena, camera);
    if (mexendo) pedir(); else ultimo = 0;
  }
  let inicioEntrada = 0;

  function posar(L) {
    const e = sai(L.entrada);
    L.grupo.position.set(L.x, 36 * (1 - e), 0);
    L.grupo.rotation.set(L.tilt, 0, 0);
    const opaco = L.entrada >= 1;
    for (const m of L.materiais) {
      if (m.transparent === opaco) { m.transparent = !opaco; m.needsUpdate = true; }
      m.opacity = opaco ? 1 : e;
    }
    L.vao.opacity = 0.38 * L.vaoOp;
  }

  /* ---------- Hover e foco ---------- */

  const livroDe = (el) => livros.find((L) => L.link === el.closest(".lombada"));
  const ouvintes = [];
  const ouvir = (alvo, tipo, fn, op) => { alvo.addEventListener(tipo, fn, op); ouvintes.push([alvo, tipo, fn, op]); };

  links.forEach((link) => {
    ouvir(link, "pointerenter", (e) => { if (e.pointerType === "touch") return; const L = livroDe(link); if (L) { L.alvoTilt = INCLINA; pedir(); } });
    ouvir(link, "pointerleave", () => { const L = livroDe(link); if (L && document.activeElement !== link) { L.alvoTilt = 0; pedir(); } });
    ouvir(link, "focus", () => { const L = livroDe(link); if (L && link.matches(":focus-visible")) { L.alvoTilt = INCLINA; pedir(); } });
    ouvir(link, "blur", () => { const L = livroDe(link); if (L) { L.alvoTilt = 0; pedir(); } });
  });

  ouvir(nav, "click", (e) => {
    const link = e.target.closest(".lombada");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const L = livroDe(link);
    if (!L) return;
    e.preventDefault(); e.stopPropagation();
    /* clicou num livro enquanto outro ainda voltava para a prateleira: a volta termina na hora */
    if (transicao && transicao.voltando) transicao.encerrar();
    if (transicao) return;
    iniciarTransicao(L, "ida");
  });

  /* ---------- A transição ---------- */

  /* modo: "ida" (clique na estante, termina na página do produto), "volta" (do produto para a
     prateleira, o mesmo caminho ao contrário) ou "depurar" (quadro a quadro, sem navegar) */
  function iniciarTransicao(L, modo = "ida") {
    if (transicao) return transicao;
    const depurar = modo === "depurar", voltando = modo === "volta";
    ro.disconnect();
    if (modo === "ida") saida = { id: L.p.id, y: window.scrollY };
    const r = nav.getBoundingClientRect();
    const V = { w: innerWidth, h: innerHeight };
    /* o canvas passa a cobrir a tela inteira, sem mudar o que já está desenhado */
    const fundo = document.createElement("div");
    fundo.className = "estante3d__sala";
    document.body.append(fundo);
    document.body.append(canvas);
    canvas.classList.add("estante3d__tela--cheia");
    canvas.style.left = canvas.style.top = "0px";
    renderer.setSize(V.w, V.h);
    camera.setViewOffset(E.w, E.h, -r.left, CY - r.top, V.w, V.h);
    document.documentElement.classList.add("estante3d--travada", "estante3d--livro");
    L.link.blur();

    /* o ponto da tela que fica no centro, a uma profundidade dz da câmera */
    const C = camera.position.clone();
    const P0 = new THREE.Vector3(V.w / 2 - r.left - E.w / 2, E.h - V.h / 2 + r.top, 0);
    const noCentro = (dz) => C.clone().add(P0.clone().sub(C).multiplyScalar(dz / D));
    const centroLocal = new THREE.Vector3(0, L.h / 2, -L.d / 2);
    /* virado: a capa (e depois a folha) paralela à tela, para aparecer retangular, sem viés */
    const giroY = -Math.PI / 2, giroZ = 0;
    const virado = new THREE.Euler(0, giroY, giroZ, "YXZ");
    /* onde fica o centro do livro para que o ponto local q caia em alvo */
    const centroPara = (alvo, q, euler) => alvo.clone().sub(q.clone().sub(centroLocal).applyEuler(euler));

    const dzCapa = Math.max((L.h * D) / (0.62 * V.h), ((L.d - PLACA) * D) / (0.78 * V.w));
    const pCapa = new THREE.Vector3(L.w / 2, L.h / 2, -PLACA - (L.d - PLACA) / 2);
    const cB = centroPara(noCentro(dzCapa), pCapa, virado);
    const pRosto = new THREE.Vector3(L.miolo.x, L.miolo.y0 + L.miolo.h / 2, L.miolo.z);
    const cC = centroPara(noCentro(dzCapa * 0.94), pRosto, virado);
    /* a folha de rosto ganha resolução para a câmera chegar perto */
    const rostoFino = desenharRosto(L, 6);
    const rostoTex = tex(rostoFino.c);
    L.matRosto.map = L.matRosto.emissiveMap = rostoTex; L.matRosto.needsUpdate = true;
    /* chegada: a folha cobre a tela inteira e só o papel em branco fica à vista */
    const faixa = rostoFino.branco.ate - rostoFino.branco.de;
    const dzFim = Math.min(
      (L.miolo.d * D) / (1.08 * V.w),
      (L.miolo.h * D) / (1.08 * V.h),
      (0.85 * faixa * L.miolo.h * D) / V.h,
    );
    const v = (rostoFino.branco.de + rostoFino.branco.ate) / 2;
    const pFim = new THREE.Vector3(L.miolo.x, L.miolo.y0 + L.miolo.h * (1 - v), L.miolo.z);
    const cD = centroPara(noCentro(dzFim), pFim, virado);

    const tilt0 = voltando ? 0 : L.tilt;
    const puxada = new THREE.Vector3(L.x, 0, 46);
    const eulerA = new THREE.Euler(INCLINA * 1.25, 0, 0, "YXZ");
    const cA = puxada.clone().add(centroLocal.clone().applyEuler(eulerA));
    const outros = livros.filter((x) => x !== L);
    const apagaveis = [...outros.flatMap((x) => x.materiais), fixos[0].material];
    let t0 = 0, terminou = false, foi = false;

    function aplicar(ms) {
      const g = L.grupo;
      if (ms <= T.puxa) {
        const e = suave(seg(ms, 0, T.puxa));
        g.rotation.set(lerp(tilt0, INCLINA * 1.25, e), 0, 0);
        g.position.set(L.x, 0, lerp(0, 46, e));
        L.dobradica.rotation.y = 0;
      } else {
        const eB = suave(seg(ms, T.puxa, T.vira));
        const eC = suave(seg(ms, T.vira, T.abre));
        const eD = suave(seg(ms, T.abre, T.entra));
        const rx = lerp(INCLINA * 1.25, 0, eB), ry = lerp(0, giroY, eB), rz = lerp(0, giroZ, eB);
        let centro = cA.clone().lerp(cB, eB);
        centro.y += Math.sin(Math.PI * eB) * 30;
        if (ms > T.vira) centro = cB.clone().lerp(cC, eC);
        if (ms > T.abre) centro = cC.clone().lerp(cD, eD);
        const euler = new THREE.Euler(rx, ry, rz, "YXZ");
        g.rotation.copy(euler);
        g.position.copy(centro.sub(centroLocal.clone().applyEuler(euler)));
        L.dobradica.rotation.y = lerp(0, THREE.MathUtils.degToRad(-168), eC);
        /* entrando na folha, a luz da cena sai e fica só o papel */
        const semLuz = sai(seg(ms, T.abre + (T.entra - T.abre) * 0.25, T.entra));
        L.matRosto.emissiveIntensity = semLuz;
        L.matRosto.color.copy(L.matRosto.userData.base).multiplyScalar(1 - semLuz);
      }
      const escurece = sai(seg(ms, T.puxa * 0.6, T.vira));
      fundo.style.opacity = ms >= T.entra ? "0" : String(escurece);
      for (const m of apagaveis) m.color.copy(m.userData.base).multiplyScalar(lerp(1, 0.22, escurece));
      L.vao.opacity = 0.38;
    }

    function chegar() {
      if (foi || depurar) return;
      foi = true;
      fundo.remove();
      /* a trava de rolagem sai antes da troca, para a página do produto abrir no topo */
      document.documentElement.classList.remove("estante3d--travada");
      location.hash = L.link.getAttribute("href");
      requestAnimationFrame(() => {
        canvas.style.transition = `opacity ${T.some}ms ease`;
        canvas.style.opacity = "0";
        setTimeout(() => { desmontar(); }, T.some + 40);
      });
    }

    /* a volta: de volta à estante, o canvas regressa para dentro dela sem piscar */
    function encaixar() {
      fundo.remove();
      canvas.classList.remove("estante3d__tela--cheia");
      nav.prepend(canvas);
      encaixarCanvas();
      for (const m of apagaveis) m.color.copy(m.userData.base);
      L.matRosto.emissiveIntensity = 0; L.matRosto.color.copy(L.matRosto.userData.base);
      L.dobradica.rotation.y = 0;
      L.tilt = L.alvoTilt = 0; L.vaoOp = 0;
      posar(L);
      document.documentElement.classList.remove("estante3d--travada", "estante3d--livro");
      transicao = null; api.emTransicao = false;
      ro.observe(nav);
      renderer.render(cena, camera);
    }

    const duracao = voltando ? T.entra / VEL_VOLTA : T.entra;
    const pular = (e) => {
      if (e.type === "keydown" && !["Escape", "Enter", " "].includes(e.key)) return;
      if (t0) t0 = performance.now() - duracao;
    };
    if (!depurar) { addEventListener("pointerdown", pular, true); addEventListener("keydown", pular, true); }
    const soltar = () => { removeEventListener("pointerdown", pular, true); removeEventListener("keydown", pular, true); };

    transicao = {
      depurar,
      voltando,
      encerrar() { if (terminou) return; terminou = true; soltar(); aplicar(0); encaixar(); },
      quadro(agora) {
        if (!t0) t0 = agora;
        const ms = agora - t0;
        if (voltando) {
          const atras = Math.max(0, T.entra - ms * VEL_VOLTA);
          aplicar(atras);
          if (atras <= 0 && !terminou) { terminou = true; soltar(); encaixar(); return false; }
          return !terminou;
        }
        aplicar(Math.min(ms, T.entra));
        if (ms >= T.entra && !terminou) { terminou = true; soltar(); chegar(); return false; }
        return !terminou;
      },
      aplicar(ms) { aplicar(ms); renderer.render(cena, camera); },
    };
    api.emTransicao = true;
    if (!depurar) pedir();
    return transicao;
  }

  /* ---------- Vida ---------- */

  let ultimoTamanho = "";
  const ro = new ResizeObserver(() => {
    const t = `${nav.clientWidth}x${nav.clientHeight}`;
    if (t === ultimoTamanho || transicao) return;
    ultimoTamanho = t;
    montarCena();
  });
  ro.observe(nav);

  function desmontar() {
    if (quadro) cancelAnimationFrame(quadro);
    ro.disconnect();
    ouvintes.forEach(([a, t, f, o]) => a.removeEventListener(t, f, o));
    limparCena();
    renderer.dispose();
    canvas.remove();
    document.querySelectorAll(".estante3d__sala").forEach((x) => x.remove());
    document.documentElement.classList.remove("estante3d--travada", "estante3d--livro");
    nav.classList.remove("estante--3d");
    delete nav.dataset.tres;
    if (ativa === api) ativa = null;
  }

  const api = {
    emTransicao: false,
    desmontar,
    /* para conferir a transição quadro a quadro, sem navegar */
    _quadro(id, ms) {
      const L = livros.find((x) => x.p.id === id);
      if (!L) return false;
      const tr = iniciarTransicao(L, "depurar");
      tr.aplicar(ms);
      return true;
    },
  };
  return api;
}

function procurar(e) {
  const d = (e && e.detail) || {};
  montar(document.querySelector(".estante"), { volta: d.volta || null, alvo: d.alvo || null });
}
document.addEventListener("hub:render", procurar);
window.Estante3D = {
  montar,
  /* o hub pergunta antes de trocar de página: se sim, ele faz o topo sumir junto e a estante faz a volta */
  podeVoltar: (id) => podeTres() && (window.PTTS || []).some((p) => p.id === id),
  quadro: (id, ms) => ativa && ativa._quadro(id, ms),
  get ativa() { return ativa; },
};
procurar();
})().catch((erro) => { console.warn("Estante 3D indisponível, fica a de CSS:", erro); });
