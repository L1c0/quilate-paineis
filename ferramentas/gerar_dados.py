"""Gera os dados fictícios dos 4 painéis da vitrine Quilate Tech.
Empresas inventadas, cenário de Montes Claros (MG). Semente fixa para o resultado se repetir."""
import json, math, random
from datetime import date, timedelta

random.seed(2026)
INICIO, FIM = date(2026, 1, 2), date(2026, 12, 27)
FERIADOS = {date(2026, 2, 16), date(2026, 2, 17), date(2026, 4, 3), date(2026, 4, 21), date(2026, 5, 1),
            date(2026, 6, 4), date(2026, 9, 7), date(2026, 10, 12), date(2026, 11, 2), date(2026, 11, 20),
            date(2026, 12, 25)}

def dias():
    d = INICIO
    while d <= FIM:
        yield d
        d += timedelta(days=1)

def r2(x):
    return round(x, 2)

def salvar(nome, obj):
    with open(f"docs/{nome}/dados.js", "w", encoding="utf-8") as f:
        f.write("window.DADOS = " + json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + ";\n")

# ------------------------------------------------------------------ loja
def loja():
    lojas = ["Centro", "Major Prates"]
    cats = {
        "Cozinha": ["Panela de pressão 4,5 L", "Jogo de facas", "Pote hermético 1 L", "Garrafa térmica 1 L", "Forma de bolo", "Escorredor de louça"],
        "Limpeza": ["Rodo 40 cm", "Balde 12 L", "Pano de chão", "Vassoura de pelo", "Kit pá e escova", "Esponja (pacote 4)"],
        "Papelaria": ["Caderno 10 matérias", "Caneta azul (cx 50)", "Mochila escolar", "Estojo", "Cola branca 90 g", "Papel A4 (resma)"],
        "Festa": ["Balão nº 9 (50 un)", "Bandeirinha junina", "Prato descartável", "Vela de aniversário", "Toalha de TNT", "Copo 300 ml (100 un)"],
        "Presentes": ["Caneca de porcelana", "Porta-retrato", "Jogo americano", "Vaso de cerâmica", "Kit toalhas", "Luminária de mesa"],
        "Ferramentas": ["Jogo de chaves", "Martelo", "Trena 5 m", "Fita isolante", "Lâmpada LED 9 W", "Extensão 3 m"],
    }
    preco = {"Cozinha": 54, "Limpeza": 21, "Papelaria": 26, "Festa": 14, "Presentes": 47, "Ferramentas": 33}
    def saz(cat, d):
        m, dia = d.month, d.day
        f = 1.0
        if m == 12: f *= 1.55 + (0.5 if dia >= 15 else 0)
        if m == 11 and dia >= 20: f *= 1.25  # black friday local
        if cat == "Papelaria" and (m == 1 and dia > 15 or m == 2): f *= 2.6
        if cat == "Festa" and m == 6: f *= 3.1
        if cat == "Festa" and m == 7 and dia < 15: f *= 1.7
        if cat == "Presentes" and m == 5 and dia <= 10: f *= 2.4
        if cat == "Presentes" and m == 12: f *= 1.6
        if m in (3, 4): f *= 0.86
        if dia >= 5 and dia <= 10: f *= 1.12  # salário
        return f
    reajuste = date(2026, 8, 3)
    linhas, cupons = [], []
    for d in dias():
        wd = d.weekday()
        for li, lj in enumerate(lojas):
            if d in FERIADOS or (wd == 6 and lj == "Major Prates"):
                continue
            base_loja = 1.0 if lj == "Centro" else 0.62
            dia_f = {0: 0.85, 1: 0.9, 2: 0.95, 3: 1.0, 4: 1.15, 5: 1.35, 6: 0.45}[wd]
            if lj == "Major Prates" and date(2026, 3, 9) <= d <= date(2026, 3, 13):
                continue  # reforma do piso
            total_cup = 0
            for ci, cat in enumerate(cats):
                lam = 9.5 * base_loja * dia_f * saz(cat, d) * random.uniform(0.7, 1.3)
                itens = max(0, int(random.gauss(lam, lam ** 0.5)))
                if itens == 0:
                    continue
                p = preco[cat] * (1.06 if d >= reajuste else 1) * random.uniform(0.85, 1.18)
                linhas.append([d.toordinal() - INICIO.toordinal(), li, ci, itens, r2(itens * p)])
                total_cup += itens
            cupons.append([d.toordinal() - INICIO.toordinal(), li, max(1, int(total_cup / random.uniform(1.6, 2.1)))])
    # produtos: participação de cada item dentro da categoria
    produtos = []
    ultimo = max(l[0] for l in linhas)
    itens_30 = [0] * len(cats)
    for l in linhas:
        if l[0] > ultimo - 30: itens_30[l[2]] += l[3]
    cobertura = [0, 1.5, 2.4, 4, 6, 9, 13, 16, 19, 23, 27, 31, 36, 42, 48, 55, 60]
    for ci, (cat, itens) in enumerate(cats.items()):
        pesos = [random.uniform(0.4, 2.2) for _ in itens]
        s = sum(pesos)
        for pi, nome in enumerate(itens):
            por_dia = itens_30[ci] * pesos[pi] / s / 30
            minimo = max(6, round(por_dia * 10))  # mínimo = 10 dias de venda
            dias_estoque = random.choice(cobertura)
            produtos.append({"nome": nome, "cat": ci, "peso": round(pesos[pi] / s, 4),
                             "estoque": round(por_dia * dias_estoque), "minimo": minimo})
    return {"empresa": "Casa Pequi Utilidades", "inicio": INICIO.isoformat(), "lojas": lojas, "cats": list(cats),
            "linhas": linhas, "cupons": cupons, "produtos": produtos}

# ------------------------------------------------------------------ clínica
def clinica():
    medicos = [
        {"nome": "Dra. Helena Prates", "esp": "Clínica geral", "dias": [0, 1, 2, 3, 4], "h": [8, 9, 10, 11, 14, 15, 16, 17], "part": 180},
        {"nome": "Dr. Rafael Antunes", "esp": "Cardiologia", "dias": [0, 2, 4], "h": [8, 9, 10, 11, 13, 14, 15], "part": 320},
        {"nome": "Dra. Marina Lacerda", "esp": "Pediatria", "dias": [1, 2, 3, 5], "h": [8, 9, 10, 11, 14, 15, 16], "part": 250},
        {"nome": "Dr. Otávio Freire", "esp": "Ortopedia", "dias": [1, 3], "h": [13, 14, 15, 16, 17, 18], "part": 290},
    ]
    # agregado: [mes, dia_semana, hora, medico, convenio(0 part,1 conv), agendadas, realizadas, faltas, receita, vagas]
    agg = {}
    for d in dias():
        if d in FERIADOS: continue
        wd = d.weekday()
        ferias = {2: (date(2026, 7, 13), date(2026, 7, 24)), 1: (date(2026, 1, 5), date(2026, 1, 16))}
        for mi, m in enumerate(medicos):
            if wd not in m["dias"]: continue
            if mi in ferias and ferias[mi][0] <= d <= ferias[mi][1]: continue
            for h in m["h"]:
                if wd == 5 and h >= 12: continue
                for _slot in range(2):  # 2 consultas por hora
                    k_vaga = (d.month, wd, h, mi)
                    procura = [0.9, 0.95, 0.8, 0.64][mi] + (0.08 if d.month in (5, 6, 7) and mi == 2 else 0) - (0.12 if d.month == 12 and d.day > 18 else 0)
                    if random.random() > procura:
                        agg.setdefault((d.month, wd, h, mi, 0), [0, 0, 0, 0.0, 0])[4] += 1
                        continue
                    conv = 1 if random.random() < 0.58 else 0
                    p_falta = 0.08 + (0.07 if h in (8, 17, 18) else 0) + (0.05 if wd == 0 else 0) + (0.04 if wd == 4 and h >= 15 else 0) + (0.05 if conv else 0)
                    if mi == 2: p_falta -= 0.03
                    if d >= date(2026, 9, 1): p_falta *= 0.55  # começou a confirmação por WhatsApp
                    falta = random.random() < p_falta
                    cancel = (not falta) and random.random() < 0.04
                    a = agg.setdefault((d.month, wd, h, mi, conv), [0, 0, 0, 0.0, 0])
                    a[0] += 1; a[4] += 1
                    if falta: a[2] += 1
                    elif not cancel:
                        a[1] += 1
                        a[3] += m["part"] if not conv else random.choice([92, 95, 98, 104])
    linhas = [[k[0], k[1], k[2], k[3], k[4], v[0], v[1], v[2], r2(v[3]), v[4]] for k, v in sorted(agg.items())]
    amanha = [
        {"hora": "08:00", "paciente": "Joana M.", "medico": 2, "faltas": 2},
        {"hora": "08:30", "paciente": "Cleber S.", "medico": 0, "faltas": 3},
        {"hora": "09:00", "paciente": "Edna R.", "medico": 2, "faltas": 1},
        {"hora": "10:30", "paciente": "Wesley P.", "medico": 0, "faltas": 2},
        {"hora": "14:00", "paciente": "Luana F.", "medico": 0, "faltas": 1},
        {"hora": "15:30", "paciente": "Geraldo A.", "medico": 3, "faltas": 4},
        {"hora": "16:30", "paciente": "Tainá B.", "medico": 0, "faltas": 2},
    ]
    return {"empresa": "Clínica Vida Norte", "medicos": [{k: m[k] for k in ("nome", "esp")} for m in medicos],
            "linhas": linhas, "amanha": amanha, "confirmacao_desde": 9}

# ------------------------------------------------------------------ imobiliária
def imob():
    origens = ["Instagram", "Google", "Indicação", "Plantão de vendas", "Portal imobiliário"]
    corretores = ["Patrícia", "Anderson", "Rosângela", "Felipe"]
    unidades = []
    lanc = date(2026, 2, 9)
    for ti, torre in enumerate(["A", "B"]):
        for andar in range(1, 13):
            for final in range(1, 5):
                tipo = 0 if final in (2, 3) else 1
                area = 58 if tipo == 0 else 74
                preco = (342000 if tipo == 0 else 438000) * (1 + 0.011 * (andar - 1)) * (1.03 if ti == 0 else 1)
                if andar >= 10: preco *= 1.02
                p_vend = 0.62 + 0.02 * andar - (0.18 if ti == 1 else 0) + (0.05 if tipo == 0 else 0)
                u = {"torre": torre, "andar": andar, "final": final, "tipo": tipo, "area": area, "preco": round(preco, -2)}
                r = random.random()
                if r < p_vend:
                    # torre A lançada em fev, torre B em jun: cada uma vende forte nos primeiros 60 dias
                    ini_t = lanc if ti == 0 else date(2026, 6, 1)
                    resto = (FIM - ini_t).days
                    dia = random.randint(0, 60) if random.random() < 0.42 else random.randint(45, resto)
                    dv = min(date(2026, 12, 22), ini_t + timedelta(days=dia))
                    u.update(status="vendida", data=dv.isoformat(), origem=random.choices(range(5), [0.27, 0.18, 0.24, 0.2, 0.11])[0],
                             corretor=random.randrange(4), valor=round(u["preco"] * random.uniform(0.95, 0.99), -2))
                elif r < p_vend + 0.1:
                    u.update(status="reservada", origem=random.randrange(5), corretor=random.randrange(4))
                else:
                    u.update(status="disponivel")
                unidades.append(u)
    paradas = [
        {"cliente": "Marcos e Sueli V.", "unidade": "A-704", "dias": 18, "corretor": 0},
        {"cliente": "Diego C.", "unidade": "B-302", "dias": 15, "corretor": 1},
        {"cliente": "Fernanda L.", "unidade": "A-1103", "dias": 14, "corretor": 2},
        {"cliente": "Rogério T.", "unidade": "B-501", "dias": 12, "corretor": 3},
        {"cliente": "Kelly e Bruno A.", "unidade": "B-904", "dias": 11, "corretor": 0},
    ]
    # quem tem proposta parada ainda não comprou: a unidade fica reservada
    for pp in paradas:
        t, n = pp["unidade"].split("-")
        for u in unidades:
            if u["torre"] == t and u["andar"] == int(n[:-2]) and u["final"] == int(n[-2:]):
                for k in ("data", "valor"): u.pop(k, None)
                u.update(status="reservada", corretor=pp["corretor"], origem=u.get("origem", 0))
    # leads por mês e origem, com etapa máxima alcançada
    leads = []  # [mes, origem, etapa(0 lead..4 venda)]
    vendas_mes_origem = {}
    for u in unidades:
        if u["status"] == "vendida":
            m = int(u["data"][5:7]); vendas_mes_origem[(m, u["origem"])] = vendas_mes_origem.get((m, u["origem"]), 0) + 1
    taxa = {0: (0.42, 0.33, 0.30), 1: (0.48, 0.38, 0.35), 2: (0.75, 0.62, 0.55), 3: (0.82, 0.58, 0.48), 4: (0.30, 0.25, 0.28)}
    vol = {0: 46, 1: 31, 2: 9, 3: 14, 4: 23}
    for m in range(2, 13):
        for o in range(5):
            n = int(vol[o] * (1.6 if m in (2, 3) else 1) * (0.85 if m == 12 else 1) * random.uniform(0.75, 1.3))
            vendas = vendas_mes_origem.get((m, o), 0)
            for i in range(n):
                etapa = 0
                if random.random() < taxa[o][0]:
                    etapa = 1
                    if random.random() < taxa[o][1]:
                        etapa = 2
                        if random.random() < taxa[o][2]: etapa = 3
                leads.append([m, o, etapa])
            for _ in range(vendas): leads.append([m, o, 4])
    return {"empresa": "Residencial Ipê do Norte", "construtora": "Construtora Vereda", "origens": origens,
            "corretores": corretores, "unidades": unidades, "leads": leads, "paradas": paradas}

# ------------------------------------------------------------------ restaurante
def restaurante():
    canais = ["Salão", "App de delivery", "WhatsApp"]
    pratos = ["Feijão tropeiro", "Arroz com pequi", "Frango caipira", "Carne de sol com mandioca", "Escondidinho",
              "Tilápia grelhada", "Marmitex executivo", "Pastel de angu", "Caldo de mocotó", "Pudim"]
    preco_p = [38, 42, 44, 56, 36, 49, 24, 18, 22, 14]
    peso_p = [1.6, 1.2, 1.1, 1.0, 0.9, 0.6, 2.4, 0.7, 0.4, 0.8]
    ini = date(2026, 10, 5)  # 12 semanas
    linhas = []  # [dia, slot(meia hora desde 0h), canal, pedidos, receita, tempo_medio, atrasados]
    pratos_cnt = [0] * len(pratos)
    d = ini
    while d <= FIM:
        wd = d.weekday()
        fechado = wd == 0 or d == date(2026, 12, 25)
        if not fechado:
            for slot in range(20, 46):  # 10h às 23h
                h = slot / 2
                almoco = math.exp(-((h - 12.4) ** 2) / 0.9)
                jantar = math.exp(-((h - 19.9) ** 2) / 1.3) * (1.5 if wd in (4, 5) else 0.9 if wd == 6 else 1.0)
                if wd == 6: almoco *= 1.45
                for ci, canal in enumerate(canais):
                    f = [1.0, 0.75, 0.45][ci]
                    if ci == 0 and h > 21.5: f *= 0.5
                    if ci == 1: f *= 1.0 + 0.6 * (h >= 18)
                    lam = 7.5 * f * (almoco + jantar * (0.6 if ci == 0 else 1.1))
                    if d >= date(2026, 12, 1): lam *= 1.12
                    n = max(0, int(random.gauss(lam, lam ** 0.5))) if lam > 0.3 else (1 if random.random() < lam else 0)
                    if n == 0: continue
                    ticket = [62, 54, 48][ci] * random.uniform(0.85, 1.2)
                    carga = n / 9
                    tempo = (14 if ci == 0 else 26) + carga * (5 if ci else 3) + random.uniform(-3, 4)
                    if wd == 4 and 19 <= h <= 20.5 and ci: tempo += 9
                    atras = 0 if ci == 0 else sum(1 for _ in range(n) if random.gauss(tempo, 6) > 40)
                    linhas.append([(d - ini).days, slot, ci, n, r2(n * ticket), round(tempo, 1), atras])
                    for _ in range(n):
                        pratos_cnt[random.choices(range(len(pratos)), peso_p)[0]] += 1
        d += timedelta(days=1)
    return {"empresa": "Pequizeiro Cozinha Mineira", "inicio": ini.isoformat(), "canais": canais,
            "linhas": linhas, "pratos": [{"nome": p, "qtd": pratos_cnt[i], "preco": preco_p[i]} for i, p in enumerate(pratos)]}

if __name__ == "__main__":
    import os
    for n in ("loja", "clinica", "imobiliaria", "restaurante"):
        os.makedirs(f"docs/{n}", exist_ok=True)
    salvar("loja", loja()); salvar("clinica", clinica()); salvar("imobiliaria", imob()); salvar("restaurante", restaurante())
    for n in ("loja", "clinica", "imobiliaria", "restaurante"):
        print(n, os.path.getsize(f"docs/{n}/dados.js") // 1024, "KB")
