import subprocess, sys, time
from playwright.sync_api import sync_playwright
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8766", "-d", "docs"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8)
passos = {
 "loja/": ["#f-periodo button[data-v='90']", "#f-periodo button[data-v='dez']", ("select", "#f-loja", "1"), ("chart", "g-cat"), "#limpar", ".ver-tabela"],
 "clinica/": ["#f-periodo button[data-v='tri']", ("select", "#f-med", "2"), ("chart", "g-med"), "#f-periodo button[data-v='antes']", ".ver-tabela"],
 "imobiliaria/": ["#f-torre button[data-v='B']", ".un", ("select", "#f-origem", "2"), ("chart", "g-ori"), "#f-torre button[data-v='']", ".ver-tabela"],
 "restaurante/": ["#f-canal button[data-v='1']", ("select", "#f-dia", "6"), "#f-canal button[data-v='0']", "#f-canal button[data-v='-1']", ".ver-tabela"],
}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for url, ps in passos.items():
            pg = b.new_page(viewport={"width": 1280, "height": 900}); erros = []
            pg.on("pageerror", lambda e: erros.append(str(e))); pg.on("console", lambda m: m.type == "error" and erros.append(m.text))
            pg.goto(f"http://localhost:8766/{url}", wait_until="networkidle"); pg.wait_for_timeout(500)
            for s in ps:
                if isinstance(s, tuple) and s[0] == "select": pg.select_option(s[1], s[2])
                elif isinstance(s, tuple) and s[0] == "chart":
                    bx = pg.locator("#" + s[1]).bounding_box(); pg.mouse.click(bx["x"] + bx["width"] * 0.45, bx["y"] + bx["height"] * 0.3)
                else: pg.locator(s).first.click()
                pg.wait_for_timeout(250)
            kp = pg.locator(".numero .valor").all_inner_texts()
            print(url, "erros:", erros or "nenhum", "| números:", kp)
            pg.close()
        b.close()
finally: srv.terminate()
