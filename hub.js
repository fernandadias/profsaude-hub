/* Hub da turma PROFSAÚDE · navegação por hash, sem build.
   #/            entrada
   #/produtos    entrada, na lista
   #/orientacao  entrada, em "Orientadores"
   #/sobre       entrada, no "Sobre o PROFSAÚDE"
   #/p/<id>      página de apresentação de um produto */
(function () {
  "use strict";

  /* Os trabalhos vão em ordem alfabética do título em todo o site: estante, cards, rodapé e anterior/próximo */
  const PTTS = (window.PTTS || []).slice().sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
  const PESSOAS = window.PESSOAS || {};
  const main = document.getElementById("conteudo");
  const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let atual = null;
  let estanteJaEntrou = false;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pessoa = (id) => PESSOAS[id] || { nome: "" };
  const nomeComTitulo = (x) => x.nome; /* sem "Prof. Dr.": só temos o título de um dos orientadores */
  const corVars = (p) => `--fundo:${p.cores.fundo};--tinta-p:${p.cores.tinta};--destaque:${p.cores.destaque};`;
  const iniciais = (nome) => {
    const partes = nome.split(" ").filter((w) => w.length > 2 || /^[A-ZÀ-Ú]/.test(w)).filter((w) => !/^(da|de|do|das|dos)$/i.test(w));
    return ((partes[0] || "")[0] || "") + ((partes.length > 1 ? partes[partes.length - 1] : "")[0] || "");
  };

  /* ---------- Peças ---------- */

  function avatar(id, tamanho, tipo) {
    const x = pessoa(id);
    const classe = `avatar avatar--${tamanho}${tipo === "orientacao" ? " avatar--orientacao" : ""}`;
    if (x.foto) {
      return `<span class="${classe}"><img src="imagens/pessoas/${x.foto}-96.webp" srcset="imagens/pessoas/${x.foto}-96.webp 1x, imagens/pessoas/${x.foto}-192.webp 2x" alt="" width="96" height="96" loading="lazy"></span>`;
    }
    return `<span class="${classe}" aria-hidden="true">${esc(iniciais(x.nome))}</span>`;
  }

  function papelOrientacao(x) {
    return x.papel || "Orientação";
  }

  /* Imagem 16:10 em 800 e 1440 px. Capa = a tela real do produto, na página dele (imagens/<capa>-*.webp);
     thumb = a arte do trabalho, nos cards (imagens/thumbs/<thumb>-*.webp) */
  function imagem16x10(base, sizes, alt) {
    return `<img src="${base}-800.webp" srcset="${base}-800.webp 800w, ${base}-1440.webp 1440w" sizes="${sizes}" width="800" height="500" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  }
  const capa = (p, sizes, alt) => imagem16x10(`imagens/${p.capa}`, sizes, alt);
  const thumb = (p, sizes) => imagem16x10(`imagens/thumbs/${p.thumb}`, sizes, "");

  /* Miniatura quadrada da thumb, da altura do título + quem pesquisou (imagens/thumbs/<thumb>-quadrada.webp) */
  function miniatura(p) {
    return `<img class="miniatura" src="imagens/thumbs/${p.thumb}-quadrada.webp" width="42" height="42" alt="" loading="lazy" decoding="async">`;
  }

  function estante() {
    const alturas = ["92%", "84%", "100%", "88%", "95%", "86%"];
    const livros = PTTS.map((p, i) => {
      const autor = pessoa(p.autoria).nome;
      /* cores.lombada, quando existir, troca só o fundo do livro (ver dados.js) */
      const estilo = `--h:${alturas[i % alturas.length]};--i:${i};--fundo:${p.cores.lombada || p.cores.fundo};--tinta-l:${p.cores.tinta};`;
      return `<a class="lombada" href="#/p/${p.id}" style="${estilo}" aria-label="${esc(p.titulo)}, de ${esc(autor)}">
        <span class="livro">
          <span class="livro__texto">
            <span class="livro__titulo">${esc(p.lombada || p.titulo)}</span>
            <span class="livro__autor">${esc(autor)}</span>
          </span>
          <img class="livro__marca" src="imagens/cruz.png" alt="" width="80" height="90">
        </span>
      </a>`;
    }).join("");
    const entra = !estanteJaEntrou && !reduzido ? " estante--entra" : "";
    estanteJaEntrou = true;
    return `<nav class="estante${entra}" aria-label="Atalho para cada produto">${livros}</nav>`;
  }

  function linhaPessoa(id, papel, tipo) {
    return `<span class="pessoa">${avatar(id, "p", tipo)}<span><span class="pessoa__nome">${esc(nomeComTitulo(pessoa(id)))}</span><span class="pessoa__papel">${esc(papel)}</span></span></span>`;
  }

  /* No card, a orientação não tem foto: vira uma linha de crédito embaixo da autoria */
  function linhaOrientacao(id) {
    const x = pessoa(id);
    return `<span class="card__orientacao"><span class="card__orientacao-papel">${esc(papelOrientacao(x))}</span><span class="card__orientacao-nome">${esc(nomeComTitulo(x))}</span></span>`;
  }

  function card(p) {
    return `<li>
      <a class="card" href="#/p/${p.id}" style="${corVars(p)}">
        <div class="card__capa">${thumb(p, "(min-width: 1264px) 584px, (min-width: 720px) 46vw, 100vw")}</div>
        <h3 class="card__titulo">${esc(p.titulo)}</h3>
        <p class="card__linha">${esc(p.linha)}</p>
        <span class="pessoas">
          ${linhaPessoa(p.autoria, "Autoria", "autoria")}
          ${linhaOrientacao(p.orientacao)}
        </span>
      </a>
    </li>`;
  }

  function orientadores() {
    const ids = [];
    PTTS.forEach((p) => { if (!ids.includes(p.orientacao)) ids.push(p.orientacao); });
    ids.sort((a, b) => (pessoa(a).provisorio ? 1 : 0) - (pessoa(b).provisorio ? 1 : 0) || pessoa(a).nome.localeCompare(pessoa(b).nome, "pt-BR"));

    return ids.map((id) => {
      const x = pessoa(id);
      const orientou = PTTS.filter((p) => p.orientacao === id);
      const estilo = corVars(orientou[0]);
      const produtos = orientou.map((p) => `<li><a class="orientador__produto" href="#/p/${p.id}">${miniatura(p)}<span><span class="orientador__titulo">${esc(p.titulo)}</span><span class="orientador__de">de ${esc(pessoa(p.autoria).nome)}</span></span></a></li>`).join("");
      const lattes = `<a class="link link--peq" href="${esc(x.lattes || "#")}"${x.lattes ? ' target="_blank" rel="noopener noreferrer"' : ""}>Currículo Lattes <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>`;
      /* A foto tem o tamanho da de quem pesquisou e fica só no topo, ao lado do nome;
         o resto do cartão usa a largura inteira */
      return `<li class="orientador" style="${estilo}">
        <div class="orientador__topo">
          ${avatar(id, "p", "orientacao")}
          <div>
            <h3 class="orientador__nome">${esc(nomeComTitulo(x))}</h3>
            <p class="orientador__papel">${esc(papelOrientacao(x))}</p>
          </div>
        </div>
        <p class="orientador__bio">${esc(x.bio || "Mini bio: formação, área de pesquisa e onde atua.")}</p>
        ${lattes}
        <p class="orientador__rotulo">Orientou</p>
        <ul class="orientador__produtos">${produtos}</ul>
      </li>`;
    }).join("");
  }

  /* ---------- Telas ---------- */

  function inicio() {
    return `
    <section class="abertura">
      <div class="container abertura__grade">
        <div>
          <p class="abertura__sobre">Mestrado Profissional em Saúde da Família</p>
          <h1 id="titulo-pagina" tabindex="-1">Da pesquisa para a UBS</h1>
          <p class="abertura__lead">Seis produtos técnico-tecnológicos da turma do PROFSAÚDE na UNIFESP. Cada um nasceu de uma pesquisa do mestrado e volta para a Atenção Primária como guia, ferramenta ou material de apoio, aberto a qualquer profissional.</p>
          <div class="abertura__acoes">
            <a class="botao" href="#/produtos">Ver os produtos <i class="fa-solid fa-arrow-down" aria-hidden="true"></i></a>
          </div>
        </div>
        ${estante()}
      </div>
    </section>

    <section class="produtos" id="produtos" aria-labelledby="titulo-produtos">
      <div class="container">
        <div class="secao__topo">
          <h2 class="secao__titulo" id="titulo-produtos">Os produtos</h2>
        </div>
        <ul class="cards">${PTTS.map(card).join("")}</ul>
      </div>
    </section>

    <section class="orientacao" id="orientacao" aria-labelledby="titulo-orientacao">
      <div class="container">
        <div class="secao__topo">
          <h2 class="secao__titulo" id="titulo-orientacao">Orientadores</h2>
          <p class="secao__texto">As pesquisas por trás de cada produto foram orientadas por docentes do PROFSAÚDE na UNIFESP.</p>
        </div>
        <ul class="orientadores">${orientadores()}</ul>
      </div>
    </section>

    <section class="sobre" id="sobre" aria-labelledby="titulo-sobre">
      <div class="container sobre__grade">
        <h2 class="secao__titulo" id="titulo-sobre">Sobre o PROFSAÚDE</h2>
        <div class="sobre__texto">
          <p>O PROFSAÚDE é o Mestrado Profissional em Saúde da Família, oferecido em rede nacional, com realização da ABRASCO, da Fiocruz e do Ministério da Saúde.</p>
          <p>No mestrado profissional, a pesquisa termina num produto técnico-tecnológico: algo que volta para o serviço e pode ser usado pelas equipes no dia a dia. Os produtos desta página são da turma do PROFSAÚDE na Universidade Federal de São Paulo.</p>
        </div>
      </div>
    </section>`;
  }

  function linhaFicha(rotulo, valor) {
    return `<div><dt>${esc(rotulo)}</dt><dd>${valor}</dd></div>`;
  }

  function fichaPessoa(id, tipo) {
    const x = pessoa(id);
    const detalhe = x.detalhe ? `<small>${esc(x.detalhe)}</small>` : "";
    const foto = tipo === "orientacao" ? "" : avatar(id, "m", tipo);
    return `<span class="ficha__pessoa">${foto}<span>${esc(nomeComTitulo(x))}${detalhe}</span></span>`;
  }

  function acoes(p) {
    /* quem pesquisou ainda está aprovando: nada para abrir ou baixar por enquanto */
    if (p.emAprovacao) {
      return `<div class="ptt__acoes"><span class="botao botao--aprovacao" role="status"><i class="fa-regular fa-clock" aria-hidden="true"></i>Em aprovação</span></div>`;
    }
    const botoes = p.acoes.map((a) => {
      /* todo botão de produto sai do hub: seta na diagonal e nova aba (o PDF mantém o ícone de baixar).
         O Font Awesome gratuito não tem a seta diagonal sozinha: é a mesma seta dos outros botões, girada */
      const icone = a.icone ? `<i class="fa-solid ${a.icone}" aria-hidden="true"></i>`
        : `<i class="fa-solid fa-arrow-right fa-rotate-by" style="--fa-rotate-angle: -45deg" aria-hidden="true"></i>`;
      const alvo = ' target="_blank" rel="noopener noreferrer"';
      return `<a class="botao${a.secundario ? " botao--sec" : ""}" href="${esc(a.url || "#")}"${a.url ? alvo : ' data-sem-endereco'}>${esc(a.rotulo)} ${icone}<span class="sr"> (abre em nova aba)</span></a>`;
    }).join("");
    return `<div class="ptt__acoes">${botoes}</div>`;
  }

  function vizinho(p, tipo) {
    const rotulo = tipo === "prox" ? "Próximo produto" : "Produto anterior";
    return `<a class="vizinho vizinho--${tipo}" href="#/p/${p.id}">
      <i class="vizinho__seta fa-solid fa-chevron-${tipo === "prox" ? "right" : "left"}" aria-hidden="true"></i>
      <span><span class="vizinho__rotulo">${rotulo}</span><span class="vizinho__titulo">${esc(p.titulo)}</span></span>
    </a>`;
  }

  function pagina(p) {
    const i = PTTS.indexOf(p);
    const ant = PTTS[(i - 1 + PTTS.length) % PTTS.length];
    const prox = PTTS[(i + 1) % PTTS.length];
    const orient = pessoa(p.orientacao);
    /* Título longo desce um tamanho no CSS, para não sobrar palavra sozinha na coluna */
    const longo = p.titulo.length > 28 ? " ptt--longo" : "";

    const dentro = `<section class="ptt__secao" aria-labelledby="t-dentro">
        <h2 id="t-dentro">${esc(p.dentroTitulo || "O que tem dentro")}</h2>
        <ul class="itens${p.dentroNumerado ? " itens--num" : ""}">${p.dentro.map((t) => `<li><span class="itens__marca" aria-hidden="true"></span><span>${esc(t)}</span></li>`).join("")}</ul>
      </section>`;

    /* endereço provisório (ainda na Vercel) leva o selo; o definitivo, não */
    const selo = p.enderecoProvisorio ? ` <span class="ficha__selo">Provisório</span>` : "";
    const endereco = p.endereco ? linhaFicha("Endereço", `<a href="${esc(p.acoes[0].url)}" target="_blank" rel="noopener noreferrer">${esc(p.endereco)}</a>${selo}`) : "";

    return `
    <article class="ptt${longo}" style="${corVars(p)}">
      <div class="container ptt__volta"><a href="#/produtos"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i>Todos os produtos</a></div>

      <header class="container ptt__topo">
        <div class="ptt__texto">
          <h1 id="titulo-pagina" tabindex="-1">${esc(p.titulo)}</h1>
          <p class="ptt__sub">${esc(p.subtitulo)}</p>
          ${acoes(p)}
        </div>
        <figure class="ptt__capa">
          <div class="janela">
            <div class="janela__img">${capa(p, "(min-width: 960px) 680px, 100vw", `Tela de abertura do ${p.titulo}`)}</div>
          </div>
        </figure>
      </header>

      <div class="container ptt__corpo">
        <div>
          <section class="ptt__secao" aria-labelledby="t-resumo">
            <h2 id="t-resumo">Resumo</h2>
            ${p.resumo.map((t) => `<p>${esc(t)}</p>`).join("")}
          </section>
          ${dentro}
        </div>
        <aside class="ficha" aria-label="Ficha do produto">
          <dl>
            ${linhaFicha("Autoria", fichaPessoa(p.autoria, "autoria"))}
            ${linhaFicha(papelOrientacao(orient), fichaPessoa(p.orientacao, "orientacao"))}
            ${linhaFicha("Formato", esc(p.formato))}
            ${linhaFicha("Para quem", esc(p.paraQuem))}
            ${endereco}
          </dl>
        </aside>
      </div>

      <nav class="container vizinhos" aria-label="Outros produtos">
        ${vizinho(ant, "ant")}
        ${vizinho(prox, "prox")}
      </nav>
    </article>`;
  }

  /* ---------- Rotas ---------- */

  const ALVOS = { "#/sobre": "sobre", "#/produtos": "produtos", "#produtos": "produtos", "#/orientacao": "orientacao" };

  function lerRota() {
    const h = decodeURIComponent(location.hash || "");
    const m = h.match(/^#\/p\/([\w-]+)/);
    if (m) {
      const p = PTTS.find((x) => x.id === m[1]);
      if (p) return { tipo: "ptt", p, chave: "ptt:" + p.id };
    }
    return { tipo: "inicio", alvo: ALVOS[h] || null, chave: "inicio" };
  }

  function rolarPara(alvo) {
    const el = alvo && document.getElementById(alvo);
    if (el) el.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: "auto" });
  }

  function marcarNav(rota) {
    document.querySelectorAll(".topo__nav a").forEach((a) => a.removeAttribute("aria-current"));
    const qual = rota.tipo !== "inicio" ? null : rota.alvo === "sobre" ? "sobre" : rota.alvo === "orientacao" ? "orientacao" : "inicio";
    if (qual) document.querySelector(`.topo__nav a[data-nav="${qual}"]`)?.setAttribute("aria-current", "page");
  }

  /* Troca de página em fade, como o fim da transição do livro: a página atual some até o papel
     e a nova aparece a partir dele. O topo fica; só some na volta de um produto para a estante,
     porque aí o papel vira a folha de rosto do livro que volta para a prateleira (estante3d.js). */
  const topo = document.querySelector(".topo");
  const rodapeEl = document.querySelector(".rodape");
  const SAI = 200, ENTRA = 340;
  let troca = 0;

  const sumir = (els) => Promise.all(els.map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SAI, easing: "ease-in", fill: "forwards" }).finished)).catch(() => {});
  const limparFade = (els) => els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  const aparecer = (els) => els.forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ENTRA, easing: "ease-out" }));

  function render() {
    const rota = lerRota();
    marcarNav(rota);

    if (atual && atual.chave === rota.chave) {
      rolarPara(rota.alvo);
      return;
    }
    const primeira = !atual;
    const anterior = atual;
    atual = rota;
    const minha = ++troca;

    /* o livro de um produto volta para a estante quando se sai dele para o topo da entrada
       ou para "Todos os produtos" (a lista fica logo abaixo da estante) */
    const volta = !primeira && anterior.tipo === "ptt" && rota.tipo === "inicio" && (!rota.alvo || rota.alvo === "produtos")
      && !!(window.Estante3D && window.Estante3D.podeVoltar && window.Estante3D.podeVoltar(anterior.p.id));
    /* durante a transição do livro, o canvas já cobre a tela e faz o fade sozinho */
    const livroNaTela = document.documentElement.classList.contains("estante3d--livro");

    const trocar = () => {
      main.innerHTML = `<div>${rota.tipo === "ptt" ? pagina(rota.p) : inicio()}</div>`;
      document.title = rota.tipo === "ptt" ? `${rota.p.titulo} · Produtos da turma PROFSAÚDE` : "Produtos da turma · PROFSAÚDE UNIFESP";
      /* na volta, quem rola é a estante: para onde ela estava, ou para o alvo se a volta não couber na tela */
      if (rota.alvo && !volta) requestAnimationFrame(() => rolarPara(rota.alvo));
      else window.scrollTo({ top: 0, behavior: "auto" });
      if (!primeira) document.getElementById("titulo-pagina")?.focus({ preventScroll: true });
      /* a estante em 3D (estante3d.js) se monta de novo a cada vez que a entrada aparece */
      document.dispatchEvent(new CustomEvent("hub:render", { detail: { tipo: rota.tipo, volta: volta ? anterior.p.id : null, alvo: rota.alvo } }));
    };

    if (primeira || reduzido || livroNaTela) { limparFade([main, rodapeEl, topo]); trocar(); return; }

    const saem = volta ? [main, rodapeEl, topo] : [main, rodapeEl];
    sumir(saem).then(() => {
      if (minha !== troca) return;
      trocar();
      limparFade(saem);
      if (!volta) aparecer([main, rodapeEl]);
    });
  }

  /* Tirar o livro da estante: o livro sai em direção a quem clicou e a página abre */
  main.addEventListener("click", (e) => {
    const semEndereco = e.target.closest("[data-sem-endereco]");
    if (semEndereco) { e.preventDefault(); return; }

    const lombada = e.target.closest(".lombada");
    /* com a estante em 3D, o clique é dela */
    if (!lombada || reduzido || e.metaKey || e.ctrlKey || e.shiftKey || lombada.closest(".estante--3d")) return;
    e.preventDefault();
    lombada.classList.add("lombada--saindo");
    lombada.closest(".estante")?.classList.add("estante--tirando");
    setTimeout(() => { location.hash = lombada.getAttribute("href"); }, 420);
  });

  function rodape() {
    const ul = document.getElementById("rodape-produtos");
    if (ul) ul.innerHTML = PTTS.map((p) => `<li><a href="#/p/${p.id}">${esc(p.titulo)}</a></li>`).join("");
  }

  window.addEventListener("hashchange", render);
  rodape();
  render();
})();
