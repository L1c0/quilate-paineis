(function () {
  const D = window.DADOS, P = window.Painel;
  // linha: [dia desde 5/10, meia hora (0 = 0h00), canal, pedidos, receita, tempo médio, entregas atrasadas]
  const inicio = new Date(D.inicio + "T12:00:00");
  const DIAS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
  const NOMES = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  const estado = { canal: -1, dia: 4 };
  const selD = document.getElementById("f-dia");
  [1, 2, 3, 4, 5, 6].forEach((d) => selD.insertAdjacentHTML("beforeend", `<option value="${d}" ${d === 4 ? "selected" : ""}>${NOMES[d][0].toUpperCase() + NOMES[d].slice(1)}</option>`));
  const hora = (s) => `${Math.floor(s / 2)}h${s % 2 ? "30" : ""}`;
  const noCanal = (l) => estado.canal < 0 || l[2] === estado.canal;
  const ULT = Math.max(...D.linhas.map((l) => l[0]));
  const diasAbertos = (dsem) => { const s = new Set(); for (const l of D.linhas) if (dsem == null || l[0] % 7 === dsem) s.add(l[0]); return s.size; };

  let gTempo, gRel, gCanal, gPratos;
  function atualizar() {
    const c = P.cores();
    let ped = 0, rec = 0, ent = 0, atr = 0, pedU = 0, recU = 0, pedA = 0, recA = 0;
    for (const l of D.linhas) {
      if (!noCanal(l)) continue;
      ped += l[3]; rec += l[4];
      if (l[2] > 0) { ent += l[3]; atr += l[6]; }
      if (l[0] > ULT - 28) { pedU += l[3]; recU += l[4]; } else if (l[0] > ULT - 56) { pedA += l[3]; recA += l[4]; }
    }
    document.getElementById("k-ped").textContent = P.int(ped);
    document.getElementById("k-ped-n").innerHTML = `${P.variacao(pedU, pedA)} nas últimas 4 semanas`;
    document.getElementById("k-fat").textContent = P.brlK(rec);
    document.getElementById("k-fat-n").innerHTML = `${P.variacao(recU, recA)} nas últimas 4 semanas`;
    document.getElementById("k-tic").textContent = P.brl.format(rec / ped);
    document.getElementById("k-tic-n").textContent = estado.canal < 0 ? "salão, app e WhatsApp juntos" : D.canais[estado.canal];
    if (estado.canal === 0) {
      document.getElementById("k-atr").textContent = "–";
      document.getElementById("k-atr-n").textContent = "no salão não tem entrega";
    } else {
      document.getElementById("k-atr").textContent = P.pct(atr / ent);
      document.getElementById("k-atr-n").textContent = `${P.int(atr)} de ${P.int(ent)} entregas`;
    }

    // ---- tempo de entrega por horário: um dia em destaque, os outros em cinza
    const canaisEnt = estado.canal > 0 ? [estado.canal] : [1, 2];
    const slots = []; for (let s = 22; s <= 45; s++) slots.push(s);
    const porDia = {};
    for (const l of D.linhas) {
      if (!canaisEnt.includes(l[2])) continue;
      const d = l[0] % 7, k = d + "-" + l[1];
      const v = porDia[k] || [0, 0, 0]; v[0] += l[5] * l[3]; v[1] += l[3]; v[2] += l[6]; porDia[k] = v;
    }
    const serie = (d) => slots.map((s) => { const v = porDia[d + "-" + s]; return v && v[1] >= 8 ? +(v[0] / v[1]).toFixed(1) : null; });
    const outros = [1, 2, 3, 4, 5, 6].filter((d) => d !== estado.dia);
    const destaque = serie(estado.dia);
    const est = P.estreito(gTempo);
    P.desenhar(gTempo, Object.assign(P.base(c), {
      grid: { left: 8, right: est ? 12 : 70, top: 20, bottom: 8, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "axis", axisPointer: { type: "line", lineStyle: { color: c.eixo } },
        formatter: (ps) => {
          const p = ps.find((x) => x.seriesName === "destaque"); if (!p || p.value == null) return "";
          const v = porDia[estado.dia + "-" + slots[p.dataIndex]];
          return `${NOMES[estado.dia]}, ${hora(slots[p.dataIndex])}<br><b>${p.value.toLocaleString("pt-BR")} min em média</b><br>${v[2]} de ${v[1]} entregas passaram de 40 min`;
        } }),
      xAxis: P.eixoCat(c, slots.map(hora), { boundaryGap: false, axisLabel: { color: c.tinta2, fontSize: 12, interval: est ? 5 : 3 } }),
      yAxis: P.eixoVal(c, (v) => v + " min", { min: 20, max: 50 }),
      series: [
        ...outros.map((d) => ({ name: DIAS[d], type: "line", data: serie(d), showSymbol: false, connectNulls: false, silent: true,
          lineStyle: { width: 1.5, color: c.eixo }, itemStyle: { color: c.eixo }, z: 1,
          endLabel: { show: false } })),
        { name: "destaque", type: "line", data: destaque, showSymbol: false, symbolSize: 8, lineStyle: { width: 2.5, color: c.s[1] }, itemStyle: { color: c.s[1] }, z: 3,
          endLabel: { show: !est, formatter: NOMES[estado.dia], color: c.tinta, fontSize: 12.5, fontWeight: 600 },
          markLine: { silent: true, symbol: "none", lineStyle: { color: c.critico, width: 1, type: "solid" },
            label: { formatter: "40 min: atraso", position: "insideStartTop", color: c.critico, fontSize: 12 }, data: [{ yAxis: 40 }] } },
      ],
    }));
    let piorI = -1; destaque.forEach((v, i) => { if (v != null && (piorI < 0 || v > destaque[piorI])) piorI = i; });
    document.getElementById("tempo-sub").innerHTML = piorI < 0 ? "" :
      `Linha laranja: ${NOMES[estado.dia]}. Linhas cinza: os outros dias. O pior momento é <b>${hora(slots[piorI])}</b>, com ${destaque[piorI].toLocaleString("pt-BR")} min em média.`;
    P.tabela("tempo", ["Horário", ...[1, 2, 3, 4, 5, 6].map((d) => DIAS[d])], slots.map((s, i) => [hora(s), ...[1, 2, 3, 4, 5, 6].map((d) => {
      const v = serie(d)[i]; return v == null ? "–" : v.toLocaleString("pt-BR") + " min"; })]), [1, 2, 3, 4, 5, 6]);

    // ---- relógio: média de pedidos por meia hora no dia escolhido
    const n = diasAbertos(estado.dia);
    const rel = Array(48).fill(0);
    for (const l of D.linhas) if (noCanal(l) && l[0] % 7 === estado.dia) rel[l[1]] += l[3];
    const media = rel.map((v) => +(v / n).toFixed(1));
    const pico = media.indexOf(Math.max(...media));
    P.desenhar(gRel, Object.assign(P.base(c), {
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "item", formatter: (p) => `${hora(p.dataIndex)} às ${hora(p.dataIndex + 1)}<br><b>${p.value.toLocaleString("pt-BR")} pedidos em média</b>` }),
      polar: { radius: ["16%", "78%"], center: ["50%", "52%"] },
      angleAxis: { type: "category", data: media.map((_, i) => i), startAngle: 90, clockwise: true, boundaryGap: true,
        axisLine: { lineStyle: { color: c.eixo } }, axisTick: { show: false }, splitLine: { show: false },
        axisLabel: { color: c.tinta2, fontSize: 12, interval: 0, formatter: (v) => (+v % 6 === 0 ? (+v / 2) + "h" : "") } },
      radiusAxis: { axisLine: { show: false }, axisTick: { show: false }, axisLabel: { show: false }, splitLine: { lineStyle: { color: c.grade } } },
      series: [{ type: "bar", coordinateSystem: "polar", data: media.map((v, i) => ({ value: v, itemStyle: { color: i === pico ? c.s[1] : c.s[0] } })),
        barCategoryGap: "12%", itemStyle: { borderRadius: 2 } }],
      graphic: [{ type: "text", left: "center", top: "middle", style: { text: NOMES[estado.dia], fill: c.tinta, fontSize: 13, fontWeight: 600, align: "center",
        fontFamily: "Mona Sans, system-ui, sans-serif" } }],
    }));
    document.getElementById("rel-sub").innerHTML = `Média de pedidos a cada meia hora, como num relógio. Na ${NOMES[estado.dia]}, o pico é <b>${hora(pico)}</b> (barra laranja).`;
    P.tabela("rel", ["Horário", "Pedidos em média"], media.map((v, i) => [hora(i), v]).filter((r) => r[1] > 0).map((r) => [r[0], r[1].toLocaleString("pt-BR")]), [1]);

    // ---- canais por semana (empilhado: as partes somam o total da semana)
    const sem = Array.from({ length: Math.floor(ULT / 7) + 1 }, () => [0, 0, 0]);
    for (const l of D.linhas) sem[Math.floor(l[0] / 7)][l[2]] += l[3];
    const rot = sem.map((_, i) => { const d = new Date(inicio.getTime() + i * 7 * 864e5); return `${d.getDate()} ${P.MESES[d.getMonth()]}`; });
    const canais = estado.canal < 0 ? [0, 1, 2] : [estado.canal];
    const corCanal = [c.s[0], c.s[1], c.s[2]];
    P.desenhar(gCanal, Object.assign(P.base(c), {
      grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
      legend: { top: 0, left: 0, icon: "roundRect", itemWidth: 12, itemHeight: 12, textStyle: { color: c.tinta, fontSize: 13 } },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "axis", axisPointer: { type: "shadow", shadowStyle: { color: c.grade, opacity: 0.5 } },
        valueFormatter: (v) => P.int(v) + " pedidos" }),
      xAxis: P.eixoCat(c, rot, { axisLabel: { color: c.tinta2, fontSize: 12, interval: P.estreito(gCanal) ? 2 : 0 } }),
      yAxis: P.eixoVal(c, (v) => P.int(v)),
      series: canais.map((k, j) => ({ name: D.canais[k], type: "bar", stack: "t", barWidth: "56%", data: sem.map((s) => s[k]),
        itemStyle: { color: corCanal[k], borderColor: c.cartao, borderWidth: 1, borderRadius: j === canais.length - 1 ? [4, 4, 0, 0] : 0 } })),
    }));
    const app1 = sem[0][1] / (sem[0][0] + sem[0][1] + sem[0][2]), appN = sem[sem.length - 2][1] / (sem[sem.length - 2].reduce((a, b) => a + b, 0));
    document.getElementById("canal-sub").textContent = `O app de delivery responde por ${P.pct(appN, 0)} dos pedidos. A semana de 21 de dezembro teve o Natal fechado.`;
    P.tabela("canal", ["Semana de", ...D.canais, "Total"], sem.map((s, i) => [rot[i], ...s.map(P.int), P.int(s[0] + s[1] + s[2])]), [1, 2, 3, 4]);

    // ---- pratos
    const pr = D.pratos.slice().sort((a, b) => a.qtd - b.qtd);
    P.desenhar(gPratos, Object.assign(P.base(c), {
      grid: { left: 20, right: 120, top: 8, bottom: 4, containLabel: true },
      tooltip: Object.assign(P.base(c).tooltip, { trigger: "item", formatter: (p) => {
        const x = pr[p.dataIndex]; return `${x.nome}<br><b>${P.int(x.qtd)} pedidos</b><br>cerca de ${P.brlK(x.qtd * x.preco)}`; } }),
      xAxis: P.eixoVal(c, (v) => P.int(v), { show: false }),
      yAxis: P.eixoCat(c, pr.map((x) => x.nome), { axisLabel: { color: c.tinta, fontSize: 12.5 } }),
      series: [{ type: "bar", barWidth: "58%", data: pr.map((x) => ({ value: x.qtd, itemStyle: { color: c.s[0], borderRadius: [0, 4, 4, 0] } })),
        label: { show: true, position: "right", color: c.tinta, fontSize: 12, formatter: (p) => `${P.int(p.value)}  {f|${P.brlK(pr[p.dataIndex].qtd * pr[p.dataIndex].preco)}}`,
          rich: { f: { color: c.tinta2, fontSize: 12 } } } }],
    }));
    P.tabela("pratos", ["Prato", "Pedidos", "Preço", "Faturamento aproximado"], pr.slice().reverse().map((x) => [x.nome, P.int(x.qtd), P.brl.format(x.preco), P.brl.format(x.qtd * x.preco)]), [1, 2, 3]);

    // ---- ações (sempre sobre o delivery, que é onde está o atraso)
    const sexta = { e: 0, a: 0 };
    for (const l of D.linhas) if (l[2] > 0 && l[0] % 7 === 4 && l[1] >= 38 && l[1] <= 41) { sexta.e += l[3]; sexta.a += l[6]; }
    const resto = { e: ent ? 0 : 0, a: 0 };
    for (const l of D.linhas) if (l[2] > 0 && !(l[0] % 7 === 4 && l[1] >= 38 && l[1] <= 41)) { resto.e += l[3]; resto.a += l[6]; }
    const marmita = D.pratos.find((x) => x.nome.startsWith("Marmitex"));
    const almocoWpp = (() => { let a = 0, t = 0; for (const l of D.linhas) if (l[2] === 2) { t += l[3]; if (l[1] <= 27) a += l[3]; } return a / t; })();
    document.getElementById("acao-lista").innerHTML = [
      `<li><span><b>Mais um entregador na sexta, das 19h às 21h.</b><br><span class="fraco">${P.pct(sexta.a / sexta.e, 0)} das entregas desse horário passam de 40 min. No resto da semana são ${P.pct(resto.a / resto.e, 0)}.</span></span><span class="etiqueta critico">Urgente</span></li>`,
      `<li><span><b>Divulgar o marmitex no WhatsApp até as 11h.</b><br><span class="fraco">É o prato mais pedido (${P.int(marmita.qtd)} em 12 semanas) e ${P.pct(almocoWpp, 0)} dos pedidos do WhatsApp chegam no almoço.</span></span><span class="etiqueta atencao">Esta semana</span></li>`,
      `<li><span><b>Revisar o cardápio do caldo de mocotó.</b><br><span class="fraco">${P.int(D.pratos.find((x) => x.nome.startsWith("Caldo")).qtd)} pedidos em 12 semanas, o menor número do cardápio.</span></span><span class="etiqueta neutra">Quando der</span></li>`,
    ].join("");
  }

  gTempo = P.grafico("g-tempo"); gRel = P.grafico("g-rel"); gCanal = P.grafico("g-canal"); gPratos = P.grafico("g-pratos");
  P.pilulas("f-canal", (v) => { estado.canal = +v; atualizar(); });
  selD.addEventListener("change", (e) => { estado.dia = +e.target.value; atualizar(); });
  P.aoTrocarTema = atualizar;
  atualizar();
})();
