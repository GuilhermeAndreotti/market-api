# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), com [versionamento semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

## [2.0.0] - 2026-12-29

Reescrita da API. As rotas mudaram e exigem a versão 2.0 do front.

### Added

- Login com JWT. Todas as rotas exigem sessão, menos o próprio login.
- Permissões verificadas na API: administrador principal e "pode anunciar".
- Modo simulado do Mercado Livre (`MERCADO_LIVRE_DRIVER=mock`), que é o padrão.
- Venda de veículo, com data, e opção de desfazer.
- Rota de painel com valor em estoque e vendas do mês.
- Busca, ordenação e paginação de veículos.
- Envio de fotos para a própria API, sem depender do Firebase.
- Renovação automática do token do Mercado Livre antes de vencer.
- Dados de demonstração (`yarn seed`), `compose.yml`, Swagger, testes unitários e de ponta a ponta.
- Documentação em `docs/`, `AGENTS.md` e este changelog.

### Changed

- Código organizado por assunto em `src/modules`, com prefixo `/api` nas rotas.
- Anúncio separado do veículo, na tabela `listings`.
- Opcionais e fotos viraram listas, no lugar de cerca de 30 colunas de texto; ano, quilometragem e medidas viraram números.
- Tokens do Mercado Livre saíram da tabela `admin` para `mercado_livre_accounts`.
- O limite de anúncios no ar passou a ser configurável por `MERCADO_LIVRE_MAX_LISTINGS`.
- Variáveis de ambiente validadas na subida.
- Node 24, NestJS 12, TypeORM 1 e PostgreSQL 18.

### Fixed

- O login devolvia o hash da senha.
- Todo opcional ia como "Sim" para o Mercado Livre, mesmo desmarcado.
- Fotos e campos vazios iam como `undefined` ou `null` no anúncio.
- A renovação agendada do token quebrava quando não havia conta conectada.
- Reverter a migration de `publications` apagava a tabela `admin`.

### Removed

- Arquivos JSON de documentação em `src/api-doc`, substituídos pelo Swagger.

### Atualizar da 1.0

1. Faça backup do banco.
2. Preencha o `.env` com as variáveis novas; `JWT_SECRET` é obrigatória.
3. Rode `yarn migration:run`. Veículos, anúncios, equipe e tokens são convertidos.
4. Se o login `master` ainda usa a senha padrão, a troca será pedida no próximo acesso.

A migration falha se houver dois logins iguais, sem diferenciar maiúsculas de minúsculas. Corrija-os antes.

## [1.0.0] - 2025-09-13

Versão entregue no TCC: cadastro de veículos, administradores e publicação no Mercado Livre.
