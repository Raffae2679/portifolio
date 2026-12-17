# Raffael Morais — Software & Infraestrutura

Portfólio estático em HTML, CSS e JavaScript, sem framework, pacote npm ou CDN em tempo de execução.

## Acompanhar localmente

Com Python 3 instalado, na raiz do projeto:

```powershell
python -B tools/dev_server.py
```

Abra **http://localhost:5500**. O Live Reload acompanha alterações nos arquivos públicos. Para outra porta, use `--port 5501`.

O servidor escuta somente em `127.0.0.1` e não é um servidor de produção.

**Não use `python -m http.server` na pasta de origem:** há um documento privado (`Profile.pdf`) e imagens históricas que não devem ser publicadas. O servidor fornecido usa uma lista explícita de arquivos permitidos e não expõe esses materiais.

## Publicar com segurança

Exporte os arquivos públicos para uma **pasta externa vazia**:

```powershell
python -B tools/publish.py "..\Portifolio-public"
```

Publique somente o conteúdo da pasta exportada em um host estático, como GitHub Pages, Netlify ou equivalente. Nunca publique a raiz inteira do projeto.

A exportação inclui `index.html`, `curriculo.html`, o PDF público e os diretórios de CSS, JavaScript, fontes e imagens curadas. Não inclui `Profile.pdf`, ferramentas, testes, materiais de trabalho nem as imagens legadas. Ela recusa sobrescrever uma pasta não vazia.

- `.gitignore` também exclui o PDF original e todas as imagens antigas fora de `src/img/portfolio/`.
- A captura antiga da Mini Twitter API não é utilizada: ela contém um token visível.
- O site não usa analytics, cookies, rastreamento, formulários ou chamadas a APIs externas.
- Conteúdo, imagens e fontes são servidos localmente. Links externos só são abertos por ação do visitante.
- A política CSP em `<meta>` restringe recursos à própria origem. Proteções como `frame-ancestors` devem ser configuradas como cabeçalhos no host escolhido, pois não funcionam via `<meta>`.

## Estrutura

```text
index.html                       Conteúdo, semântica, SEO e dados estruturados
curriculo.html                   Currículo público, acessível e imprimível
curriculo-raffael-morais.pdf      Currículo público de duas páginas
src/css/style.css               Tokens e composição visual
src/css/navbar.css              Navegação desktop/mobile
src/css/responsividade.css      Adaptações de layout
src/css/animation.css           Movimento e prefers-reduced-motion
src/css/curriculo.css           Leitura e impressão do currículo
src/js/mobile-navbar.js         Menu com teclado, Escape e estado ARIA
src/js/navbar-mudar-cor.js      Cabeçalho e indicação de seção
src/js/script.js                Pipeline, filtros, cópia e revelação de capítulos
src/fonts/                     Fontes WOFF2 e licenças SIL OFL
src/img/portfolio/             Somente recursos visuais revisados
tools/                        Servidor, exportação e utilitários de teste
tests/interface.cjs            Testes reais no navegador
docs/                         Fontes dos materiais e relatório de validação
```

Os demais arquivos em `src/img` foram preservados como material original, mas não são servidos nem exportados.

## Interações

- Estudos de caso com `<details>` nativo: acessíveis mesmo sem JavaScript.
- Arquivo de projetos com filtros: Todos, Frontend, Backend e Dados & IA. O filtro pode ser compartilhado por `?area=dados#lab`.
- Pipeline DeflexAI controlado pelo visitante: explicação didática, sem inferência nem métricas simuladas.
- Menu mobile operável por teclado, com Escape e foco visível.
- Cópia de e-mail, com alternativa pelo link `mailto:`.
- Conteúdo legível sem JavaScript; o arquivo completo de projetos permanece disponível.
- Movimento reduzido respeitado; sem cursor customizado, bloqueio de rolagem ou carregamento artificial.

## Currículo público

`curriculo.html` é uma nova versão resumida, não o PDF exportado do LinkedIn. A graduação em Engenharia da Computação está registrada como concluída, com colação prevista para 2027, conforme confirmação do autor.

Depois de editar o HTML ou o CSS do currículo, regenere o PDF com o servidor funcionando:

```powershell
node tools/export_cv.cjs
```

Requer Node 22+ e Microsoft Edge. Para usar Chrome ou outro caminho:

```powershell
$env:BROWSER_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
node tools/export_cv.cjs
```

O PDF é gerado a partir do HTML público local, não do `Profile.pdf`. Revise o conteúdo antes de uma publicação.

## Testes de interface

Testes de estrutura e proteção de arquivos (somente Python padrão):

```powershell
python -B -m unittest discover -s tests -p "test_*.py"
```

Com o servidor funcionando:

```powershell
node tests/interface.cjs
```

Os testes usam Chrome DevTools Protocol nativo, sem instalar Playwright ou Puppeteer. Requerem Node 22+ e Edge (ou `BROWSER_PATH`). Para outra URL local, defina `PORTFOLIO_URL`.

Verificam filtros, casos de projeto, pipeline, menu por teclado, movimento reduzido, cópia de e-mail, renderização em dez larguras, contraste textual, imagens, URLs locais, currículo, proteção de arquivos privados e funcionamento sem JavaScript.

As capturas ficam em `%LOCALAPPDATA%\Temp\opencode\portfolio-validation`, nunca no diretório publicado.

As medições locais emitidas pelo teste não substituem Lighthouse, avaliação manual por leitor de tela ou dados reais de Core Web Vitals.

## Conteúdo e manutenção

- O conteúdo principal permanece no HTML; não há dependência de JavaScript para indexação.
- Financefy não foi incluído, conforme informação de descontinuação.
- Diário AT utiliza informações e captura da apresentação pública. Nenhuma conta ou dado privado foi acessado.
- A experiência na FAB descreve competências gerais, sem topologia, configuração, nomes de sistemas internos ou informações operacionais.
- Não foram atribuídas quantidades de clientes, ganhos de produtividade ou métricas de produção aos projetos.
- O caso DeflexAI identifica a coautoria acadêmica e as limitações do estudo.
- Se houver domínio público definitivo, adicione a URL canônica e uma imagem social pública com URL absoluta. Não foi inventado um domínio.

Veja `docs/ASSETS.md` para a procedência dos recursos e `docs/VALIDACAO.md` para os resultados da revisão.
