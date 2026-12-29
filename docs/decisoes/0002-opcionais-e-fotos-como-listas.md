# 0002: Opcionais e fotos como listas

**Situação:** aceita em 2026-12-29

## Contexto

Cada opcional era uma coluna de texto com `"true"` ou `"false"`, e as fotos ocupavam quatro colunas. A conversão `Boolean("false")` resulta em `true`, e todos os opcionais iam como "Sim" para o anúncio.

## Decisão

`features` e `images` são colunas `text[]`. Os opcionais válidos ficam em `vehicle.catalog.ts`, com o nome exibido e o código do Mercado Livre. O front lê essa lista da API.

## Consequências

- Um opcional novo é uma linha no catálogo, sem migration e sem mexer no front.
- Remover um opcional do catálogo exige limpar os veículos que o usam.
