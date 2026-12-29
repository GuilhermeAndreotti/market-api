# 0003: Anúncio separado do veículo

**Situação:** aceita em 2026-12-29

## Contexto

Título, descrição e código do anúncio ficavam na tabela de veículos. A tabela `publications` existia, mas não apontava para nenhum veículo.

## Decisão

A tabela `listings` guarda um anúncio por veículo, com situação `draft`, `active` ou `closed`. O preço continua no veículo, porque é um só.

## Consequências

- Dá para salvar um rascunho e republicar sem digitar o texto de novo.
- Só o último anúncio de cada veículo fica guardado; não há histórico.
