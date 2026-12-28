# Painéis de demonstração da Quilate Tech

Quatro painéis interativos para mostrar a clientes como ficaria o painel da empresa deles. Os dados são de empresas inventadas de Montes Claros (MG).

| Painel | A pergunta que ele responde |
| --- | --- |
| [Loja de utilidades](docs/loja/) | Quais dias vendem mais, que categoria puxa o faturamento e o que precisa repor |
| [Clínica médica](docs/clinica/) | Em que horário os pacientes mais faltam, quanto isso custa e quem confirmar amanhã |
| [Lançamento imobiliário](docs/imobiliaria/) | Quais apartamentos foram vendidos, de onde vem quem compra e quais propostas estão paradas |
| [Restaurante com delivery](docs/restaurante/) | Em que horário a entrega atrasa, qual canal vende mais e quais pratos saem |

## Como abrir

O site é estático: HTML, CSS e JavaScript, sem servidor. Fica publicado pelo GitHub Pages a partir da pasta `docs/`.

Para abrir no computador:

```
cd docs
python -m http.server 8000
```

Depois abra `http://localhost:8000` no navegador.

## O que cada painel tem

- Uma linha de filtros no topo que vale para a página inteira.
- Quatro números principais, com comparação com o período anterior quando faz sentido.
- Gráficos clicáveis: clicar numa barra filtra o resto do painel.
- Um botão "Ver tabela" em cada gráfico, com os mesmos números em tabela.
- Um quadro "o que fazer agora" com a ação que os números pedem.
- Tema claro e escuro, que segue o celular ou o computador da pessoa.

## Pastas

- `docs/` é o que vai para o ar. Cada painel tem `index.html`, `app.js` (os gráficos) e `dados.js` (os dados).
- `docs/assets/` tem o estilo comum (`base.css`), as funções comuns (`painel.js`), a biblioteca de gráficos e a fonte.
- `ferramentas/gerar_dados.py` cria os dados fictícios. Rode as ferramentas da pasta principal, por exemplo `python ferramentas/gerar_dados.py`. Rodar de novo gera exatamente os mesmos números, porque a semente é fixa.
- `ferramentas/olhar.py` tira prints de cada painel no computador e no celular e lista os erros do console.
- `ferramentas/testar.py` clica nos filtros e gráficos de cada painel e confere se nada quebra.

## Para usar com um cliente de verdade

Troque o `dados.js` do painel pelos números do cliente no mesmo formato (o formato está comentado no começo de cada `app.js`) e mude os textos do `index.html`.

## Peças de código aberto

- [Apache ECharts](https://echarts.apache.org/) 6.1, licença Apache 2.0 (`docs/assets/vendor/ECHARTS-LICENSE.txt`)
- [Mona Sans](https://github.com/github/mona-sans), licença SIL Open Font 1.1 (`docs/assets/fonts/MONA-SANS-OFL.txt`)
- Paleta das séries conferida para daltonismo com o validador da skill de visualização de dados do Claude.
