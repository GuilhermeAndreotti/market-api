# AGENTS.md

API de estoque para revendas de veículos, com publicação no Mercado Livre. O front fica em outro repositório, `market-tcc-app`.

## Regras obrigatórias

- **Nunca faça requisições ao Mercado Livre.** Trabalhe com `MERCADO_LIVRE_DRIVER=mock`; testes com a API real são feitos só pelo dono do projeto.
- Documentação, comentários, textos para o usuário e mensagens de erro em pt-BR. Nomes no código em inglês.
- Use `yarn` (versão 1).
- Não coloque tokens, senhas ou o conteúdo de `.env` em código, logs, testes ou documentação.
- Não edite migrations já aplicadas: crie outra.
- Não apague o volume do banco nem a pasta `uploads/` sem pedido explícito.
- Mudança visível para quem usa a API entra no `CHANGELOG.md`.

## Antes de alterar código

1. Leia o [índice da documentação](docs/README.md) e só o documento do assunto.
2. Siga a convenção que já existe no módulo vizinho.
3. Mudou o formato de uma resposta? O front também precisa mudar: `src/lib/types.ts` e `src/lib/api.ts`.

## Onde mexer

| Para mudar... | Comece por |
| --- | --- |
| Campos do veículo | `src/modules/vehicles/vehicle.entity.ts` e o DTO ao lado |
| Opcionais e listas de escolha | `src/modules/vehicles/vehicle.catalog.ts` |
| O que é enviado no anúncio | `src/modules/listings/listing.mapper.ts` |
| Publicar, atualizar e encerrar | `src/modules/listings/listings.service.ts` |
| Chamadas ao Mercado Livre | `src/modules/integration/client/` |
| Conta conectada e tokens | `src/modules/integration/integration.service.ts` |
| Sessão e permissões | `src/modules/auth/auth.guard.ts` |
| Variáveis de ambiente | `src/config/env.ts` e `.env.example` |
| Configuração global do Nest | `src/app.setup.ts` |
| Dados de demonstração | `src/database/seed/data.ts` |

## Invariantes essenciais

- **Toda rota é protegida** pelo guard global. Rota aberta precisa de `@Public()`; permissão, de `@Requires()`.
- **Mercado Livre só pelo `MercadoLivreClient`.** Método novo entra na classe abstrata, no `http` e no `mock`.
- **Um processo só**: a trava de publicação e a renovação do token vivem em memória.
- **O anúncio criado é gravado antes da descrição**, para não ficar órfão se a segunda chamada falhar.
- **Encerrar chama o Mercado Livre primeiro.** Se falhar, o sistema continua mostrando o anúncio no ar.
- **Erro 401 do Mercado Livre não vira 401 aqui**: o front entenderia como sessão expirada.
- **Não registre o erro inteiro do axios**: ele carrega token e `client_secret`.

## Detalhes que costumam confundir

- O projeto é ESM: imports relativos terminam em `.js`, mesmo apontando para `.ts`.
- `env.ts` importa `reflect-metadata` na primeira linha. Sem isso, números do `.env` não são convertidos.
- As migrations rodam a partir de `dist`; os scripts já compilam antes.
- `/uploads` fica fora do prefixo `/api`.
- No modo simulado, as respostas às perguntas somem quando a API reinicia.

## Validar

```bash
yarn typecheck && yarn lint && yarn test
docker compose up -d && yarn test:e2e
```

Os testes de ponta a ponta recriam o banco `market_test`; o banco `market` não é tocado.
