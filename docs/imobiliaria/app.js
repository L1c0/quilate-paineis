(function () {
  const D = window.DADOS, P = window.Painel;
  // unidades: { torre, andar, final, tipo, area, preco, status, data?, valor?, origem?, corretor? }
  // leads: [mês, origem, etapa máxima (0 lead a 4 venda)]
  const estado = { torre: "", origem: -1, unidade: null };
  const ETAPAS = ["Lead", "Atendimento", "Visita ao decorado", "Proposta", "Venda"];
  const TIPOS = ["2 quartos", "3 quartos"];
  const selO = document.getElementById("f-origem");
  D.origens.forEach((o, i) => selO.insertAdjacentHTML("beforeend", `<option value="${i}">${o}</option>`));
  const codigo = (u) => `${u.torre}-${u.andar}${String(u.final).padStart(2, "0")}`;
  const naTorre = (u) => !estado.torre || u.torre === estado.torre;
  const naOrigem = (u) => estado.origem < 0 || u.origem === estado.origem;

  let gFun, gOri, gMes;
  function atualizar() {
    const c = P.cores();
    const us = D.unidades.filter(naTorre);
    const vend = us.filter((u) => u.status === "vendida" && naOrigem(u));
    const vgv = vend.reduce((s, u) => s + u.valor, 0);
    const estoque = us.filter((u) => u.status === "disponivel").reduce((s, u) => s + u.preco, 0);
    document.getElementById("k-vgv").textContent = P.brlK(vgv);
    document.getElementById("k-vgv-n").textContent = `ainda há ${P.brlK(estoque)} para vender`;
    document.getElementById("k-un").textContent = `${vend.length} de ${us.length}`;
    const reserv = us.filter((u) => u.status === "reservada").length;
    document.getElementById("k-un-n").textContent = estado.origem < 0
      ? `${P.pct(vend.length / us.length, 0)} do empreendimento, ${reserv} reservadas` : `vindas de ${D.origens[estado.origem].toLowerCase()}`;
    const leads = D.leads.filter((l) => estado.origem < 0 || l[1] === estado.origem);
    const vendasLead = leads.filter((l) => l[2] === 4).length;
    document.getElementById("k-leads").textContent = P.int(leads.length);
    const dez = leads.filter((l) => l[0] === 12).length, nov = leads.filter((l) => l[0] === 11).length;
    document.getElementById("k-leads-n").innerHTML = `${dez} em dezembro, ${P.variacao(dez, nov)} sobre novembro`;
    document.getElementById("k-conv").textContent = P.pct(vendasLead / leads.length);
    document.getElementById("k-conv-n").textContent = `1 venda a cada ${Math.round(leads.length / Math.max(1, vendasLead))} leads`;
    document.getElementById("limpar").hidden = estado.origem < 0;
    selO.value = estado.origem;

    // ---- espelho: andares de cima para baixo, como no prédio
    const torres = estado.torre ? [estado.torre] : ["A", "B"];
    const box = document.getElementById("espelho");
    box.innerHTML = torres.map((t) => {
      let h = `<div class="torre"><h3>Torre ${t}</h3>`;
      for (let andar = 12; andar >= 1; andar--) {
        h += `<div class="andar"><span class="n">${andar}º</span>`;
        for (let f = 1; f <= 4; f++) {
          const u = D.unidades.find((x) => x.torre === t && x.andar === andar && x.final === f);
          const cls = [u.status, u.status !== "disponivel" && !naOrigem(u) ? "apagada" : ""].join(" ");
          const sel = estado.unidade === codigo(u);
          const rot = { vendida: "vendida", reservada: "reservada", disponivel: "disponível" }[u.status];
          h += `<button class="un ${cls}" data-u="${codigo(u)}" aria-pressed="${sel}" aria-label="Apartamento ${andar}${String(f).padStart(2, "0")}, torre ${t}, ${rot}">${andar}${String(f).padStart(2, "0")}</button>`;
        }
        h += "</div>";
      }
      return h + "</div>";
    }).join("");
    mostrarDetalhe();
    P.tabela("esp", ["Unidade", "Tipo", "Área", "Preço de tabela", "Situação", "Origem"], us.map((u) => [codigo(u), TIPOS[u.tipo], u.area + " m²",
      P.brl.format(u.preco), { vendida: "Vendida", reservada: "Reservada", disponivel: "Disponível" }[u.status], u.origem != null ? D.origens[u.origem] : "–"]), [3]);

    // ---- funil (a etapa máxima de cada lead conta em todas as anteriores)
    const etapa = [0, 0, 0, 0, 0];
    for (const l of leads) for (let k = 0; k <= l[2]; k++) etapa[k]++;
    P.desenhar(gFun, Object.assign(P.base(c), {
      grid: { left: 8, right: 70, top: 8, bottom: 8, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "item", formatter: (p) => {
        const i = p.dataIndex; const ant = i ? `<br>${P.pct(etapa[i] / etapa[i - 1])} da etapa anterior` : "";
        return `${ETAPAS[i]}<br><b>${P.int(etapa[i])} leads</b>${ant}`; } }),
      xAxis: P.eixoVal(c, (v) => P.int(v), { show: false }),
      yAxis: P.eixoCat(c, ETAPAS, { inverse: true, axisLine: { show: false }, axisLabel: { color: c.tinta, fontSize: 13 } }),
      series: [{ type: "bar", barWidth: "60%", data: etapa.map((v, i) => ({ value: v, itemStyle: { color: c.s[0], borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: "right", fontSize: 12.5, color: c.tinta, formatter: (p) => {
          const i = p.dataIndex; return i ? `${P.int(p.value)}  {f|${P.pct(etapa[i] / etapa[i - 1], 0)}}` : P.int(p.value); },
          rich: { f: { color: c.tinta2, fontSize: 12 } } } }],
    }));
    const pior = [1, 2, 3, 4].reduce((m, i) => (etapa[i] / etapa[i - 1] < etapa[m] / etapa[m - 1] ? i : m), 1);
    document.getElementById("fun-sub").innerHTML = `A maior perda está entre <b>${ETAPAS[pior - 1].toLowerCase()}</b> e <b>${ETAPAS[pior].toLowerCase()}</b>: só ${P.pct(etapa[pior] / etapa[pior - 1], 0)} passam.`;
    P.tabela("fun", ["Etapa", "Leads", "Da etapa anterior"], etapa.map((v, i) => [ETAPAS[i], P.int(v), i ? P.pct(v / etapa[i - 1]) : "–"]), [1, 2]);

    // ---- origens
    const ori = D.origens.map((nome, i) => {
      const ls = D.leads.filter((l) => l[1] === i);
      const v = ls.filter((l) => l[2] === 4).length;
      return { nome, i, leads: ls.length, vendas: v, taxa: v / ls.length };
    }).sort((x, y) => x.leads - y.leads);
    P.desenhar(gOri, Object.assign(P.base(c), {
      grid: { left: 8, right: 150, top: 8, bottom: 4, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "item", formatter: (p) => {
        const o = ori[p.dataIndex]; return `${o.nome}<br>${P.int(o.leads)} leads, ${o.vendas} vendas<br><b>${P.pct(o.taxa)} viram venda</b>`; } }),
      xAxis: P.eixoVal(c, (v) => P.int(v), { show: false }),
      yAxis: P.eixoCat(c, ori.map((o) => o.nome), { axisLabel: { color: c.tinta, fontSize: 13 } }),
      series: [{ type: "bar", barWidth: "56%", cursor: "pointer",
        data: ori.map((o) => ({ value: o.leads, oi: o.i, itemStyle: { color: estado.origem < 0 || estado.origem === o.i ? c.s[0] : c.grade, borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: "right", color: c.tinta, fontSize: 12.5, formatter: (p) => {
          const o = ori[p.dataIndex]; return `${P.int(o.leads)} leads  {f|${o.vendas} vendas, ${P.pct(o.taxa, 1)}}`; },
          rich: { f: { color: c.tinta2, fontSize: 12 } } } }],
    }));
    const melhor = ori.reduce((m, o) => (o.taxa > m.taxa ? o : m)), maior = ori[ori.length - 1];
    document.getElementById("ori-sub").innerHTML = melhor.i === maior.i ? "Leads por origem e quantos viraram venda. Clique para filtrar."
      : `<b>${melhor.nome}</b> traz poucos leads, mas ${P.pct(melhor.taxa, 0)} viram venda. No ${maior.nome}, só ${P.pct(maior.taxa, 1)}. Clique para filtrar.`;
    P.tabela("ori", ["Origem", "Leads", "Vendas", "Viram venda"], ori.slice().reverse().map((o) => [o.nome, P.int(o.leads), o.vendas, P.pct(o.taxa)]), [1, 2, 3]);

    // ---- vendas por mês
    const porMes = Array(12).fill(0);
    for (const u of vend) porMes[+u.data.slice(5, 7) - 1]++;
    const meses = P.MESES.slice(1);
    P.desenhar(gMes, Object.assign(P.base(c), {
      grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: c.grade, opacity: 0.5 } },
        valueFormatter: (v) => v + (v === 1 ? " unidade" : " unidades") }),
      xAxis: P.eixoCat(c, meses),
      yAxis: P.eixoVal(c, (v) => v, { minInterval: 1 }),
      series: [{ type: "bar", barWidth: "46%", data: porMes.slice(1).map((v) => ({ value: v, itemStyle: { color: c.s[0], borderRadius: [4, 4, 0, 0] } })),
        label: { show: true, position: "top", color: c.tinta2, fontSize: 12 } }],
    }));
    const lanc = porMes[1] + porMes[2], lancB = porMes[5] + porMes[6];
    document.getElementById("mes-sub").textContent = `Os picos vêm logo depois de cada lançamento: torre A em fevereiro e torre B em junho. Fora deles, a média é de ${Math.round((vend.length - lanc - lancB) / 7)} unidades por mês.`;
    P.tabela("mes", ["Mês", "Unidades"], meses.map((m, i) => [m, porMes[i + 1]]), [1]);

    // ---- propostas paradas
    const par = D.paradas.filter((p) => !estado.torre || p.unidade.startsWith(estado.torre));
    document.getElementById("par-lista").innerHTML = par.map((p) =>
      `<li><span>${p.cliente} · ${p.unidade}<br><span class="fraco">Corretor: ${D.corretores[p.corretor]}</span></span><span class="etiqueta ${p.dias >= 14 ? "critico" : "atencao"}">${p.dias} dias</span></li>`).join("")
      || "<li>Nenhuma proposta parada.</li>";
    const valor = par.reduce((s, p) => { const [t, n] = p.unidade.split("-"); const u = D.unidades.find((x) => x.torre === t && x.andar === +n.slice(0, -2) && x.final === +n.slice(-2)); return s + (u ? u.preco : 0); }, 0);
    document.getElementById("par-frase").innerHTML = par.length
      ? `<strong>${P.brlK(valor)} em ${par.length} propostas</strong> esperando retorno. Ligue primeiro para quem está parado há mais tempo.` : "";
  }

  function mostrarDetalhe() {
    const el = document.getElementById("detalhe");
    if (!estado.unidade) { el.innerHTML = '<span class="fraco">Escolha um apartamento no espelho.</span>'; return; }
    const u = D.unidades.find((x) => codigo(x) === estado.unidade);
    const st = { vendida: "Vendida", reservada: "Reservada", disponivel: "Disponível" }[u.status];
    let extra = "";
    if (u.status === "vendida") {
      const d = new Date(u.data + "T12:00:00");
      extra = `<br>Vendida em ${d.getDate()} de ${P.MESES[d.getMonth()]} por ${P.brl.format(u.valor)}, cliente veio de ${D.origens[u.origem].toLowerCase()}, corretor ${D.corretores[u.corretor]}.`;
    } else if (u.status === "reservada") extra = `<br>Reservada pelo corretor ${D.corretores[u.corretor]}.`;
    el.innerHTML = `<b>Apartamento ${u.andar}${String(u.final).padStart(2, "0")}, torre ${u.torre}</b> · ${TIPOS[u.tipo]}, ${u.area} m² · <b>${st}</b><br><span class="fraco">Preço de tabela ${P.brl.format(u.preco)}</span>${extra}`;
  }

  document.getElementById("espelho").addEventListener("click", (e) => {
    const b = e.target.closest(".un"); if (!b) return;
    estado.unidade = estado.unidade === b.dataset.u ? null : b.dataset.u;
    document.querySelectorAll(".un").forEach((x) => x.setAttribute("aria-pressed", x.dataset.u === estado.unidade ? "true" : "false"));
    mostrarDetalhe();
  });
  gFun = P.grafico("g-fun"); gOri = P.grafico("g-ori"); gMes = P.grafico("g-mes");
  gOri.ch.on("click", (p) => { estado.origem = estado.origem === p.data.oi ? -1 : p.data.oi; atualizar(); });
  P.pilulas("f-torre", (v) => { estado.torre = v; estado.unidade = null; atualizar(); });
  selO.addEventListener("change", (e) => { estado.origem = +e.target.value; atualizar(); });
  document.getElementById("limpar").addEventListener("click", () => { estado.origem = -1; atualizar(); });
  P.aoTrocarTema = atualizar;
  estado.unidade = "A-1203";
  atualizar();
})();
