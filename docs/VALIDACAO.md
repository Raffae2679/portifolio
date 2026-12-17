# Validação do redesign

Data: 16 de dezembro de 2026.

## Resultado

Site executado em `http://localhost:5500` com Live Reload, recursos locais e bloqueio explícito dos arquivos privados.

Revisão visual e funcional realizada no Microsoft Edge headless, usando Chrome DevTools Protocol com Node nativo. Não foram instalados Playwright, Puppeteer, bibliotecas de animação, MCPs ou plugins.

## Testes realizados

- Reprodução manual do fluxo didático do DeflexAI, incluindo retorno ao início.
- Estudos de caso de DeflexAI, AutoDoc IT e Diário AT.
- Expansão das quatro experiências profissionais anteriores à FAB.
- Filtros do arquivo: 3 projetos frontend, 2 backend/automação e 2 de dados/IA.
- Estado dos filtros refletido na URL.
- Todas as seções em **320, 375, 390, 640, 768, 899, 900, 1024, 1440 e 1920 px**.
- Ausência de rolagem horizontal indesejada nas larguras testadas.
- Carregamento das imagens reais, atributos alternativos e dimensões.
- Navegação pelo teclado, ativação nativa com Espaço, Escape, retorno de foco e nomes na árvore de acessibilidade.
- `prefers-reduced-motion`: sem animações e sem rolagem suave.
- Cópia de e-mail e link alternativo.
- Verificação automatizada do contraste dos textos renderizados e seus fundos.
- URLs internas, fontes, scripts, estilos e currículo público com HTTP 200.
- Tentativas diretas e caminhos codificados para acessar documentos privados retornam HTTP 404.
- Funcionamento sem JavaScript: navegação visível e arquivo completo de projetos.
- Sem exceções JavaScript ou falhas de recursos nas páginas testadas.
- Currículo PDF revisado em duas páginas; texto selecionável e links presentes.
- Seis testes Python para semântica, política de publicação e proteção do servidor.

Comandos reproduzíveis:

```powershell
python -B -m unittest discover -s tests -p "test_*.py"
node tests/interface.cjs
```

## Revisão visual

Capturas reais examinadas em desktop, tablet e celular. Foram avaliados:

- Hero tipográfico e monograma RM personalizado, com composição diferente da abertura original.
- Vitrine ampla de pesquisa, interfaces reais de produtos e links compactos para projetos backend.
- Ritmo entre fundos grafite e petróleo, fotografia pessoal, timeline e formação.
- Legibilidade e reordenação dos elementos em telas pequenas.
- Estados abertos dos estudos de caso e da trajetória, sem sobreposição de controles.
- Ausência de gradientes decorativos, glassmorphism, emojis como ícones ou percentuais arbitrários de habilidade.

Fontes de revisão: skills `frontend-design`, `web-design-guidelines` e orientações de `security-best-practices` para JavaScript estático.

As capturas de validação ficam em `%LOCALAPPDATA%\Temp\opencode\portfolio-validation`.

## Desempenho: medição local

Na execução final isolada do teste automatizado, em perfil novo do Edge e rede local:

| Medida | Resultado |
|---|---|
| LCP observado | 356 ms |
| CLS observado | 0 |
| Long tasks observadas na janela inicial | 0 |
| Recursos iniciais, sem Live Reload | 13 |
| Transferência de recursos na janela inicial | aproximadamente 148 KB |

São observações de um carregamento local, sem simulação de CPU ou rede móvel. Não equivalem a dados de produção nem a uma promessa de Core Web Vitals.

Uma execução concorrente com a exportação do PDF teve recarregamento automático e maior LCP; ela não foi usada como referência de carregamento isolado.

**Lighthouse e INP de campo não foram medidos.** As metas propostas no planejamento não são apresentadas como pontuações obtidas.

## Links externos

As páginas de projetos, GitHub, GitHub Pages, Diário AT e Instagram responderam HTTP 200 na verificação. ESIG e EJECT foram verificadas durante o planejamento.

O LinkedIn recusa a verificação automatizada por HEAD com HTTP 405; o endereço preserva a URL informada no currículo. Deve ser conferido manualmente em uma sessão comum do navegador.

## Privacidade e publicação

- `Profile.pdf` permanece intacto na pasta de origem e não foi copiado para assets públicos.
- A captura legada `img-tt.png` não é usada nem exportada, pois exibe um token. Não foi testada a validade do token.
- Imagens de AutoDoc IT e Diário AT vieram de materiais públicos; não foi efetuado login.
- Descrições da FAB limitadas a competências e responsabilidades gerais.
- Exportação pública testada em `%LOCALAPPDATA%\Temp\opencode\portfolio-public`.
- O script de publicação usa uma lista de caminhos e extensões permitidos, e não sobrescreve uma pasta não vazia.
- Nenhuma publicação na internet foi realizada.

## Limites da validação

Não houve teste manual com leitor de tela, em aparelhos físicos ou em Safari/Firefox. O teste de contraste não é uma certificação completa de conformidade WCAG. Revisar o currículo público e os conteúdos em uma sessão comum antes da publicação final.
