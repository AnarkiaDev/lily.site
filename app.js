/* Lily — interações do site.
 * Sem bibliotecas. Tudo respeita "reduzir movimento" do sistema e pausa
 * quando a aba ou o elemento não estão visíveis. */
(function () {
  "use strict";

  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function quandoVisivel(el, aoEntrar, aoSair, margem) {
    if (!("IntersectionObserver" in window)) { aoEntrar(); return; }
    new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) aoEntrar(); else if (aoSair) aoSair();
      });
    }, { rootMargin: margem || "0px" }).observe(el);
  }

  /* ------------------------------------------------------------------ *
   * Seções aparecendo ao rolar
   * ------------------------------------------------------------------ */
  var revelar = document.querySelectorAll(".revelar");
  if (calmo || !("IntersectionObserver" in window)) {
    revelar.forEach(function (el) { el.classList.add("visivel"); });
  } else {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visivel"); obs.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    revelar.forEach(function (el) { obs.observe(el); });
  }

  /* ------------------------------------------------------------------ *
   * Frase que se digita sozinha no topo
   * ------------------------------------------------------------------ */
  var rotativo = document.querySelector(".rotativo");
  if (rotativo && !calmo) {
    var frases = JSON.parse(rotativo.dataset.frases);
    var indice = 0, letras = 0, apagando = false;
    rotativo.textContent = "";
    (function passo() {
      var frase = frases[indice];
      if (!apagando) {
        letras++;
        rotativo.textContent = frase.slice(0, letras);
        if (letras === frase.length) { apagando = true; return setTimeout(passo, 2200); }
        return setTimeout(passo, 55 + Math.random() * 45);
      }
      letras--;
      rotativo.textContent = frase.slice(0, letras);
      if (letras === 0) { apagando = false; indice = (indice + 1) % frases.length; return setTimeout(passo, 350); }
      setTimeout(passo, 28);
    })();
  }

  /* ------------------------------------------------------------------ *
   * Partículas no fundo do topo (rosa do Player, verde do Assistant)
   * ------------------------------------------------------------------ */
  var canvas = document.querySelector(".particulas");
  if (canvas && !calmo) {
    var ctx = canvas.getContext("2d");
    var cores = ["232,160,186", "61,220,132", "60,198,216", "240,163,94", "245,237,240"];
    var pontos = [], larg = 0, alt = 0, dpr = 1, rodando = false, mouse = { x: -999, y: -999 };

    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      larg = canvas.clientWidth; alt = canvas.clientHeight;
      canvas.width = larg * dpr; canvas.height = alt * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, larg * alt / 16000));
      pontos = [];
      for (var i = 0; i < n; i++) {
        pontos.push({
          x: Math.random() * larg, y: Math.random() * alt,
          vx: (Math.random() - .5) * .25, vy: -.1 - Math.random() * .3,
          r: .8 + Math.random() * 2.2, cor: cores[i % cores.length], fase: Math.random() * 6.28
        });
      }
    }

    function quadro(t) {
      if (!rodando) return;
      ctx.clearRect(0, 0, larg, alt);
      for (var i = 0; i < pontos.length; i++) {
        var p = pontos[i];
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 14000) { var f = (14000 - d2) / 14000 * .6; p.x += dx / 60 * f; p.y += dy / 60 * f; }
        p.x += p.vx; p.y += p.vy;
        if (p.y < -10) { p.y = alt + 10; p.x = Math.random() * larg; }
        if (p.x < -10) p.x = larg + 10; else if (p.x > larg + 10) p.x = -10;
        var brilho = .25 + .35 * (0.5 + 0.5 * Math.sin(t / 900 + p.fase));
        ctx.beginPath();
        ctx.fillStyle = "rgba(" + p.cor + "," + brilho.toFixed(3) + ")";
        ctx.arc(p.x, p.y, p.r, 0, 6.2832);
        ctx.fill();
      }
      // linhas finas entre pontos próximos
      ctx.lineWidth = 1;
      for (var a = 0; a < pontos.length; a++) {
        for (var b = a + 1; b < pontos.length; b++) {
          var ex = pontos[a].x - pontos[b].x, ey = pontos[a].y - pontos[b].y, dd = ex * ex + ey * ey;
          if (dd < 9000) {
            ctx.strokeStyle = "rgba(" + pontos[a].cor + "," + (0.12 * (1 - dd / 9000)).toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(pontos[a].x, pontos[a].y); ctx.lineTo(pontos[b].x, pontos[b].y); ctx.stroke();
          }
        }
      }
      requestAnimationFrame(quadro);
    }
    function ligar() { if (!rodando && !document.hidden) { rodando = true; requestAnimationFrame(quadro); } }
    function desligar() { rodando = false; }

    medir();
    window.addEventListener("resize", medir);
    canvas.parentElement.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    canvas.parentElement.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });
    document.addEventListener("visibilitychange", function () { document.hidden ? desligar() : ligar(); });
    quandoVisivel(canvas, ligar, desligar);
  }

  /* ------------------------------------------------------------------ *
   * Números contando
   * ------------------------------------------------------------------ */
  document.querySelectorAll("[data-contar]").forEach(function (el) {
    var alvo = +el.dataset.contar;
    if (calmo || alvo === 0) { el.textContent = alvo; return; }
    var feito = false;
    quandoVisivel(el, function () {
      if (feito) return; feito = true;
      var ini = performance.now(), dur = 1300;
      (function q(t) {
        var k = Math.min(1, (t - ini) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(alvo * e);
        if (k < 1) requestAnimationFrame(q);
      })(ini);
    });
  });

  /* ------------------------------------------------------------------ *
   * Inclinação leve das telas com o mouse
   * ------------------------------------------------------------------ */
  if (!calmo && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".inclinavel").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = "perspective(1100px) rotateY(" + (x * 5).toFixed(2) + "deg) rotateX(" + (-y * 5).toFixed(2) + "deg)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ------------------------------------------------------------------ *
   * Galeria de temas do Player (troca sozinha, com transição)
   * ------------------------------------------------------------------ */
  document.querySelectorAll("[data-galeria]").forEach(function (galeria) {
    var secao = galeria.closest(".app");
    var telas = galeria.querySelectorAll(".tela");
    var botoes = Array.prototype.slice.call(galeria.querySelectorAll("[data-img]"));
    var atual = 0, frente = 0, timer = null, automatico = !calmo;

    botoes.forEach(function (b) { var i = new Image(); i.src = b.dataset.img; });

    function mostrar(i) {
      atual = i;
      var b = botoes[i];
      botoes.forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
      var tras = 1 - frente;
      telas[tras].src = b.dataset.img;
      telas[tras].alt = "Lily Player com o tema " + b.dataset.nome;
      telas[tras].removeAttribute("aria-hidden");
      telas[frente].setAttribute("aria-hidden", "true");
      telas[frente].alt = "";
      telas[tras].classList.add("ativa"); telas[frente].classList.remove("ativa");
      frente = tras;
      secao.style.setProperty("--cor", getComputedStyle(b).getPropertyValue("--amostra").trim());
    }
    function agendar() {
      clearTimeout(timer);
      if (!automatico) return;
      galeria.classList.add("rodando");
      timer = setTimeout(function () { mostrar((atual + 1) % botoes.length); reiniciarBarra(); agendar(); }, 4500);
    }
    function reiniciarBarra() {
      botoes.forEach(function (x) { x.classList.remove("contando"); void x.offsetWidth; });
      if (automatico) botoes[atual].classList.add("contando");
    }
    botoes.forEach(function (b, i) {
      b.addEventListener("click", function () {
        automatico = false; galeria.classList.remove("rodando"); clearTimeout(timer);
        botoes.forEach(function (x) { x.classList.remove("contando"); });
        mostrar(i);
      });
    });
    quandoVisivel(galeria, function () { if (automatico) { reiniciarBarra(); agendar(); } },
                  function () { clearTimeout(timer); });
  });

  /* ------------------------------------------------------------------ *
   * Demo ao vivo do Terminal Assistant
   * (mesma pontuação de busca do main.py do app)
   * ------------------------------------------------------------------ */
  var demo = document.querySelector("[data-demo]");
  if (!demo) return;

  var PALETAS = {
    "Matrix": { fundo: "#070b09", painel: "#0c1410", destaque: "#3ddc84", borda: "#1a2e22", texto: "#c4e3cf", fraco: "#5c7f69", selecao: "#10241a" },
    "Bocchi": { fundo: "#2B1B24", painel: "#352129", destaque: "#E8A0BA", borda: "#4a2f3c", texto: "#F5EDF0", fraco: "#b78a9c", selecao: "#432a36" },
    "Hotline Miami": { fundo: "#1A0B2E", painel: "#221039", destaque: "#FF3DCB", borda: "#3a1d5a", texto: "#7ff6ff", fraco: "#9a6fc0", selecao: "#2e1450" },
    "DDLC": { fundo: "#fff4f7", painel: "#ffe6ee", destaque: "#b0306a", borda: "#f2c4d4", texto: "#3d1a40", fraco: "#9a6a8a", selecao: "#ffd6e4" },
    "LCD": { fundo: "#9bbc0f", painel: "#8bac0f", destaque: "#0F380F", borda: "#6f8f0f", texto: "#0F380F", fraco: "#306230", selecao: "#8bac0f" }
  };

  var entrada = demo.querySelector("input");
  var lista = demo.querySelector(".demo-lista");
  var contador = demo.querySelector(".demo-contador");
  var exemplo = demo.querySelector(".demo-exemplo code");
  var status = demo.querySelector(".demo-status");
  var abas = demo.querySelectorAll("[data-sistema]");
  var comandos = [], sistema = "linux", achados = [], selecionado = 0, timerStatus = null;

  /* Mesma busca do main.py do app (mantenha os dois iguais). */
  var VAZIAS = ("a o as os de do da dos das em no na nos nas e um uma para pra por com que como meu minha se").split(" ");
  var ENCERRAR = ["encerr", "fech", "kill", "finaliz"], EXTRAIR = ["extrai", "unzip", "descompact", "compress"],
      COMPACTAR = ["compact", "zip", "compress"], APAGAR = ["apag", "remov", "exclu", "delet", "rm"],
      DISCO = ["disco", "particao", "espaco", "armazen"], BAIXAR = ["baix", "download", "wget", "curl"],
      PROGRAMA = ["programa", "pacote", "app"];
  var SINONIMOS = {
    matar: ENCERRAR, fechar: ENCERRAR, finalizar: ENCERRAR, encerrar: ENCERRAR, parar: ENCERRAR,
    descompactar: EXTRAIR, extrair: EXTRAIR, dezipar: EXTRAIR, deszipar: EXTRAIR, unzip: EXTRAIR,
    compactar: COMPACTAR, zipar: COMPACTAR, comprimir: COMPACTAR,
    apagar: APAGAR, deletar: APAGAR, excluir: APAGAR, remover: APAGAR, del: APAGAR,
    disco: DISCO, hd: DISCO, ssd: DISCO, armazenamento: DISCO,
    espaco: ["espaco", "ocupa", "livre"], atualizar: ["atualiz", "upgrade", "update"],
    baixar: BAIXAR, download: BAIXAR, memoria: ["memoria", "ram"], ram: ["memoria", "ram"],
    internet: ["rede", "internet", "conex"],
    programa: PROGRAMA, programas: PROGRAMA, aplicativo: PROGRAMA, app: PROGRAMA, pacote: PROGRAMA,
    sistema: ["sistema", "pacote", "programa"], senha: ["senha", "chave", "key"],
    processo: ["processo", "programa", "tarefa"]
  };

  function normalizar(t) {
    return String(t || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  }
  function palavras(t) { return t.split(/[^0-9a-z]+/).filter(Boolean); }
  function radical(t) { return t.length < 5 ? t : t.slice(0, Math.max(4, t.length - 2)); }
  function comeca(lista, t) { for (var i = 0; i < lista.length; i++) if (lista[i].indexOf(t) === 0) return true; return false; }
  function algum(lista, f) { for (var i = 0; i < lista.length; i++) if (f(lista[i])) return true; return false; }

  function preparar(c) {
    var cmd = normalizar(c.comando), desc = normalizar(c.descricao);
    c._c = cmd; c._pc = palavras(cmd); c._d = desc; c._pd = palavras(desc);
    c._cat = normalizar(c.categoria); c._ex = normalizar(c.exemplo);
    c._dj = desc.replace(/[^0-9a-z]+/g, ""); c._cs = cmd.split(/\s+/).filter(Boolean).join(" ");
  }

  function notaDoTermo(t, c) {
    var pc = c._pc, pd = c._pd;
    if (c._c === t) return 120;
    if (pc[0] === t) return 100;
    if (c._c.indexOf(t) === 0) return 80;
    if (pc.indexOf(t) >= 0) return 60;
    if (comeca(pc, t)) return 45;
    if (c._c.indexOf(t) >= 0) return 30;
    if (pd.indexOf(t) >= 0) return 22;
    if (comeca(pd, t)) return 16;
    if (c._cat.indexOf(t) >= 0) return 12;
    if (c._d.indexOf(t) >= 0) return 8;
    if (c._ex.indexOf(t) >= 0) return 4;
    var notas = [0], r = radical(t);
    if (r !== t) {
      if (comeca(pc, r)) notas.push(20);
      else if (comeca(pd, r)) notas.push(10);
      else if (c._cat.indexOf(r) >= 0) notas.push(6);
    }
    var sin = SINONIMOS[t];
    if (sin) {
      var naDesc = algum(sin, function (s) { return comeca(pd, s); });
      var naCat = algum(sin, function (s) { return c._cat.indexOf(s) >= 0; });
      if (algum(sin, function (s) { return comeca(pc, s); })) notas.push(14 + (naCat ? 3 : 0));
      else if (naDesc) notas.push(naCat ? 11 : 9);
      else if (naCat) notas.push(7);
    }
    if (t.length >= 3 && c._dj.indexOf(t) >= 0) notas.push(6);
    return Math.max.apply(null, notas);
  }

  function pontuar(c, termos) {
    var acertos = 0, total = 0;
    for (var i = 0; i < termos.length; i++) {
      var n = notaDoTermo(termos[i], c);
      if (n) { total += n; if (VAZIAS.indexOf(termos[i]) < 0) acertos++; }
    }
    if (termos.join(" ") === c._cs) total += 200;
    return [acertos, total];
  }

  function buscar(base, texto) {
    var termos = normalizar(texto).split(/\s+/).filter(Boolean);
    if (!termos.length) return base.slice();
    var exige = algum(termos, function (t) { return VAZIAS.indexOf(t) < 0; });
    return base.map(function (c, i) { var p = pontuar(c, termos); return [p[0], p[1], i, c]; })
      .filter(function (x) { return x[0] > 0 || (!exige && x[1] > 0); })
      .sort(function (a, b) { return b[0] - a[0] || b[1] - a[1] || a[2] - b[2]; })
      .map(function (x) { return x[3]; });
  }

  function doSistema(s) {
    return comandos.filter(function (c) { return (c.sistema || "linux") === s; })
      .concat(comandos.filter(function (c) { return c.sistema === "ambos"; }));
  }

  function atualizar() {
    var base = doSistema(sistema);
    var termos = normalizar(entrada.value).split(/\s+/).filter(Boolean);
    achados = buscar(base, entrada.value);
    if (!termos.length) {
      // Sem busca: agrupado por categoria, como no app.
      var ordem = [], grupos = {};
      achados.forEach(function (c) {
        var g = c.categoria || "geral";
        if (!grupos[g]) { grupos[g] = []; ordem.push(g); }
        grupos[g].push(c);
      });
      achados = [].concat.apply([], ordem.map(function (g) { return grupos[g]; }));
    }
    contador.textContent = termos.length ? achados.length + " de " + base.length : "";
    selecionado = 0;
    desenhar(termos.length > 0);
  }

  function desenhar(buscando) {
    lista.textContent = "";
    if (!achados.length) {
      var vazio = document.createElement("li");
      vazio.className = "demo-vazio";
      vazio.textContent = "Nada encontrado. Tente “copiar”, “ip” ou “wifi”.";
      lista.appendChild(vazio);
      exemplo.textContent = "";
      return;
    }
    var grupoAtual = null;
    achados.slice(0, 60).forEach(function (c, i) {
      var grupo = buscando ? "melhores resultados" : (c.categoria || "geral");
      if (grupo !== grupoAtual) {
        grupoAtual = grupo;
        var cab = document.createElement("li");
        cab.className = "demo-grupo"; cab.setAttribute("aria-hidden", "true");
        cab.textContent = grupo;
        lista.appendChild(cab);
      }
      var li = document.createElement("li");
      li.className = "demo-item"; li.setAttribute("role", "option");
      li.dataset.i = i;
      var topo = document.createElement("div"); topo.className = "demo-linha";
      var cmd = document.createElement("code"); cmd.textContent = c.comando; topo.appendChild(cmd);
      if (buscando && c.categoria) {
        var selo = document.createElement("span"); selo.className = "demo-selo"; selo.textContent = c.categoria; topo.appendChild(selo);
      }
      var desc = document.createElement("span"); desc.className = "demo-desc"; desc.textContent = c.descricao;
      li.appendChild(topo); li.appendChild(desc);
      li.addEventListener("mouseenter", function () { selecionar(i, false); });
      li.addEventListener("click", function () { pararAutoDemo(); selecionar(i, false); copiar(c.comando); });
      lista.appendChild(li);
    });
    selecionar(0, true);
  }

  function selecionar(i, rolarTopo) {
    selecionado = Math.max(0, Math.min(i, Math.min(achados.length, 60) - 1));
    lista.querySelectorAll(".demo-item").forEach(function (li) {
      var ativo = +li.dataset.i === selecionado;
      li.classList.toggle("ativo", ativo);
      li.setAttribute("aria-selected", ativo ? "true" : "false");
      if (ativo && !rolarTopo) {
        var lt = li.offsetTop - lista.offsetTop, lb = lt + li.offsetHeight;
        if (lt < lista.scrollTop + 22) lista.scrollTop = lt - 22;
        else if (lb > lista.scrollTop + lista.clientHeight) lista.scrollTop = lb - lista.clientHeight;
      }
    });
    if (rolarTopo) lista.scrollTop = 0;
    var c = achados[selecionado];
    if (c) {
      var prompt = (sistema === "windows") ? "C:\\>" : "$";
      exemplo.textContent = prompt + " " + ((c.exemplo || "").trim() || c.comando);
    }
  }

  function mostrarStatus(texto) {
    status.textContent = texto; demo.classList.add("com-status");
    clearTimeout(timerStatus);
    timerStatus = setTimeout(function () { demo.classList.remove("com-status"); }, 2000);
  }
  function copiar(texto) {
    var ok = function () { mostrarStatus("✓ Copiado: " + texto); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(ok, ok); else ok();
  }

  function trocarSistema(s) {
    sistema = s;
    abas.forEach(function (a) { a.setAttribute("aria-selected", a.dataset.sistema === s ? "true" : "false"); });
    atualizar();
  }
  abas.forEach(function (a) {
    a.addEventListener("click", function () { pararAutoDemo(); trocarSistema(a.dataset.sistema); entrada.focus(); });
  });

  entrada.addEventListener("input", atualizar);
  entrada.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); selecionar(selecionado + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); selecionar(selecionado - 1); }
    else if (e.key === "Enter") { e.preventDefault(); if (achados[selecionado]) copiar(achados[selecionado].comando); }
    else if (e.key === "Escape") { entrada.value = ""; atualizar(); }
  });

  // Temas da demo
  var botoesTema = demo.parentElement.querySelectorAll("[data-tema]");
  function aplicarTema(nome) {
    var p = PALETAS[nome];
    Object.keys(p).forEach(function (k) { demo.style.setProperty("--d-" + k, p[k]); });
    botoesTema.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tema === nome ? "true" : "false"); });
    demo.closest(".app").style.setProperty("--cor", nome === "LCD" ? "#9bbc0f" : p.destaque);
  }
  botoesTema.forEach(function (b) { b.addEventListener("click", function () { aplicarTema(b.dataset.tema); }); });
  aplicarTema("Matrix");

  // Digitação automática até a pessoa mexer
  var autoDemo = !calmo, timerAuto = null;
  var roteiro = [["linux", "copiar arquivo"], ["windows", "ip"], ["linux", "matar processo"], ["windows", "senha do wifi"], ["linux", "espaço em disco"], ["windows", "apagar pasta"]];
  function pararAutoDemo() { autoDemo = false; clearTimeout(timerAuto); demo.classList.remove("digitando"); }
  function rodarRoteiro(k) {
    if (!autoDemo) return;
    var passo = roteiro[k % roteiro.length], texto = passo[1], n = 0;
    trocarSistema(passo[0]);
    entrada.value = ""; atualizar();
    demo.classList.add("digitando");
    (function letra() {
      if (!autoDemo) return;
      n++; entrada.value = texto.slice(0, n); atualizar();
      if (n < texto.length) { timerAuto = setTimeout(letra, 90 + Math.random() * 70); return; }
      demo.classList.remove("digitando");
      timerAuto = setTimeout(function () {
        if (!autoDemo) return;
        selecionar(1);
        timerAuto = setTimeout(function () { rodarRoteiro(k + 1); }, 1800);
      }, 1400);
    })();
  }
  ["pointerdown", "keydown", "focusin", "wheel", "touchstart"].forEach(function (ev) {
    demo.addEventListener(ev, pararAutoDemo, { passive: true });
  });

  fetch("dados/comandos.json").then(function (r) { return r.json(); }).then(function (dados) {
    comandos = dados; comandos.forEach(preparar);
    abas.forEach(function (a) { a.querySelector("span").textContent = doSistema(a.dataset.sistema).length; });
    atualizar();
    if (autoDemo) {
      var comecou = false;
      quandoVisivel(demo, function () {
        if (autoDemo && !comecou) { comecou = true; timerAuto = setTimeout(function () { rodarRoteiro(0); }, 700); }
      });
    }
  }).catch(function () {
    lista.innerHTML = "";
    var li = document.createElement("li"); li.className = "demo-vazio";
    li.textContent = "Não foi possível carregar a lista de comandos.";
    lista.appendChild(li);
  });
})();

/* ====================================================================== *
 * Demo ao vivo do Lily Cleaner
 * Réplica do app com dados de exemplo: nada é apagado de verdade.
 * Se usa sozinha (marca, limpa, mostra o "antes e depois") até a pessoa
 * mexer; depois disso fica nas mãos dela.
 * ====================================================================== */
(function () {
  var raiz = document.querySelector("[data-limpa]");
  if (!raiz) return;
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var GB = 1e9, MB = 1e6, KB = 1e3;
  var TOTAL = 312.6 * GB, LIVRE_INICIAL = 118.4 * GB;

  function itensIniciais() {
    return {
      limpeza: [
        { g: "Lixeira", n: "Lixeira da pasta pessoal", d: "48 itens · ~/.local/share/Trash", t: 2.1 * GB, m: true },
        { g: "Cache dos programas", n: "Firefox", d: "~/.cache/mozilla", t: 812 * MB, m: true },
        { g: "Cache dos programas", n: "Navegadores do Playwright", d: "baixa de novo quando precisar", t: 687 * MB, m: false },
        { g: "Cache dos programas", n: "pip (Python)", d: "~/.cache/pip", t: 340 * MB, m: true },
        { g: "Cache dos programas", n: "Miniaturas de imagens", d: "~/.cache/thumbnails", t: 96 * MB, m: true },
        { g: "Pacotes órfãos", n: "libllvm17", d: "nenhum programa usa mais", t: 118 * MB, m: true },
        { g: "Sistema", n: "Registros antigos do sistema", d: "mantém os 100 MB mais recentes", t: 380 * MB, m: true },
        { g: "Versões antigas do Snap", n: "firefox (versão antiga)", d: "a versão em uso continua instalada", t: 262 * MB, m: true }
      ],
      programas: [
        { n: "scenebuilder", d: "Scene Builder", u: "sem uso desde a instalação", nunca: true, t: 211 * MB, m: false },
        { n: "cowsay", d: "vaca que fala no terminal", u: "sem uso desde a instalação", nunca: true, t: 93 * KB, m: false },
        { n: "Kdenlive", d: "editor de vídeo · Flatpak", u: "há 5 meses", t: 410 * MB, m: false },
        { n: "cmake", d: "sistema de build", u: "há 3 meses", t: 37 * MB, m: false },
        { n: "wine", d: "roda programas do Windows", u: "há 1 mês", t: 136 * KB, m: false },
        { n: "geany", d: "editor de código", u: "há 20 dias", t: 3.9 * MB, m: false },
        { n: "gimp", d: "editor de imagens", u: "ontem", t: 98 * MB, m: false },
        { n: "git", d: "controle de versão", u: "hoje", t: 22 * MB, m: false }
      ]
    };
  }

  var dados = itensIniciais(), aba = "limpeza", livre = LIVRE_INICIAL, ocupado = false, geracao = 0;
  var lista = raiz.querySelector(".limpa-lista");
  var tudo = raiz.querySelector(".limpa-tudo input");
  var resumo = raiz.querySelector(".limpa-resumo");
  var botao = raiz.querySelector(".limpa-rodape .limpa-botao");
  var status = raiz.querySelector(".limpa-status");
  var banner = raiz.querySelector(".limpa-banner");
  var livreTxt = raiz.querySelector(".limpa-livre");
  var depoisTxt = raiz.querySelector(".limpa-depois");
  var usado = raiz.querySelector(".limpa-usado");
  var ganho = raiz.querySelector(".limpa-ganho");
  var confirmar = raiz.querySelector(".limpa-confirmar");
  var abas = raiz.querySelectorAll("[data-aba]");

  function tamanho(n, preciso) {
    var u = ["B", "KB", "MB", "GB", "TB"], i = 0;
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    if (i === 0) return Math.round(n) + " B";
    return n.toFixed(preciso || n < 100 ? 1 : 0).replace(".", ",") + " " + u[i];
  }
  function marcados() { return dados[aba].filter(function (i) { return i.m; }); }
  function soma(l) { return l.reduce(function (s, i) { return s + i.t; }, 0); }

  function desenharDisco() {
    var g = soma(marcados());
    usado.style.width = (100 * (TOTAL - livre) / TOTAL) + "%";
    ganho.style.left = (100 * (TOTAL - livre - g) / TOTAL) + "%";
    ganho.style.width = (100 * g / TOTAL) + "%";
    livreTxt.textContent = tamanho(livre, true) + " livres de " + tamanho(TOTAL);
    depoisTxt.textContent = g > 0 ? "→ " + tamanho(livre + g, true) + " livres depois (+" + tamanho(g) + ")" : "";
  }

  function desenhar() {
    lista.innerHTML = "";
    var itens = dados[aba];
    if (!itens.length) {
      var v = document.createElement("li"); v.className = "limpa-vazio";
      v.textContent = "Tudo limpo por aqui. ✓"; lista.appendChild(v);
    }
    var grupoAtual = null;
    itens.forEach(function (item) {
      if (aba === "limpeza" && item.g !== grupoAtual) {
        grupoAtual = item.g;
        var cab = document.createElement("li"); cab.className = "limpa-grupo";
        var doGrupo = itens.filter(function (x) { return x.g === item.g; });
        cab.innerHTML = "<span></span><span></span>";
        cab.firstChild.textContent = item.g; cab.lastChild.textContent = tamanho(soma(doGrupo));
        lista.appendChild(cab);
      }
      var li = document.createElement("li");
      li.className = "limpa-item" + (aba === "programas" ? " limpa-programa" : "");
      var caixa = document.createElement("input"); caixa.type = "checkbox"; caixa.checked = item.m;
      caixa.setAttribute("aria-label", item.n);
      var texto = document.createElement("span");
      texto.textContent = item.n;
      var sub = document.createElement("small");
      if (aba === "programas") {
        sub.textContent = item.d + " · ";
        var uso = document.createElement("span");
        uso.className = "limpa-uso" + (item.nunca ? " nunca" : ""); uso.textContent = item.u;
        sub.appendChild(uso);
      } else sub.textContent = item.d;
      texto.appendChild(sub);
      var t = document.createElement("b"); t.textContent = tamanho(item.t);
      li.appendChild(caixa); li.appendChild(texto); li.appendChild(t);
      li.addEventListener("click", function (e) {
        if (ocupado) { e.preventDefault(); return; }
        if (e.target !== caixa) caixa.checked = !caixa.checked;
        item.m = caixa.checked; atualizar();
      });
      item.el = li; item.caixa = caixa;
      lista.appendChild(li);
    });
    atualizar();
  }

  function atualizar() {
    var itens = dados[aba], m = marcados(), g = soma(m);
    tudo.checked = itens.length > 0 && m.length === itens.length;
    tudo.indeterminate = m.length > 0 && m.length < itens.length;
    tudo.disabled = !itens.length;
    if (aba === "limpeza") {
      resumo.textContent = itens.length ? m.length + " de " + itens.length + (itens.length === 1 ? " item · " : " itens · ") + tamanho(g) : "";
      botao.textContent = m.length ? "Limpar " + tamanho(g) + " agora" : "Limpar agora";
    } else {
      resumo.textContent = m.length + " de " + itens.length + " programas";
      botao.textContent = m.length ? "Desinstalar " + m.length + " programa" + (m.length > 1 ? "s" : "") + " · " + tamanho(g) : "Desinstalar selecionados";
    }
    botao.disabled = !m.length || ocupado;
    desenharDisco();
  }

  function trocarAba(nova) {
    aba = nova;
    abas.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.aba === nova ? "true" : "false"); });
    desenhar();
  }

  function abrirConfirmacao() {
    var m = marcados();
    confirmar.querySelector(".limpa-dialogo-titulo").textContent =
      aba === "limpeza" ? "Limpar estes itens?" : "Desinstalar estes programas?";
    var ul = confirmar.querySelector("ul"); ul.innerHTML = "";
    m.forEach(function (i) { var li = document.createElement("li"); li.textContent = "• " + i.n + "  (" + tamanho(i.t) + ")"; ul.appendChild(li); });
    var aviso = "Espaço liberado: " + tamanho(soma(m)) + ".";
    if (m.some(function (i) { return i.g === "Lixeira"; })) aviso += " Os arquivos da lixeira não poderão ser recuperados.";
    if (aba === "programas") aviso += " Antes, o apt simula a remoção: se algo essencial do sistema fosse junto, o Cleaner não deixaria.";
    confirmar.querySelector("p").textContent = aviso;
    confirmar.querySelector("[data-confirmar]").textContent = aba === "limpeza" ? "Limpar agora" : "Desinstalar";
    confirmar.hidden = false;
  }

  function limpar(fim) {
    confirmar.hidden = true;
    ocupado = true;
    var m = marcados(), g = soma(m), antes = livre, minha = geracao;
    var passos = aba === "limpeza"
      ? ["Esvaziando a lixeira…", "Apagando o cache…", "Esperando a senha de administrador…", "Removendo pacotes órfãos…"]
      : ["Conferindo com o apt o que sairia junto…", "Esperando a senha de administrador…", "Desinstalando…"];
    atualizar();
    var k = 0;
    (function passo() {
      if (minha !== geracao) return;  // a demo recomeçou no meio
      if (k < passos.length) { status.textContent = passos[k++]; setTimeout(passo, 650); return; }
      status.textContent = "";
      m.forEach(function (i) { if (i.el) i.el.classList.add("saindo"); });
      setTimeout(function () {
        if (minha !== geracao) return;
        dados[aba] = dados[aba].filter(function (i) { return !i.m; });
        livre += g; ocupado = false;
        desenhar();
        banner.textContent = "Pronto! Liberou " + tamanho(g) + ". Disco do sistema: " +
          tamanho(antes, true) + " → " + tamanho(livre, true) + " livres";
        banner.classList.remove("mostrar"); void banner.offsetWidth; banner.classList.add("mostrar");
        if (fim) fim();
      }, 450);
    })();
  }

  function recomecar() {
    geracao++;
    dados = itensIniciais(); livre = LIVRE_INICIAL; ocupado = false;
    banner.classList.remove("mostrar"); confirmar.hidden = true; status.textContent = "";
    trocarAba("limpeza");
  }

  // Controles da pessoa
  tudo.addEventListener("change", function () {
    var todos = dados[aba].every(function (i) { return i.m; });
    dados[aba].forEach(function (i) { i.m = !todos; if (i.caixa) i.caixa.checked = !todos; });
    atualizar();
  });
  botao.addEventListener("click", function () { if (!ocupado && marcados().length) abrirConfirmacao(); });
  confirmar.querySelector("[data-cancelar]").addEventListener("click", function () { confirmar.hidden = true; });
  confirmar.querySelector("[data-confirmar]").addEventListener("click", function () { limpar(); });
  abas.forEach(function (b) { b.addEventListener("click", function () { if (!ocupado) trocarAba(b.dataset.aba); }); });

  // Claro / Escuro
  var botoesModo = raiz.closest(".vitrine").querySelectorAll("[data-modo]");
  botoesModo.forEach(function (b) {
    b.addEventListener("click", function () {
      raiz.classList.toggle("claro", b.dataset.modo === "claro");
      botoesModo.forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
    });
  });

  trocarAba("limpeza");

  // Roteiro automático: para assim que a pessoa mexer.
  if (calmo || !("IntersectionObserver" in window)) return;
  var auto = true, timer = null, rodando = false;
  function esperar(ms, f) { timer = setTimeout(function () { if (auto) f(); }, ms); }
  function parar() { auto = false; clearTimeout(timer); raiz.querySelectorAll(".apertado").forEach(function (b) { b.classList.remove("apertado"); }); }
  function apertar(b, f) { b.classList.add("apertado"); esperar(180, function () { b.classList.remove("apertado"); f(); }); }

  function roteiro() {
    recomecar();
    // começa desmarcado e vai marcando, para a barra "depois" crescer
    dados.limpeza.forEach(function (i) { i.alvo = i.m; i.m = false; });
    desenhar();
    var fila = dados.limpeza.filter(function (i) { return i.alvo; }), k = 0;
    esperar(900, function marca() {
      if (k < fila.length) { fila[k].m = true; fila[k].caixa.checked = true; k++; atualizar(); esperar(380, marca); return; }
      esperar(900, function () {
        apertar(botao, function () {
          abrirConfirmacao();
          esperar(1900, function () {
            apertar(confirmar.querySelector("[data-confirmar]"), function () {
              limpar(function () {
                esperar(2600, function () {
                  trocarAba("programas");
                  var progs = dados.programas, j = 0;
                  esperar(1100, function marcaProg() {
                    if (j < 2) { progs[j].m = true; progs[j].caixa.checked = true; j++; atualizar(); esperar(700, marcaProg); return; }
                    esperar(2600, roteiro);
                  });
                });
              });
            });
          });
        });
      });
    });
  }

  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) {
    raiz.addEventListener(ev, function () {
      if (!auto) return;
      parar();
      if (ocupado) return;
      confirmar.hidden = true;
    }, { passive: true, capture: true });
  });

  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting && auto && !rodando) { rodando = true; esperar(600, roteiro); }
      else if (!e.isIntersecting && rodando) { clearTimeout(timer); rodando = false; }
    });
  }, { threshold: .35 });
  obs.observe(raiz);
})();


/* ====================================================================== *
 * Demo do Lily Vinyl: arrumar a pasta e a estante com a vitrola.
 * Artistas, álbuns e capas são inventados; nada aqui toca som de verdade.
 * ====================================================================== */
(function () {
  var raiz = document.querySelector("[data-vinil]");
  if (!raiz) return;
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var ALBUNS = [
    { t: "Noites de Neon", a: "Aurora Lenta", ano: 2023, c1: "#ff5fa2", c2: "#3b1e6e", f: "sol", faixas: ["Noites de Neon", "Avenida", "Cinco da Manhã"] },
    { t: "Verão de Papel", a: "Os Ventiladores", ano: 2019, c1: "#ffd36b", c2: "#ff7a45", f: "listras", faixas: ["Verão de Papel", "Picolé", "Praia Deserta"] },
    { t: "Órbita", a: "DJ Cometa", ano: 2024, c1: "#3ad1ff", c2: "#0b1d4a", f: "orbita", faixas: ["Órbita", "Gravidade Zero", "Poeira de Estrela"] },
    { t: "Farol", a: "Maré Alta", ano: 2021, c1: "#64e0b5", c2: "#0d4a52", f: "onda", faixas: ["Farol", "Ressaca", "Barco a Vela"] },
    { t: "Cartas ao Mar", a: "Luna Vega", ano: 2022, c1: "#c7a6ff", c2: "#2d2350", f: "lua", faixas: ["Cartas ao Mar", "Maré Vazia", "Até Amanhã"] },
    { t: "Fita Cassete", a: "Banda Garagem", ano: 2018, c1: "#f0a35e", c2: "#5a2a14", f: "fita", faixas: ["Fita Cassete", "Garagem", "Último Ensaio"] }
  ];
  // sit: achei (verde, marcada) · olhar (amarela, desmarcada) · ja (já está certa)
  function musicasIniciais() {
    return [
      { agora: "03_aurora lenta - noites de neon (official video).mp3", fica: "Aurora Lenta - Noites de Neon.mp3", sit: "achei", txt: "✓ Achei", al: 0 },
      { agora: "verao de papel.mp3", fica: "Os Ventiladores - Verão de Papel.mp3", sit: "olhar", txt: "⚠ Conferir", al: 1 },
      { agora: "dj cometa-ORBITA_(prod. lunar).mp3", fica: "DJ Cometa - Órbita.mp3", sit: "achei", txt: "✓ Achei", al: 2 },
      { agora: "Maré Alta - Farol.mp3", fica: "Maré Alta - Farol.mp3", sit: "ja", txt: "✓ Já arrumada", al: 3 },
      { agora: "luna vega - cartas ao mar (ao vivo no quarto).mp3", fica: "Luna Vega - Cartas ao Mar.mp3", sit: "olhar", txt: "🎬 Achei em vídeo", al: 4 },
      { agora: "Banda Garagem - Fita Cassete (1).mp3", fica: "Banda Garagem - Fita Cassete.mp3", sit: "achei", txt: "✓ Achei", al: 5 }
    ];
  }

  var lista = raiz.querySelector(".vinil-lista");
  var statusTxt = raiz.querySelector(".vinil-status-texto");
  var girando = raiz.querySelector(".vinil-girando");
  var bArrumar = raiz.querySelector("[data-arrumar]");
  var bDesfazer = raiz.querySelector("[data-desfazer]");
  var estante = raiz.querySelector(".vinil-estante");
  var toca = raiz.querySelector(".vinil-toca");
  var disco = raiz.querySelector(".vinil-disco.grande");
  var rotulo = raiz.querySelector(".vinil-rotulo");
  var braco = raiz.querySelector(".vinil-braco");
  var plinto = raiz.querySelector(".vinil-plinto");
  var faixasEl = raiz.querySelector(".vinil-faixas");
  var previaTxt = raiz.querySelector(".vinil-previa-texto");
  var previaBarra = raiz.querySelector(".vinil-previa-barra i");

  var musicas = [], procurando = false, timerBusca = null, geracao = 0;

  function capa(al, extra) {
    var a = ALBUNS[al], el = document.createElement("div");
    el.className = "vinil-capa capa-" + a.f + (extra ? " " + extra : "");
    el.style.setProperty("--c1", a.c1); el.style.setProperty("--c2", a.c2);
    return el;
  }

  /* ------------------------------ aba Arrumar ------------------------------ */
  function desenharLista() {
    lista.textContent = "";
    musicas.forEach(function (m) {
      var li = document.createElement("li");
      li.className = "vinil-item";
      var caixa = document.createElement("input");
      caixa.type = "checkbox"; caixa.setAttribute("aria-label", "Arrumar " + m.agora);
      caixa.addEventListener("change", function () { m.marcada = caixa.checked; atualizar(); });
      var nomes = document.createElement("div"); nomes.className = "vinil-nomes";
      var agora = document.createElement("span"); agora.textContent = m.agora; agora.title = m.agora;
      var fica = document.createElement("b");
      var sit = document.createElement("span"); sit.className = "vinil-sit";
      nomes.append(agora, fica);
      var vazia = document.createElement("div"); vazia.className = "vinil-capa vazia"; vazia.textContent = "♪";
      li.append(caixa, vazia, nomes, sit);
      m.el = { li: li, caixa: caixa, fica: fica, sit: sit, capa: vazia, agora: agora };
      lista.appendChild(li);
      pintar(m);
    });
  }

  function pintar(m) {
    var e = m.el;
    e.li.className = "vinil-item" + (m.achada && m.sit === "olhar" && !m.feita ? " amarela" : "") + (m.feita ? " feito" : "");
    if (!m.achada) {
      e.sit.textContent = "Procurando…"; e.sit.className = "vinil-sit";
      e.fica.textContent = "…"; e.caixa.disabled = true; return;
    }
    if (e.capa.classList.contains("vazia")) {
      var nova = capa(m.al); e.capa.replaceWith(nova); e.capa = nova;
    }
    e.fica.textContent = m.fica; e.fica.title = m.fica;
    if (m.feita) { e.sit.textContent = "✓ Arrumada"; e.sit.className = "vinil-sit achei"; e.caixa.disabled = true; e.caixa.checked = false; return; }
    e.sit.textContent = m.txt;
    e.sit.className = "vinil-sit " + (m.sit === "achei" ? "achei" : m.sit === "olhar" ? "olhar" : "");
    e.caixa.disabled = m.sit === "ja";
    e.caixa.checked = !!m.marcada;
  }

  function marcadas() { return musicas.filter(function (m) { return m.marcada && !m.feita && m.sit !== "ja"; }); }

  function atualizar() {
    var n = marcadas().length;
    bArrumar.textContent = n ? "Arrumar " + n + " música" + (n > 1 ? "s" : "") : "Arrumar agora";
    bArrumar.disabled = procurando || !n;
    bDesfazer.disabled = procurando || !musicas.some(function (m) { return m.feita; });
  }

  function procurar() {
    var g = ++geracao;
    clearTimeout(timerBusca);
    musicas = musicasIniciais();
    procurando = true;
    girando.classList.add("ativo");
    desenharLista();
    var k = 0;
    (function proxima() {
      if (g !== geracao) return;
      if (k < musicas.length) {
        statusTxt.textContent = "Procurando " + (k + 1) + " de " + musicas.length + ": " + musicas[k].agora;
        timerBusca = setTimeout(function () {
          if (g !== geracao) return;
          var m = musicas[k];
          m.achada = true; m.marcada = m.sit === "achei";
          pintar(m);
          m.el.li.classList.add("surgiu");
          k++; atualizar(); proxima();
        }, calmo ? 0 : 420);
        return;
      }
      procurando = false;
      girando.classList.remove("ativo");
      resumo();
      atualizar();
    })();
  }

  function resumo() {
    var pra = musicas.filter(function (m) { return m.sit === "achei" && !m.feita; }).length;
    var certas = musicas.filter(function (m) { return m.sit === "ja" || m.feita; }).length;
    var olhar = musicas.filter(function (m) { return m.sit === "olhar" && !m.feita; }).length;
    var partes = [];
    if (pra) partes.push(pra + " pra arrumar");
    if (certas) partes.push(certas + (certas > 1 ? " já estão certas" : " já está certa"));
    if (olhar) partes.push(olhar + " pra você olhar");
    statusTxt.textContent = "Pronto! " + musicas.length + " músicas: " + partes.join(", ") + ".";
  }

  function arrumar() {
    var feitas = marcadas();
    if (!feitas.length) return;
    feitas.forEach(function (m, i) {
      setTimeout(function () { m.feita = true; m.marcada = false; pintar(m); atualizar(); }, calmo ? 0 : i * 160);
    });
    setTimeout(function () {
      statusTxt.textContent = feitas.length + " música" + (feitas.length > 1 ? "s arrumadas" : " arrumada") + ". Nada foi apagado; dá pra desfazer.";
      atualizar();
    }, calmo ? 0 : feitas.length * 160 + 100);
  }

  function desfazer() {
    musicas.forEach(function (m) { if (m.feita) { m.feita = false; m.marcada = m.sit === "achei"; pintar(m); } });
    statusTxt.textContent = "Desfeito: os arquivos voltaram como estavam.";
    atualizar();
  }

  bArrumar.addEventListener("click", arrumar);
  bDesfazer.addEventListener("click", desfazer);

  /* ------------------------------ abas e tema ------------------------------ */
  var abas = raiz.querySelectorAll("[data-aba]");
  function trocarAba(nome) {
    abas.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.aba === nome ? "true" : "false"); });
    raiz.querySelectorAll("[data-painel]").forEach(function (p) { p.hidden = p.dataset.painel !== nome; });
    if (nome !== "biblioteca") fecharVitrola();
  }
  abas.forEach(function (b) { b.addEventListener("click", function () { trocarAba(b.dataset.aba); }); });

  var figura = raiz.closest("figure");
  var modos = figura ? figura.querySelectorAll("[data-modo]") : [];
  modos.forEach(function (b) {
    b.addEventListener("click", function () {
      modos.forEach(function (o) { o.setAttribute("aria-selected", o === b ? "true" : "false"); });
      raiz.classList.toggle("claro", b.dataset.modo === "claro");
    });
  });

  /* ------------------------------ estante ------------------------------ */
  var albunsEl = [];
  [ [0, 1, 2], [3, 4, 5] ].forEach(function (linha) {
    var prat = document.createElement("div"); prat.className = "vinil-prateleira";
    linha.forEach(function (i) {
      var a = ALBUNS[i];
      var b = document.createElement("button");
      b.type = "button"; b.className = "vinil-album";
      b.setAttribute("aria-label", a.t + ", de " + a.a + ": abrir na vitrola");
      var d = document.createElement("div"); d.className = "vinil-disco";
      d.style.setProperty("--c1", a.c1); d.style.setProperty("--c2", a.c2);
      var legenda = document.createElement("small");
      var titulo = document.createElement("b"); titulo.textContent = a.t;
      legenda.append(titulo, document.createTextNode(a.a));
      b.append(d, capa(i), legenda);
      b.addEventListener("click", function () { abrirVitrola(i); });
      albunsEl.push(b);
      prat.appendChild(b);
    });
    estante.appendChild(prat);
  });

  /* ------------------------------ vitrola ------------------------------ */
  var PREVIA = 20, albumAtual = -1, faixa = 0, pos = 0, tocando = false, timerToca = null;

  function medirBraco() {
    // o braço vai do pino (canto de cima) até perto do centro do disco
    braco.style.setProperty("--braco", Math.round(plinto.clientWidth * 0.62) + "px");
  }
  function mostrarPosicao() {
    var s = Math.floor(pos);
    previaTxt.textContent = (tocando ? "▶ " : "❚❚ ") + "Prévia · 0:" + String(s).padStart(2, "0") + " / 0:20";
    previaBarra.style.width = (pos / PREVIA * 100) + "%";
    // descansando: 0°; no disco: de 22° (borda) a 34° (perto do rótulo)
    var ang = tocando || pos > 0 ? 22 + 12 * (pos / PREVIA) : 0;
    braco.style.setProperty("--angulo", ang + "deg");
    disco.classList.toggle("gira", tocando);
  }
  function tocar() {
    clearInterval(timerToca);
    tocando = true; mostrarPosicao();
    timerToca = setInterval(function () {
      pos += 0.25;
      if (pos >= PREVIA) { pos = 0; tocando = false; clearInterval(timerToca); }
      mostrarPosicao();
    }, 250);
  }
  function pausar() { tocando = false; clearInterval(timerToca); mostrarPosicao(); }
  function escolherFaixa(i) {
    faixa = i; pos = 0;
    faixasEl.querySelectorAll("li").forEach(function (li, k) { li.classList.toggle("atual", k === i); });
    tocar();
  }
  function abrirVitrola(i) {
    albumAtual = i;
    var a = ALBUNS[i];
    rotulo.textContent = "";
    rotulo.appendChild(capa(i)).style.cssText += ";position:absolute;inset:0";
    raiz.querySelector(".vinil-info .vinil-album").textContent = a.t;
    raiz.querySelector(".vinil-artista").textContent = a.a + " · " + a.ano;
    faixasEl.textContent = "";
    a.faixas.forEach(function (nome, k) {
      var li = document.createElement("li"); li.textContent = nome;
      li.addEventListener("click", function () { escolherFaixa(k); });
      faixasEl.appendChild(li);
    });
    estante.hidden = true;
    toca.hidden = false;
    medirBraco();
    pos = 0; tocando = false; mostrarPosicao();
    setTimeout(function () { if (albumAtual === i) escolherFaixa(0); }, calmo ? 0 : 450);
  }
  function fecharVitrola() {
    pausar(); pos = 0; albumAtual = -1;
    if (!toca.hidden) mostrarPosicao();
    toca.hidden = true;
    estante.hidden = false;
  }
  plinto.addEventListener("click", function () { if (tocando) pausar(); else tocar(); });
  raiz.querySelector(".vinil-voltar").addEventListener("click", fecharVitrola);
  window.addEventListener("resize", function () { if (!toca.hidden) medirBraco(); });

  procurar();

  /* ------------------------------ roteiro automático ------------------------------ */
  // Mostra tudo sozinho e para assim que a pessoa mexer.
  if (calmo || !("IntersectionObserver" in window)) return;
  var auto = true, timer = null, rodando = false;
  function esperar(ms, f) { timer = setTimeout(function () { if (auto) f(); }, ms); }
  function apertar(b, f) { b.classList.add("apertado"); esperar(180, function () { b.classList.remove("apertado"); f(); }); }
  function parar() {
    auto = false; clearTimeout(timer);
    albunsEl.forEach(function (b) { b.classList.remove("foco"); });
    raiz.querySelectorAll(".apertado").forEach(function (b) { b.classList.remove("apertado"); });
  }

  function roteiro() {
    trocarAba("arrumar");
    procurar();
    esperar(musicas.length * 420 + 1600, function () {
      apertar(bArrumar, function () {
        arrumar();
        esperar(2800, function () {
          trocarAba("biblioteca");
          var ordem = [2, 0, 4], k = 0;
          esperar(700, function foco() {
            albunsEl.forEach(function (b) { b.classList.remove("foco"); });
            if (k < ordem.length) { albunsEl[ordem[k]].classList.add("foco"); k++; esperar(1500, foco); return; }
            abrirVitrola(4);
            esperar(7500, function () {
              fecharVitrola();
              esperar(1200, roteiro);
            });
          });
        });
      });
    });
  }

  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) {
    raiz.addEventListener(ev, function () { if (auto) parar(); }, { passive: true, capture: true });
  });

  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting && auto && !rodando) { rodando = true; esperar(500, roteiro); }
      else if (!e.isIntersecting && rodando) { clearTimeout(timer); rodando = false; pausar(); }
    });
  }, { threshold: .35 });
  obs.observe(raiz);
})();
