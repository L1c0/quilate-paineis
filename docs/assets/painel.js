// Peças comuns aos quatro painéis: cores do tema, formatação em pt-BR,
// gráficos do ECharts com o mesmo acabamento e a troca gráfico/tabela.
(function () {
  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  const brlK = (v) => {
    if (Math.abs(v) >= 1e6) return "R$ " + (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " mi";
    if (Math.abs(v) >= 1e3) return "R$ " + (v / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil";
    return brl.format(v);
  };
  const int = (v) => Math.round(v).toLocaleString("pt-BR");
  const pct = (v, casas = 1) => (v * 100).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas }) + "%";
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const SEMANA = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

  function cor(nome) {
    return getComputedStyle(document.documentElement).getPropertyValue("--" + nome).trim();
  }
  function cores() {
    return {
      s: [cor("s1"), cor("s2"), cor("s3"), cor("s4")],
      tinta: cor("tinta"), tinta2: cor("tinta-2"), grade: cor("grade"), eixo: cor("eixo"),
      cartao: cor("cartao"), marinho: cor("marinho"), azul: cor("azul"),
      seq: [cor("seq-0"), cor("seq-1"), cor("seq-2"), cor("seq-3"), cor("seq-4")],
      bom: cor("bom"), atencao: cor("atencao"), critico: cor("critico"),
    };
  }

  // Acabamento comum: grade em linha fina, eixos discretos, tooltip no tom do cartão.
  function base(c) {
    return {
      textStyle: { fontFamily: "Mona Sans, system-ui, sans-serif", color: c.tinta2 },
      animationDuration: 500,
      grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
      tooltip: {
        backgroundColor: c.cartao, borderColor: c.grade, borderWidth: 1, padding: [8, 10],
        textStyle: { color: c.tinta, fontSize: 13 }, extraCssText: "box-shadow:0 4px 14px rgba(0,0,0,.12);border-radius:8px;",
      },
    };
  }
  function eixoCat(c, dados, extra) {
    return Object.assign({
      type: "category", data: dados, axisLine: { lineStyle: { color: c.eixo } }, axisTick: { show: false },
      axisLabel: { color: c.tinta2, fontSize: 12 },
    }, extra || {});
  }
  function eixoVal(c, fmt, extra) {
    return Object.assign({
      type: "value", splitLine: { lineStyle: { color: c.grade } }, axisLabel: { color: c.tinta2, fontSize: 12, formatter: fmt },
    }, extra || {});
  }

  const graficos = [];
  function grafico(el, montar) {
    const div = typeof el === "string" ? document.getElementById(el) : el;
    const g = { div, montar, ch: echarts.init(div, null, { renderer: "canvas" }) };
    graficos.push(g);
    return g;
  }
  function desenhar(g, opcao) {
    g.ch.setOption(opcao, { notMerge: true });
  }
  window.addEventListener("resize", () => graficos.forEach((g) => g.ch.resize()));

  // Troca entre gráfico e tabela em cada cartão
  function tabela(cartaoId, cabecalho, linhas, numericas) {
    const cartao = document.getElementById(cartaoId);
    const wrap = cartao.querySelector(".tabela-wrap");
    const num = new Set(numericas || []);
    let h = "<table><thead><tr>" + cabecalho.map((t, i) => `<th class="${num.has(i) ? "num" : ""}">${t}</th>`).join("") + "</tr></thead><tbody>";
    for (const l of linhas) h += "<tr>" + l.map((v, i) => `<td class="${num.has(i) ? "num" : ""}">${v}</td>`).join("") + "</tr>";
    wrap.innerHTML = h + "</tbody></table>";
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".ver-tabela");
    if (!b) return;
    const cartao = b.closest(".cartao");
    const on = cartao.classList.toggle("mostra-tabela");
    b.textContent = on ? "Ver gráfico" : "Ver tabela";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    if (!on) graficos.forEach((g) => cartao.contains(g.div) && g.ch.resize());
  });

  // Botões de pílula (escolha única)
  function pilulas(id, aoMudar) {
    const box = document.getElementById(id);
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      aoMudar(b.dataset.v);
    });
  }

  // Quando o sistema troca claro/escuro, redesenha tudo com as cores novas
  let aoTrocarTema = null;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener && mq.addEventListener("change", () => aoTrocarTema && aoTrocarTema());
  // o visualizador do Claude troca o tema pelo atributo data-theme na raiz
  new MutationObserver(() => aoTrocarTema && aoTrocarTema()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-tema"] });
  const escuro = () => {
    const r = document.documentElement.dataset;
    if (r.theme === "dark" || r.tema === "escuro") return true;
    if (r.theme === "light" || r.tema === "claro") return false;
    return mq.matches;
  };

  function variacao(atual, anterior) {
    if (!anterior) return "";
    const v = atual / anterior - 1;
    const cls = v >= 0 ? "sobe" : "desce";
    const seta = v >= 0 ? "▲" : "▼";
    return `<span class="${cls}">${seta} ${pct(Math.abs(v))}</span>`;
  }

  // Gráfico estreito (celular): menos rótulos e legenda no lugar dos nomes na ponta da linha
  const estreito = (g) => g.div.clientWidth < 520;

  window.Painel = { escuro, estreito, brl, brlK, int, pct, MESES, SEMANA, cores, base, eixoCat, eixoVal, grafico, desenhar, tabela, pilulas, variacao,
    set aoTrocarTema(f) { aoTrocarTema = f; } };
})();
