(function () {
  const D = window.DADOS, P = window.Painel;
  // linhas: [dia desde o início, loja, categoria, itens, receita] · cupons: [dia, loja, cupons]
  // produtos: { nome, cat, peso (parte da categoria), estoque, minimo }
  const inicio = new Date(D.inicio + "T12:00:00");
  const dataDe = (i) => new Date(inicio.getTime() + i * 864e5);
  const iso = (d) => d.toISOString().slice(0, 10);
  const ULTIMO = Math.max(...D.linhas.map((l) => l[0]));
  const estado = { periodo: "ano", loja: -1, cat: -1 };

  function intervalo(p) {
    if (p === "90") return [ULTIMO - 89, ULTIMO, [ULTIMO - 179, ULTIMO - 90], "nos 90 dias anteriores"];
    if (p === "dez") {
      const ini = D.linhas.find((l) => dataDe(l[0]).getMonth() === 11)[0];
      const iniNov = D.linhas.find((l) => dataDe(l[0]).getMonth() === 10)[0];
      return [ini, ULTIMO, [iniNov, ini - 1], "em novembro"];
    }
    return [0, ULTIMO, null, ""];
  }
  const naLoja = (l) => estado.loja < 0 || l[1] === estado.loja;
  const naCat = (l) => estado.cat < 0 || l[2] === estado.cat;
  function somar(a, b, filtrarCat = true) {
    let rec = 0, itens = 0;
    for (const l of D.linhas) if (l[0] >= a && l[0] <= b && naLoja(l) && (!filtrarCat || naCat(l))) { rec += l[4]; itens += l[3]; }
    let cup = 0;
    for (const c of D.cupons) if (c[0] >= a && c[0] <= b && (estado.loja < 0 || c[1] === estado.loja)) cup += c[2];
    return { rec, itens, cup };
  }

  // Cobertura de estoque: quantos dias o estoque atual aguenta no ritmo dos últimos 30 dias
  function repor() {
    const itensCat = D.cats.map(() => 0);
    for (const l of D.linhas) if (l[0] > ULTIMO - 30) itensCat[l[2]] += l[3];
    return D.produtos.map((p) => {
      const porDia = (itensCat[p.cat] * p.peso) / 30;
      return Object.assign({}, p, { porDia, dias: porDia ? p.estoque / porDia : 99 });
    }).filter((p) => p.estoque < p.minimo && (estado.cat < 0 || p.cat === estado.cat)).sort((a, b) => a.dias - b.dias);
  }

  let gCal, gCat, gSem, gTop;
  function atualizar() {
    const c = P.cores();
    const [a, b, ant, textoAnt] = intervalo(estado.periodo);
    const atual = somar(a, b);
    const antes = ant ? somar(ant[0], ant[1]) : null;
    const nota = (v, w) => (antes ? P.variacao(v, w) + " " + textoAnt : "2 jan a 27 dez");

    document.getElementById("k-fat").textContent = P.brlK(atual.rec);
    document.getElementById("k-fat-n").innerHTML = nota(atual.rec, antes && antes.rec);
    if (estado.cat < 0) {
      document.getElementById("k-cup-r").textContent = "Vendas (cupons)";
      document.getElementById("k-cup").textContent = P.int(atual.cup);
      document.getElementById("k-cup-n").innerHTML = nota(atual.cup, antes && antes.cup);
      document.getElementById("k-tic-r").textContent = "Ticket médio";
      document.getElementById("k-tic").textContent = P.brl.format(atual.rec / atual.cup);
      document.getElementById("k-tic-n").innerHTML = nota(atual.rec / atual.cup, antes && antes.rec / antes.cup);
    } else {
      // com uma categoria filtrada, o cupom mistura várias categorias: mostro itens e preço médio
      document.getElementById("k-cup-r").textContent = "Itens vendidos";
      document.getElementById("k-cup").textContent = P.int(atual.itens);
      document.getElementById("k-cup-n").innerHTML = nota(atual.itens, antes && antes.itens);
      document.getElementById("k-tic-r").textContent = "Preço médio do item";
      document.getElementById("k-tic").textContent = P.brl.format(atual.rec / atual.itens);
      document.getElementById("k-tic-n").innerHTML = nota(atual.rec / atual.itens, antes && antes.rec / antes.itens);
    }
    const rp = repor();
    document.getElementById("k-rep").textContent = P.int(rp.length);
    const zerados = rp.filter((p) => p.estoque === 0).length;
    document.getElementById("k-rep-n").textContent = zerados ? `${zerados} já zerado${zerados > 1 ? "s" : ""}` : "nenhum zerado";

    const sel = document.getElementById("sel-cat");
    sel.hidden = estado.cat < 0; document.getElementById("limpar").hidden = estado.cat < 0;
    if (estado.cat >= 0) sel.textContent = "Categoria: " + D.cats[estado.cat];

    // ---- calendário
    const porDia = new Map();
    for (const l of D.linhas) if (naLoja(l) && naCat(l)) porDia.set(l[0], (porDia.get(l[0]) || 0) + l[4]);
    const estreito = gCal.div.clientWidth < 720;
    const iniCal = estreito ? "2026-09-01" : "2026-01-01";
    const valores = [...porDia.values()].sort((x, y) => x - y);
    const teto = valores[Math.floor(valores.length * 0.97)] || 1;
    const dadosCal = [...porDia.entries()].map(([i, v]) => {
      const fora = i < a || i > b;
      return { value: [iso(dataDe(i)), Math.round(v)], itemStyle: fora ? { opacity: 0.28 } : undefined };
    });
    P.desenhar(gCal, Object.assign(P.base(c), {
      tooltip: Object.assign(P.base(c).tooltip, {
        formatter: (p) => {
          const d = new Date(p.value[0] + "T12:00:00");
          return `${P.SEMANA[(d.getDay() + 6) % 7]}, ${d.getDate()} ${P.MESES[d.getMonth()]}<br><b>${P.brl.format(p.value[1])}</b>`;
        },
      }),
      visualMap: {
        min: 0, max: teto, calculable: false, orient: "horizontal", left: "right", bottom: 0, itemWidth: 10, itemHeight: 90,
        text: ["mais", "menos"], textStyle: { color: c.tinta2, fontSize: 12 }, inRange: { color: c.seq }, show: !estreito,
      },
      calendar: {
        range: [iniCal, "2026-12-31"], top: 22, left: 40, right: 8, bottom: estreito ? 8 : 36,
        cellSize: ["auto", "auto"], splitLine: { show: false },
        itemStyle: { color: c.grade, borderColor: c.cartao, borderWidth: 2 },
        yearLabel: { show: false },
        dayLabel: { firstDay: 1, nameMap: ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], color: c.tinta2, fontSize: 11 },
        monthLabel: { nameMap: P.MESES, color: c.tinta2, fontSize: 12 },
      },
      series: [{ type: "heatmap", coordinateSystem: "calendar", data: dadosCal }],
    }));
    document.getElementById("cal-sub").textContent = (estreito ? "Setembro a dezembro. " : "") +
      "Quanto mais escuro, mais a loja vendeu no dia. Dias em cinza a loja ficou fechada.";
    P.tabela("cal", ["Dia", "Faturamento"], [...porDia.entries()].filter(([i]) => i >= a && i <= b).map(([i, v]) => {
      const d = dataDe(i); return [`${d.getDate()} ${P.MESES[d.getMonth()]}`, P.brl.format(v)];
    }), [1]);

    // ---- categorias
    const porCat = D.cats.map((nome, i) => ({ nome, i, v: 0 }));
    for (const l of D.linhas) if (l[0] >= a && l[0] <= b && naLoja(l)) porCat[l[2]].v += l[4];
    porCat.sort((x, y) => x.v - y.v);
    P.desenhar(gCat, Object.assign(P.base(c), {
      grid: { left: 8, right: 64, top: 8, bottom: 4, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "item", formatter: (p) => `${p.name}<br><b>${P.brl.format(p.value)}</b>` }),
      xAxis: P.eixoVal(c, (v) => P.brlK(v).replace("R$ ", ""), { splitNumber: 3, axisLabel: { show: !P.estreito(gCat), color: c.tinta2, fontSize: 12, formatter: (v) => P.brlK(v).replace("R$ ", "") } }),
      yAxis: P.eixoCat(c, porCat.map((x) => x.nome), { axisLabel: { color: c.tinta, fontSize: 13 } }),
      series: [{
        type: "bar", barWidth: "58%", cursor: "pointer",
        data: porCat.map((x) => ({ value: Math.round(x.v), catIndex: x.i,
          itemStyle: { color: estado.cat < 0 || estado.cat === x.i ? c.s[0] : c.grade, borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: "right", color: c.tinta2, fontSize: 12, formatter: (p) => P.brlK(p.value) },
      }],
    }));
    P.tabela("cat", ["Categoria", "Faturamento"], porCat.slice().reverse().map((x) => [x.nome, P.brl.format(x.v)]), [1]);

    // ---- semanas
    const lojas = estado.loja < 0 ? [0, 1] : [estado.loja];
    const semanas = new Map();
    for (const l of D.linhas) {
      if (!naCat(l) || (estado.loja >= 0 && l[1] !== estado.loja)) continue;
      const d = dataDe(l[0]);
      const seg = new Date(d.getTime() - ((d.getDay() + 6) % 7) * 864e5);
      const k = iso(seg);
      if (!semanas.has(k)) semanas.set(k, [0, 0]);
      semanas.get(k)[l[1]] += l[4];
    }
    const chaves = [...semanas.keys()].sort().filter((k) => k >= iso(inicio)); // a semana de 29/12 só tem 2 dias
    const est = P.estreito(gSem);
    const rot = chaves.map((k) => { const d = new Date(k + "T12:00:00"); return `${d.getDate()} ${P.MESES[d.getMonth()]}`; });
    const iniSel = iso(dataDe(a)), fimSel = iso(dataDe(b));
    const idxA = chaves.findIndex((k) => k >= iniSel.slice(0, 10)) - 1;
    P.desenhar(gSem, Object.assign(P.base(c), {
      grid: { left: 8, right: est ? 12 : 110, top: est && lojas.length > 1 ? 34 : 16, bottom: 8, containLabel: true },
      legend: est && lojas.length > 1 ? { top: 0, left: 0, icon: "roundRect", itemWidth: 14, itemHeight: 4, textStyle: { color: c.tinta, fontSize: 12 } } : undefined,
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "axis", axisPointer: { type: "line", lineStyle: { color: c.eixo } },
        valueFormatter: (v) => P.brl.format(v) }),
      xAxis: P.eixoCat(c, rot, { boundaryGap: false, axisLabel: { color: c.tinta2, fontSize: 12, interval: Math.ceil(rot.length / (est ? 4 : 8)) - 1, hideOverlap: true } }),
      yAxis: P.eixoVal(c, (v) => P.brlK(v).replace("R$ ", "")),
      series: lojas.map((lj) => ({
        name: D.lojas[lj], type: "line", showSymbol: false, symbolSize: 8, lineStyle: { width: 2, color: c.s[lj] }, itemStyle: { color: c.s[lj] },
        data: chaves.map((k) => Math.round(semanas.get(k)[lj])),
        endLabel: { show: !est, formatter: "{a}", color: c.tinta, fontSize: 12 },
        markArea: estado.periodo === "ano" ? undefined : { silent: true, itemStyle: { color: c.grade, opacity: 0.6 },
          data: [[{ xAxis: Math.max(0, idxA) }, { xAxis: rot.length - 1 }]] },
      })),
    }));
    document.getElementById("sem-sub").textContent = (estado.loja < 0 ? "As duas lojas" : "Loja " + D.lojas[estado.loja]) +
      (estado.cat >= 0 ? `, só ${D.cats[estado.cat].toLowerCase()}` : "") + (estado.periodo === "ano" ? "." : ". A faixa cinza é o período escolhido.");
    P.tabela("sem", ["Semana de", ...lojas.map((l) => D.lojas[l])], chaves.map((k, i) => [rot[i], ...lojas.map((l) => P.brl.format(semanas.get(k)[l]))]), lojas.map((_, i) => i + 1));

    // ---- produtos (receita da categoria dividida pelo peso de cada produto)
    const recCat = D.cats.map(() => 0);
    for (const l of D.linhas) if (l[0] >= a && l[0] <= b && naLoja(l)) recCat[l[2]] += l[4];
    const prods = D.produtos.filter((p) => estado.cat < 0 || p.cat === estado.cat)
      .map((p) => ({ nome: p.nome, cat: D.cats[p.cat], v: recCat[p.cat] * p.peso })).sort((x, y) => y.v - x.v);
    const top = prods.slice(0, 8).reverse();
    P.desenhar(gTop, Object.assign(P.base(c), {
      grid: { left: 8, right: 64, top: 8, bottom: 4, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "item", formatter: (p) => `${p.name}<br>${top[p.dataIndex].cat}<br><b>${P.brl.format(p.value)}</b>` }),
      xAxis: P.eixoVal(c, (v) => P.brlK(v).replace("R$ ", ""), { splitNumber: 3, axisLabel: { show: !P.estreito(gTop), color: c.tinta2, fontSize: 12, formatter: (v) => P.brlK(v).replace("R$ ", "") } }),
      yAxis: P.eixoCat(c, top.map((x) => x.nome), { axisLabel: { color: c.tinta, fontSize: 12.5 } }),
      series: [{ type: "bar", barWidth: "58%", data: top.map((x) => ({ value: Math.round(x.v), itemStyle: { color: c.s[0], borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: "right", color: c.tinta2, fontSize: 12, formatter: (p) => P.brlK(p.value) } }],
    }));
    document.getElementById("top-sub").textContent = estado.cat < 0 ? "Os 8 primeiros no período." : `Os produtos de ${D.cats[estado.cat].toLowerCase()}.`;
    P.tabela("top", ["Produto", "Categoria", "Faturamento"], prods.map((x) => [x.nome, x.cat, P.brl.format(x.v)]), [2]);

    // ---- repor
    const lista = document.getElementById("repor-lista");
    lista.innerHTML = rp.slice(0, 7).map((p) => {
      const et = p.estoque === 0 ? '<span class="etiqueta critico">Zerado</span>'
        : p.dias < 3 ? `<span class="etiqueta critico">Acaba em ${Math.max(1, Math.floor(p.dias))} dia${Math.floor(p.dias) > 1 ? "s" : ""}</span>`
        : `<span class="etiqueta atencao">Dura ${Math.round(p.dias)} dias</span>`;
      return `<li><span>${p.nome}<br><span class="fraco">${p.estoque} em estoque, mínimo ${p.minimo}</span></span>${et}</li>`;
    }).join("") || "<li>Nenhum produto abaixo do mínimo.</li>";
    const urgentes = rp.filter((p) => p.dias < 3).length;
    document.getElementById("repor-frase").innerHTML = rp.length
      ? `<strong>${urgentes} ${urgentes === 1 ? "produto acaba" : "produtos acabam"} em menos de 3 dias</strong> no ritmo das últimas 4 semanas. Vale fazer o pedido ao fornecedor hoje.`
      : "Tudo acima do estoque mínimo.";
  }

  gCal = P.grafico("g-cal"); gCat = P.grafico("g-cat"); gSem = P.grafico("g-sem"); gTop = P.grafico("g-top");
  gCat.ch.on("click", (p) => { const i = p.data.catIndex; estado.cat = estado.cat === i ? -1 : i; atualizar(); });
  P.pilulas("f-periodo", (v) => { estado.periodo = v; atualizar(); });
  document.getElementById("f-loja").addEventListener("change", (e) => { estado.loja = +e.target.value; atualizar(); });
  document.getElementById("limpar").addEventListener("click", () => { estado.cat = -1; atualizar(); });
  P.aoTrocarTema = atualizar;
  let larg = innerWidth;
  addEventListener("resize", () => { if ((larg < 720) !== (innerWidth < 720)) { larg = innerWidth; atualizar(); } });
  atualizar();
})();
