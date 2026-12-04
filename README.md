# Quiz ENEM Interativo

Projeto desenvolvido para o Curso Técnico em Informática da Escola Cidadã Integral Técnica Márcia Guedes Alcoforado de Carvalho.

O Quiz ENEM Interativo é uma aplicação web simples para revisão de conteúdos, com perguntas objetivas separadas por disciplina e um modo com questões misturadas. O projeto roda diretamente no navegador, sem necessidade de instalação ou servidor.

## Como abrir o jogo

1. Abra a pasta `jogo`.
2. Clique duas vezes em `index.html`.
3. Escolha entre jogar por disciplina ou responder questões misturadas.

Também existe um pacote pronto para entrega em:

`jogo/dist/quiz-enem-interativo.zip`

## Estrutura do projeto

```text
documentos/
  Documentacao-Completa-Quiz-ENEM.docx

jogo/
  index.html
  dados/
    perguntas.js
  fonte/
    css/
      estilos.css
    js/
      jogo.js
  recursos/
    home.png
    menu-quiz.png
    options.png
    settings-dark.png
    settings-default.png
    settings-muted-dark.png
    settings-muted.png
    subjects.png
  dist/
    quiz-enem-interativo.zip
```

## Documentação

A documentação completa do projeto está em:

`documentos/Documentacao-Completa-Quiz-ENEM.docx`

Ela inclui identificação institucional, objetivos, escopo, requisitos, tecnologias, arquitetura, banco de questões, testes, manutenção, limitações e referências.

## Conteúdo do quiz

O banco atual possui 420 questões, distribuídas igualmente entre 7 disciplinas:

- Língua Portuguesa
- Matemática
- Ciências
- História
- Geografia
- Filosofia
- Sociologia

As questões ficam em `jogo/dados/perguntas.js`.

## Tecnologias utilizadas

- HTML
- CSS
- JavaScript
- Imagens PNG
- Documento DOCX para a documentação

## Observações

- O jogo funciona localmente no navegador.
- Não há login, servidor ou banco de dados externo.
- As preferências de som, tema e histórico simples ficam salvas apenas no navegador do usuário.
- Para manter o projeto funcionando, não renomeie as pastas `dados`, `fonte` e `recursos`.

## Créditos, licenças e políticas

Consulte [CREDITOS_E_DIREITOS.md](CREDITOS_E_DIREITOS.md) para créditos, autoria, termos dos recursos de terceiros e observações sobre direitos de uso.