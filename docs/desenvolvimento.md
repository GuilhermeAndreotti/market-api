# Desenvolvimento

A instalação está no [README](../README.md#rodar). Todas as variáveis estão comentadas no [`.env.example`](../.env.example).

## Comandos

| Comando | Para quê |
| --- | --- |
| `yarn start:dev` | Rodar com recarga automática |
| `yarn test` | Testes unitários, sem banco |
| `yarn test:e2e` | Testes de ponta a ponta; exige o Postgres do `compose.yml` |
| `yarn typecheck`, `yarn lint`, `yarn format` | Tipos, regras e formatação |
| `yarn migration:run`, `migration:revert`, `migration:show` | Migrations |
| `yarn seed` | Dados de demonstração, só em banco sem veículos e no modo simulado |

## Testes

- Os de ponta a ponta apagam e recriam o banco `market_test`, passam pelas migrations e exercitam as rotas.
- O cliente real do Mercado Livre é testado contra um servidor local. Nenhum teste acessa a internet.

## Criar uma migration

```bash
yarn build
yarn typeorm migration:generate src/database/migrations/nome-da-mudanca
```

Revise o SQL gerado e complete o `down`.

## Colocar em um servidor

1. `yarn install --frozen-lockfile`, `yarn migration:run` e `yarn start:prod`.
2. Defina `JWT_SECRET`, `API_PUBLIC_URL`, `FRONT_END_URL` e a senha do banco.
3. Guarde a pasta de `UPLOADS_DIR` em disco permanente e inclua-a no backup.
4. Use HTTPS e rode **uma instância só**: a trava de publicação fica em memória.
5. Atrás de um proxy, o limite de tentativas de login conta todos os acessos como um IP só, até que o `trust proxy` do Express seja configurado.
6. Troque a senha do login `master` antes de expor o endereço.
