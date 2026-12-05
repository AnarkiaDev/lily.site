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
    var cores = ["232,160,186", "61,220,132", "245,237,240"];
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
          r: .8 + Math.random() * 2.2, cor: cores[i % 3], fase: Math.random() * 6.28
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
