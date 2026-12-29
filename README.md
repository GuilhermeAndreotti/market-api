# Market API

API de um sistema para revendas de veículos: controla o estoque e publica os carros no Mercado Livre. Nasceu como meu TCC e foi reescrita na versão 2.0.

A interface fica em [market-tcc-app](https://github.com/GuilhermeAndreotti/market-tcc-app).

![Painel do Market, com o valor em estoque, as perguntas sem resposta e os carros há mais tempo no pátio](docs/images/painel.webp)

## O que ela faz

- **Estoque**: cadastro, busca, fotos, venda e desfazer venda.
- **Mercado Livre**: conecta a conta por OAuth, publica, atualiza e encerra anúncios, lista e responde perguntas.
- **Equipe**: um administrador principal cria os acessos e decide quem pode anunciar.
- **Modo simulado**: o padrão. O fluxo inteiro funciona sem conta e sem nenhuma requisição ao Mercado Livre.

## Rodar

Você precisa de Node 24+, Yarn 1 e Docker.

```bash
yarn
cp .env.example .env
sed -i "s/^JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 32)/" .env
docker compose up -d
yarn migration:run
yarn seed          # opcional: 10 veículos de demonstração
yarn start:dev
```

- API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/docs`
- Primeiro acesso: login `master`, senha `master`. O sistema obriga a trocar a senha antes de liberar o resto.

Para ver as telas, suba também o [front](https://github.com/GuilhermeAndreotti/market-tcc-app).

## Como o anúncio chega ao Mercado Livre

```mermaid
sequenceDiagram
  actor U as Usuário
  participant W as Front
  participant A as Market API
  participant M as Mercado Livre
  U->>W: Conectar conta
  W->>A: POST /api/integration/authorize
  A-->>W: endereço de autorização
  W->>M: usuário autoriza
  M-->>W: volta com code e state
  W->>A: POST /api/integration/connect
  A->>M: troca o code pelos tokens
  U->>W: Publicar anúncio
  W->>A: POST /api/vehicles/:id/listing/publish
  A->>M: cria o item e a descrição
  M-->>A: código e link do anúncio
```

Com `MERCADO_LIVRE_DRIVER=mock`, a parte do Mercado Livre é feita por um cliente em memória. Para usar uma conta real, siga o [roteiro da integração](docs/mercado-livre.md).

> [!IMPORTANT]
> A versão 2.0 ainda não foi testada contra a API real do Mercado Livre. O cliente real só foi testado com um servidor local.

## Tecnologias

Node 24, NestJS 12, TypeORM, PostgreSQL 18, Vitest e oxlint.

## Documentação

- [Índice](docs/README.md)
- [Histórico de mudanças](CHANGELOG.md)
- [Guia para agentes de código](AGENTS.md)

As fotos de demonstração vêm do Wikimedia Commons, com [autores e licenças](seed/CREDITOS.md).
