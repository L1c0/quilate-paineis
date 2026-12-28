(function () {
  const D = window.DADOS, P = window.Painel;
  // linha: [mes, dia_semana, hora, medico, convenio, agendadas, realizadas, faltas, receita, vagas]
  const estado = { periodo: "ano", med: -1 };
  const sel = document.getElementById("f-med");
  D.medicos.forEach((m, i) => sel.insertAdjacentHTML("beforeend", `<option value="${i}">${m.nome} (${m.esp})</option>`));

  const meses = (p) => (p === "tri" ? [10, 12] : p === "antes" ? [1, 8] : [1, 12]);
  const naSel = (l, a, b) => l[0] >= a && l[0] <= b && (estado.med < 0 || l[3] === estado.med);
  function somar(a, b, f) {
    const t = { ag: 0, re: 0, fa: 0, rec: 0, va: 0 };
    for (const l of D.linhas) if (naSel(l, a, b) && (!f || f(l))) { t.ag += l[5]; t.re += l[6]; t.fa += l[7]; t.rec += l[8]; t.va += l[9]; }
    return t;
  }
  // degradê de "ruim": um só tom (laranja), do claro ao escuro
  const rampaRuim = () => P.escuro()
    ? ["#2a1d17", "#6e3214", "#b0491a", "#e76624", "#f8b48f"] : ["#fdeee5", "#f9c3a5", "#f4955f", "#d9561c", "#8f3511"];

  let gMapa, gMes, gMed, gFat;
  function atualizar() {
    const c = P.cores();
    const [a, b] = meses(estado.periodo);
    const t = somar(a, b);
    const comparar = estado.periodo !== "ano";
    const outro = estado.periodo === "tri" ? somar(1, 8) : estado.periodo === "antes" ? somar(10, 12) : null;
    const nomeOutro = estado.periodo === "tri" ? "jan a ago" : "out a dez";
    document.getElementById("k-real").textContent = P.int(t.re);
    document.getElementById("k-real-n").textContent = `de ${P.int(t.ag)} agendadas`;
    document.getElementById("k-falta").textContent = P.pct(t.fa / t.ag);
    document.getElementById("k-falta-n").innerHTML = comparar
      ? `era ${P.pct(outro.fa / outro.ag)} de ${nomeOutro}` : `${P.int(t.fa)} faltas no ano`;
    document.getElementById("k-ocup").textContent = P.pct(t.ag / t.va, 0);
    document.getElementById("k-ocup-n").textContent = `${P.int(t.va - t.ag)} horários ficaram vazios`;
    document.getElementById("k-fat").textContent = P.brlK(t.rec);
    const perdido = t.fa * (t.rec / t.re);
    document.getElementById("k-fat-n").innerHTML = `as faltas custaram cerca de <span class="desce">${P.brlK(perdido)}</span>`;
    document.getElementById("limpar").hidden = estado.med < 0;
    sel.value = estado.med;

    // ---- mapa dia x hora
    const horas = [8, 9, 10, 11, 13, 14, 15, 16, 17, 18];
    const dias = [0, 1, 2, 3, 4, 5];
    const cel = new Map();
    for (const l of D.linhas) if (naSel(l, a, b)) {
      const k = l[1] + "-" + l[2];
      const v = cel.get(k) || [0, 0]; v[0] += l[5]; v[1] += l[7]; cel.set(k, v);
    }
    const dados = [];
    for (const [k, v] of cel) {
      const [d, h] = k.split("-").map(Number);
      const hi = horas.indexOf(h);
      if (hi < 0 || v[0] < 12) continue; // pouca consulta na célula: não dá para tirar conclusão
      dados.push([hi, d, +(100 * v[1] / v[0]).toFixed(1), v[0], v[1]]);
    }
    const pior = dados.slice().sort((x, y) => y[2] - x[2])[0];
    const est = P.estreito(gMapa);
    P.desenhar(gMapa, Object.assign(P.base(c), {
      grid: { left: 8, right: 12, top: 8, bottom: est ? 8 : 48, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { formatter: (p) => {
        const [hi, d, taxa, ag, fa] = p.data;
        return `${P.SEMANA[d]}, ${horas[hi]}h<br><b>${taxa.toLocaleString("pt-BR")}% de faltas</b><br>${fa} de ${ag} consultas`;
      } }),
      xAxis: P.eixoCat(c, horas.map((h) => h + "h"), { splitArea: { show: false }, axisLine: { show: false } }),
      yAxis: P.eixoCat(c, dias.map((d) => P.SEMANA[d]), { inverse: true, axisLine: { show: false }, axisLabel: { color: c.tinta, fontSize: 13 } }),
      visualMap: { min: 0, max: 30, show: !est, orient: "horizontal", left: "center", bottom: 0, itemWidth: 10, itemHeight: 140,
        text: ["30% ou mais", "0%"], textStyle: { color: c.tinta2, fontSize: 12 }, inRange: { color: rampaRuim() }, dimension: 2 },
      series: [{ type: "heatmap", data: dados, itemStyle: { borderColor: c.cartao, borderWidth: 3, borderRadius: 4 },
        label: { show: !est, fontSize: 12, formatter: (p) => Math.round(p.data[2]) + "%", color: c.tinta },
        emphasis: { itemStyle: { borderColor: c.tinta, borderWidth: 2 } } }],
    }));
    document.getElementById("mapa-sub").innerHTML = pior
      ? `O pior horário é <b>${P.SEMANA[pior[1]]} às ${horas[pior[0]]}h</b>: ${pior[2].toLocaleString("pt-BR")}% dos pacientes faltam. Células vazias: sem atendimento.`
      : "Sem dados suficientes.";
    P.tabela("mapa", ["Dia", "Hora", "Consultas", "Faltas", "% de faltas"],
      dados.slice().sort((x, y) => y[2] - x[2]).map((r) => [P.SEMANA[r[1]], horas[r[0]] + "h", r[3], r[4], r[2].toLocaleString("pt-BR") + "%"]), [2, 3, 4]);

    // ---- faltas por mês (sempre o ano todo, com o período marcado)
    const porMes = Array.from({ length: 12 }, () => [0, 0]);
    for (const l of D.linhas) if (estado.med < 0 || l[3] === estado.med) { porMes[l[0] - 1][0] += l[5]; porMes[l[0] - 1][1] += l[7]; }
    const taxas = porMes.map((m) => +(100 * m[1] / m[0]).toFixed(1));
    P.desenhar(gMes, Object.assign(P.base(c), {
      grid: { left: 8, right: 16, top: 44, bottom: 8, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "axis", axisPointer: { type: "line", lineStyle: { color: c.eixo } },
        valueFormatter: (v) => v.toLocaleString("pt-BR") + "% de faltas" }),
      xAxis: P.eixoCat(c, P.MESES, { boundaryGap: false }),
      yAxis: P.eixoVal(c, (v) => v + "%", { min: 0 }),
      series: [{
        type: "line", data: taxas, symbolSize: 8, showSymbol: true, lineStyle: { width: 2, color: c.s[1] }, itemStyle: { color: c.s[1] },
        label: { show: true, position: "top", fontSize: 11.5, color: c.tinta2, formatter: (p) => (p.dataIndex === 7 || p.dataIndex === 11 ? Math.round(p.value) + "%" : "") },
        markArea: { silent: true, itemStyle: { color: c.grade, opacity: 0.8 },
          label: { show: true, position: "insideTop", formatter: "Com confirmação\npor WhatsApp", color: c.tinta, fontSize: 12, lineHeight: 16 },
          data: [[{ xAxis: 8 }, { xAxis: 11 }]] },
      }],
    }));
    P.tabela("mes", ["Mês", "Agendadas", "Faltas", "% de faltas"], porMes.map((m, i) => [P.MESES[i], P.int(m[0]), P.int(m[1]), taxas[i].toLocaleString("pt-BR") + "%"]), [1, 2, 3]);

    // ---- ocupação por médico (ignora o filtro de médico, para comparar)
    const occ = D.medicos.map((m, i) => {
      let ag = 0, va = 0;
      for (const l of D.linhas) if (l[3] === i && l[0] >= a && l[0] <= b) { ag += l[5]; va += l[9]; }
      return { nome: m.nome, esp: m.esp, i, v: ag / va, vazios: va - ag };
    }).sort((x, y) => x.v - y.v);
    P.desenhar(gMed, Object.assign(P.base(c), {
      grid: { left: 8, right: 52, top: 8, bottom: 4, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "item", formatter: (p) => {
        const o = occ[p.dataIndex]; return `${o.nome}<br>${o.esp}<br><b>${P.pct(o.v, 0)} da agenda ocupada</b><br>${P.int(o.vazios)} horários vazios`; } }),
      xAxis: P.eixoVal(c, (v) => Math.round(v * 100) + "%", { max: 1, interval: 0.25, axisLabel: { show: !P.estreito(gMed), color: c.tinta2, formatter: (v) => Math.round(v * 100) + "%" } }),
      yAxis: P.eixoCat(c, occ.map((o) => o.nome), { axisLabel: { color: c.tinta, fontSize: 13 } }),
      series: [{ type: "bar", barWidth: "52%", cursor: "pointer",
        data: occ.map((o) => ({ value: +o.v.toFixed(3), medIndex: o.i,
          itemStyle: { color: estado.med < 0 || estado.med === o.i ? c.s[0] : c.grade, borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: "right", fontSize: 12, color: c.tinta2, formatter: (p) => P.pct(p.value, 0) } }],
    }));
    P.tabela("med", ["Médico", "Especialidade", "Agenda ocupada", "Horários vazios"], occ.slice().reverse().map((o) => [o.nome, o.esp, P.pct(o.v, 0), P.int(o.vazios)]), [2, 3]);

    // ---- faturamento por mês, particular x convênio (empilhado: as partes somam o total)
    const fat = Array.from({ length: 12 }, () => [0, 0]);
    for (const l of D.linhas) if (estado.med < 0 || l[3] === estado.med) fat[l[0] - 1][l[4]] += l[8];
    const nomes = ["Particular", "Convênio"];
    const estF = P.estreito(gFat);
    P.desenhar(gFat, Object.assign(P.base(c), {
      grid: { left: 8, right: 16, top: 34, bottom: 8, containLabel: true },
      legend: { top: 0, left: 0, icon: "roundRect", itemWidth: 12, itemHeight: 12, textStyle: { color: c.tinta, fontSize: 13 } },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: c.grade, opacity: 0.5 } },
        valueFormatter: (v) => P.brl.format(v) }),
      xAxis: P.eixoCat(c, P.MESES),
      yAxis: P.eixoVal(c, (v) => P.brlK(v).replace("R$ ", "")),
      series: nomes.map((n, k) => ({
        name: n, type: "bar", stack: "t", barWidth: estF ? "62%" : "46%",
        itemStyle: { color: c.s[k === 0 ? 0 : 2], borderColor: c.cartao, borderWidth: 1, borderRadius: k === 1 ? [4, 4, 0, 0] : 0 },
        data: fat.map((m, i) => ({ value: Math.round(m[k]), itemStyle: i + 1 < a || i + 1 > b ? { opacity: 0.35 } : undefined })),
      })),
    }));
    const particular = fat.reduce((s, m) => s + m[0], 0), total = fat.reduce((s, m) => s + m[0] + m[1], 0);
    document.getElementById("fat-sub").textContent = `Consultas particulares são ${P.pct(particular / total, 0)} do faturamento, mesmo sendo menos da metade das consultas.`;
    P.tabela("fat", ["Mês", "Particular", "Convênio", "Total"], fat.map((m, i) => [P.MESES[i], P.brl.format(m[0]), P.brl.format(m[1]), P.brl.format(m[0] + m[1])]), [1, 2, 3]);

    // ---- amanhã
    const lista = D.amanha.filter((x) => estado.med < 0 || x.medico === estado.med);
    document.getElementById("amanha-lista").innerHTML = lista.map((x) => {
      const et = x.faltas >= 3 ? `<span class="etiqueta critico">Faltou ${x.faltas} vezes</span>` : `<span class="etiqueta atencao">Faltou ${x.faltas} ${x.faltas > 1 ? "vezes" : "vez"}</span>`;
      return `<li><span>${x.hora} · ${x.paciente}<br><span class="fraco">${D.medicos[x.medico].nome}</span></span>${et}</li>`;
    }).join("") || "<li>Nenhum paciente com histórico de falta amanhã.</li>";
    document.getElementById("amanha-frase").innerHTML = lista.length
      ? `<strong>${lista.length} ${lista.length > 1 ? "pacientes" : "paciente"}</strong> para confirmar por WhatsApp até as 17h. Se alguém desmarcar, dá tempo de encaixar outra pessoa.`
      : "";
  }

  gMapa = P.grafico("g-mapa"); gMes = P.grafico("g-mes"); gMed = P.grafico("g-med"); gFat = P.grafico("g-fat");
  gMed.ch.on("click", (p) => { const i = p.data.medIndex; estado.med = estado.med === i ? -1 : i; atualizar(); });
  P.pilulas("f-periodo", (v) => { estado.periodo = v; atualizar(); });
  sel.addEventListener("change", (e) => { estado.med = +e.target.value; atualizar(); });
  document.getElementById("limpar").addEventListener("click", () => { estado.med = -1; atualizar(); });
  P.aoTrocarTema = atualizar;
  atualizar();
})();
