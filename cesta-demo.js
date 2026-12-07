// Site do Lily: a flor (uma pétala por app) e a demo ao vivo do lily.cesta.
import { CORREDORES, adivinharCorredor, lerEntrada, normalizar } from "./cesta-corredores.js";

const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------- a flor */
const flor = document.querySelector("[data-flor]");
if (flor) {
  const acender = (app) => {
    flor.classList.toggle("focando", !!app);
    flor.querySelectorAll("[data-petala]").forEach((p) => p.classList.toggle("acesa", p.dataset.petala === app));
  };
  document.querySelectorAll(".flor-apps a[data-app]").forEach((a) => {
    a.addEventListener("pointerenter", () => acender(a.dataset.app));
    a.addEventListener("pointerleave", () => acender(null));
    a.addEventListener("focus", () => acender(a.dataset.app));
    a.addEventListener("blur", () => acender(null));
  });
}

/* ---------------------------------------------------------------- demo do cesta */
const demo = document.querySelector("[data-cesta]");
if (demo) iniciarDemo(demo);

function iniciarDemo(raiz) {
  const ordem = Object.fromEntries(CORREDORES.map((c, i) => [c.id, i]));
  const nomes = Object.fromEntries(CORREDORES.map((c) => [c.id, c.nome]));
  const fio = raiz.querySelector(".cesta-fio");
  const botaoSinal = raiz.querySelector("[data-sinal]");
  const entrada = raiz.querySelector("[data-entrada]");
  let seq = 0;
  let mercadoOnline = true;

  const inicial = [
    ["Banana", ""], ["Leite", "2"], ["Pão francês", "6"], ["Detergente", ""],
  ].map(([nome, qtd]) => ({ id: ++seq, nome, qtd, corredor: adivinharCorredor(nome), feito: false }));

  // Cada celular tem a sua cópia da lista e a sua fila do que ainda não foi.
  const fones = {};
  for (const onde of ["casa", "mercado"]) {
    const el = raiz.querySelector(`[data-fone="${onde}"]`);
    fones[onde] = {
      onde, el,
      lista: el.querySelector("[data-lista]"),
      status: el.querySelector("[data-status]"),
      itens: new Map(inicial.map((i) => [i.id, { ...i }])),
      fila: [],
      novos: new Set(),
    };
  }
  const outro = (f) => (f.onde === "casa" ? fones.mercado : fones.casa);

  function aplicar(f, op) {
    if (op.tipo === "add") { f.itens.set(op.item.id, { ...op.item }); f.novos.add(op.item.id); }
    if (op.tipo === "marcar") { const it = f.itens.get(op.id); if (it) it.feito = op.feito; }
  }

  // Uma mudança feita num celular: vale na hora nele e vai pro outro
  function mudar(f, op) {
    aplicar(f, op);
    desenhar(f);
    f.fila.push(op);
    enviar();
  }

  let timer = 0;
  function enviar() {
    clearTimeout(timer);
    for (const f of Object.values(fones)) mostrarStatus(f);
    if (!mercadoOnline) return;
    if (!fones.casa.fila.length && !fones.mercado.fila.length) return;
    fio.classList.remove("passando");
    void fio.offsetWidth;
    fio.classList.add("passando");
    timer = setTimeout(() => {
      for (const f of Object.values(fones)) {
        const destino = outro(f);
        for (const op of f.fila.splice(0)) aplicar(destino, op);
      }
      for (const f of Object.values(fones)) { desenhar(f); mostrarStatus(f); }
    }, calmo ? 0 : 700);
  }

  function mostrarStatus(f) {
    let estado = "ok", texto = "Em dia";
    if (f.onde === "mercado" && !mercadoOnline) {
      estado = "offline";
      texto = f.fila.length ? `Sem internet, ${f.fila.length} na fila` : "Sem internet";
    } else if (f.fila.length) {
      estado = "enviando"; texto = "Enviando…";
    } else if (f.onde === "casa" && !mercadoOnline && fones.casa.fila.length === 0) {
      texto = "Em dia";
    }
    f.status.dataset.estado = estado;
    f.status.textContent = texto;
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function desenhar(f) {
    const todos = [...f.itens.values()];
    const faltam = todos.filter((i) => !i.feito);
    const pegos = todos.filter((i) => i.feito);
    const clicavel = f.onde === "mercado";
    const linha = (i) => {
      const tag = clicavel ? "button" : "div";
      const attrs = clicavel ? ` type="button" data-id="${i.id}" aria-label="${i.feito ? "Devolver pra lista" : "Peguei"}: ${esc(i.nome)}"` : "";
      const cls = `cesta-item${i.feito ? " pego" : ""}${f.novos.has(i.id) && !calmo ? " chegou" : ""}`;
      return `<li><${tag} class="${cls}"${attrs}><span>${i.qtd ? `<b>${esc(i.qtd)}</b> ` : ""}${esc(i.nome)}</span></${tag}></li>`;
    };
    const grupos = new Map();
    for (const i of faltam) (grupos.get(i.corredor) || grupos.set(i.corredor, []).get(i.corredor)).push(i);
    let html = "";
    for (const c of [...grupos.keys()].sort((a, b) => ordem[a] - ordem[b])) {
      const l = grupos.get(c);
      html += `<div class="cesta-corredor" style="--c: var(--c-${c})"><span class="cesta-placa">${nomes[c]}<small>${l.length}</small></span><ul class="cesta-itens">${l.map(linha).join("")}</ul></div>`;
    }
    if (pegos.length) {
      html += `<div class="cesta-corredor cesta-carrinho"><span class="cesta-placa">No carrinho<small>${pegos.length}</small></span><ul class="cesta-itens">${pegos.map(linha).join("")}</ul></div>`;
    }
    if (!html) html = `<p class="cesta-vazia">Nada faltando.</p>`;
    f.lista.innerHTML = html;
    f.novos.clear();
  }

  function anotar(texto) {
    const e = lerEntrada(texto);
    if (!e) return;
    const casa = fones.casa;
    const ja = [...casa.itens.values()].find((i) => !i.feito && normalizar(i.nome) === normalizar(e.nome));
    if (ja) return;
    mudar(casa, { tipo: "add", item: { id: ++seq, nome: e.nome, qtd: e.qtd, corredor: adivinharCorredor(e.nome), feito: false } });
  }

  // ---- interação de quem visita
  let mexeu = false;
  const parouRoteiro = () => { mexeu = true; };

  raiz.querySelector("[data-add]").addEventListener("submit", (ev) => {
    ev.preventDefault();
    parouRoteiro();
    anotar(entrada.value);
    entrada.value = "";
  });
  entrada.addEventListener("focus", parouRoteiro);

  fones.mercado.lista.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-id]");
    if (!b) return;
    if (ev.isTrusted) parouRoteiro();
    const it = fones.mercado.itens.get(+b.dataset.id);
    if (it) mudar(fones.mercado, { tipo: "marcar", id: it.id, feito: !it.feito });
  });

  botaoSinal.addEventListener("click", (ev) => {
    if (ev.isTrusted) parouRoteiro();
    mercadoOnline = !mercadoOnline;
    botaoSinal.setAttribute("aria-pressed", String(!mercadoOnline));
    botaoSinal.textContent = mercadoOnline ? "Cortar a internet" : "Devolver a internet";
    fio.classList.toggle("cortado", !mercadoOnline);
    enviar();
  });

  for (const f of Object.values(fones)) { desenhar(f); mostrarStatus(f); }

  // ---- roteiro automático (para assim que a pessoa mexe)
  if (calmo) return;
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  async function digitar(texto) {
    for (const ch of texto) {
      if (mexeu) return false;
      entrada.value += ch;
      await espera(85);
    }
    await espera(350);
    if (mexeu) return false;
    anotar(entrada.value);
    entrada.value = "";
    return true;
  }
  async function tocarNoMercado(nome) {
    const it = [...fones.mercado.itens.values()].find((i) => i.nome === nome);
    const b = it && fones.mercado.lista.querySelector(`[data-id="${it.id}"]`);
    if (b && !mexeu) b.click();
  }
  async function roteiro() {
    const passos = [
      () => digitar("arroz 5kg"),
      () => espera(1600),
      () => tocarNoMercado("Leite"),
      () => espera(1400),
      () => { botaoSinal.click(); },
      () => espera(1200),
      () => tocarNoMercado("Banana"),
      () => espera(900),
      () => digitar("2 café"),
      () => espera(1800),
      () => { botaoSinal.click(); },
    ];
    for (const p of passos) {
      if (mexeu) return;
      await p();
    }
  }
  let comecou = false;
  new IntersectionObserver((e, obs) => {
    if (e[0].isIntersecting && !comecou) {
      comecou = true;
      obs.disconnect();
      setTimeout(roteiro, 900);
    }
  }, { threshold: 0.5 }).observe(raiz);
}
