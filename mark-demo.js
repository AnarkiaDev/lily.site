// Site do Lily: demo ao vivo do lily.mark.
// Dois celulares no mesmo grupo, a mesma série. Marque num e veja o outro reclamar.
// A série é inventada (sem capa de verdade) pra demo não depender de ninguém.

const raiz = document.querySelector("[data-mark]");
if (raiz) iniciar(raiz);

function iniciar(raiz) {
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const serie = {
    nome: "Maré Alta",
    temporadas: [8, 8],
    duracao: 48,
    eps: [
      ["Ressaca", "O farol", "Água parada", "Corrente", "A boia", "Lua cheia", "Naufrágio", "Preamar"],
      ["Baixa-mar", "Areia", "O cais", "Neblina", "Recife", "Maresia", "Âncora", "Ondas"],
    ],
  };
  // O filme é só de cada um: não vai pro grupo, então não aparece no outro celular.
  const pessoas = {
    leo: { nome: "Léo", com: "o Léo", p: { t: 1, e: 3, s: 18 * 60 + 40 }, filme: { nome: "Último Trem", duracao: 112, s: 65 * 60 + 42, h: 18 } },
    bia: { nome: "Bia", com: "a Bia", p: { t: 1, e: 3, s: 18 * 60 + 40 }, filme: { nome: "Casa de Praia", duracao: 98, s: 41 * 60 + 10, h: 330 } },
  };
  const outroDe = (quem) => (quem === "leo" ? "bia" : "leo");
  const fio = raiz.querySelector(".mark-fio");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const relogio = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, seg = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${seg}` : `${m}:${seg}`;
  };
  const indice = (p) => serie.temporadas.slice(0, p.t - 1).reduce((a, b) => a + b, 0) + p.e;
  const comparar = (a, b) => indice(a) - indice(b) || a.s - b.s;
  const fim = (p) => p.t === serie.temporadas.length && p.e === serie.temporadas[p.t - 1];

  function junto(quem) {
    const eu = pessoas[quem].p;
    const outro = pessoas[outroDe(quem)];
    const c = comparar(eu, outro.p);
    if (c === 0) return { tom: "ok", texto: "Vocês estão no mesmo ponto." };
    if (c > 0) {
      const d = indice(eu) - indice(outro.p);
      return { tom: "alerta", texto: `Você está ${d > 0 ? (d === 1 ? "1 episódio " : `${d} episódios `) : ""}na frente. Não assiste sem ${outro.com}!` };
    }
    return { tom: "alerta", texto: `${outro.nome} está na sua frente.` };
  }

  function desenhar(quem, mexeu) {
    const el = raiz.querySelector(`[data-fone="${quem}"]`);
    const { p, filme } = pessoas[quem];
    const outro = pessoas[outroDe(quem)];
    const j = junto(quem);
    const minuto = el.querySelector(".mark-teclado");
    el.innerHTML = `
      <div class="mark-topo"><b>lily.<span>mark</span></b><small>Celular ${quem === "leo" ? "do Léo" : "da Bia"}</small></div>
      <article class="mark-cartao">
        <div class="mark-capa"><span>${esc(serie.nome)}</span>
          <i class="mark-fita${mexeu === "serie" ? " mexeu" : ""}"><small>T${p.t}</small><b>E${p.e}</b>${p.s ? `<small>${relogio(p.s)}</small>` : ""}</i>
        </div>
        <div class="mark-texto">
          <strong>${esc(serie.nome)}</strong>
          <span class="mark-ep">E${p.e} · ${esc(serie.eps[p.t - 1][p.e - 1])}</span>
          <span class="mark-meta">Nós dois</span>
          <span class="mark-pessoa"><i>${outro.nome[0]}</i>T${outro.p.t} E${outro.p.e}${outro.p.s ? ` · ${relogio(outro.p.s)}` : ""}</span>
          <span class="mark-junto mark-${j.tom}">${esc(j.texto)}</span>
        </div>
        <div class="mark-acoes">
          <button type="button" data-acao="mais1" ${fim(p) ? "disabled" : ""}>+1 ep</button>
          <button type="button" data-acao="minuto">Minuto</button>
        </div>
      </article>
      <article class="mark-cartao">
        <div class="mark-capa" style="--h:${filme.h}"><span>${esc(filme.nome)}</span>
          <i class="mark-fita mark-fita-filme${mexeu === "filme" ? " mexeu" : ""}"><b>${relogio(filme.s)}</b><small>de ${relogio(filme.duracao * 60)}</small></i>
        </div>
        <div class="mark-texto">
          <strong>${esc(filme.nome)}</strong>
          <span class="mark-meta">Filme · só neste celular</span>
        </div>
        <div class="mark-acoes"><button type="button" class="mark-largo" data-acao="minuto-filme">Marcar minuto</button></div>
      </article>`;
    if (minuto) el.append(minuto);
  }

  // teclado do minuto, dentro do celular
  function abrirTeclado(quem, oQue) {
    const max = oQue === "filme" ? 5 : 4;
    const el = raiz.querySelector(`[data-fone="${quem}"]`);
    el.querySelector(".mark-teclado")?.remove();
    let digitos = "";
    const t = document.createElement("div");
    t.className = "mark-teclado";
    t.innerHTML = `<p>Em que minuto parou${oQue === "filme" ? " no filme" : ""}?</p><output>0:00</output>
      <div>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("")}
      <button type="button" data-apagar aria-label="Apagar">⌫</button><button type="button" data-n="0">0</button><button type="button" data-guardar>OK</button></div>`;
    const visor = t.querySelector("output");
    const mostrar = () => {
      const n = digitos.padStart(3, "0");
      visor.textContent = n.length > 4 ? `${n.slice(0, -4)}:${n.slice(-4, -2)}:${n.slice(-2)}` : `${Number(n.slice(0, -2))}:${n.slice(-2)}`;
    };
    const segundos = () => {
      const n = digitos.padStart(5, "0");
      return Number(n.slice(0, 1)) * 3600 + Math.min(Number(n.slice(1, 3)), 59) * 60 + Math.min(Number(n.slice(3)), 59);
    };
    t.addEventListener("click", (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      if (b.dataset.n !== undefined && digitos.length < max) { digitos = (digitos + b.dataset.n).replace(/^0+/, ""); mostrar(); }
      if (b.hasAttribute("data-apagar")) { digitos = digitos.slice(0, -1); mostrar(); }
      if (b.hasAttribute("data-guardar")) {
        t.remove();
        if (oQue === "filme") {
          const f = pessoas[quem].filme;
          f.s = Math.min(segundos(), f.duracao * 60);
          desenhar(quem, "filme");
        } else {
          marcar(quem, { ...pessoas[quem].p, s: Math.min(segundos(), serie.duracao * 60) });
        }
      }
    });
    el.append(t);
    t.querySelector("button").focus({ preventScroll: true });
  }

  function marcar(quem, p) {
    pessoas[quem].p = p;
    desenhar(quem, "serie");
    // vai pro outro celular pelo "servidor"
    const outro = outroDe(quem);
    fio.classList.toggle("volta", quem === "bia");
    fio.classList.remove("passando"); void fio.offsetWidth; fio.classList.add("passando");
    setTimeout(() => desenhar(outro, false), calmo ? 0 : 650);
  }

  raiz.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]");
    if (!b) return;
    const quem = b.closest("[data-fone]").dataset.fone;
    const p = pessoas[quem].p;
    if (b.dataset.acao === "mais1" && !fim(p)) {
      const ultimo = p.e >= serie.temporadas[p.t - 1];
      marcar(quem, ultimo ? { t: p.t + 1, e: 1, s: 0 } : { t: p.t, e: p.e + 1, s: 0 });
    }
    if (b.dataset.acao === "minuto") abrirTeclado(quem, "serie");
    if (b.dataset.acao === "minuto-filme") abrirTeclado(quem, "filme");
  });

  // temas
  const botoes = raiz.closest(".vitrine").querySelectorAll(".temas [data-estilo]");
  botoes.forEach((b) => b.addEventListener("click", () => {
    raiz.dataset.estilo = b.dataset.estilo;
    botoes.forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  }));

  desenhar("leo");
  desenhar("bia");
}
