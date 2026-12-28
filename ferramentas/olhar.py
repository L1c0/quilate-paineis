"""Abre páginas do site num navegador sem janela, tira prints e lista erros do console.
Uso: python3 olhar.py caminho1 [caminho2 ...]   (ex.: loja/ ou loja/?escuro)"""
import sys, subprocess, time, os
from playwright.sync_api import sync_playwright

os.makedirs("prints", exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", "docs"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for alvo in sys.argv[1:]:
            escuro = alvo.endswith("?escuro")
            caminho = alvo.replace("?escuro", "")
            for nome, vp in (("desk", {"width": 1366, "height": 900}), ("cel", {"width": 390, "height": 844})):
                ctx = b.new_context(viewport=vp, device_scale_factor=1, color_scheme="dark" if escuro else "light")
                pg = ctx.new_page()
                erros = []
                pg.on("console", lambda m: m.type in ("error", "warning") and erros.append(m.text))
                pg.on("pageerror", lambda e: erros.append(str(e)))
                pg.goto(f"http://localhost:8765/{caminho}", wait_until="networkidle")
                pg.wait_for_timeout(1200)
                arq = f"prints/{caminho.strip('/').replace('/', '_') or 'inicio'}_{nome}{'_escuro' if escuro else ''}.png"
                pg.screenshot(path=arq, full_page=True)
                print(arq, "erros:", erros or "nenhum")
                ctx.close()
        b.close()
finally:
    srv.terminate()
