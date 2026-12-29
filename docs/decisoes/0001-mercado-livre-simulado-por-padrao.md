# 0001: Mercado Livre simulado por padrão

**Situação:** aceita em 2026-12-29

## Contexto

Na versão 1.0, só dava para ver o sistema funcionando com uma conta conectada, e testar significava criar anúncios de verdade.

## Decisão

O acesso passa por uma classe abstrata, `MercadoLivreClient`, com duas versões: `http` e `mock`. O padrão é `mock`.

## Consequências

- O projeto roda inteiro logo após o clone, e os testes não dependem da internet.
- Esquecer a configuração nunca publica nada por engano.
- O simulador aceita coisas que o Mercado Livre pode recusar. O [roteiro de teste](../mercado-livre.md#roteiro-de-teste) cobre essa diferença.
