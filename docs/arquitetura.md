# Arquitetura

## Módulos

Cada pasta de `src/modules` cuida de um assunto e tem o próprio controller, serviço, DTOs e entidade.

| Módulo | Responsabilidade |
| --- | --- |
| `auth` | Login, troca de senha, sessão e permissões |
| `admins` | Equipe |
| `vehicles` | Estoque e venda |
| `listings` | Anúncio de cada veículo |
| `questions` | Perguntas dos compradores |
| `integration` | Conta conectada, tokens e cliente do Mercado Livre |
| `uploads` | Fotos salvas em disco |
| `mail` | E-mail da senha provisória, pela Brevo |
| `dashboard` | Números do painel |

## Tabelas

```mermaid
erDiagram
  vehicles ||--o| listings : "tem"
  vehicles {
    uuid vehicle_id
    text_array features
    text_array images
    timestamptz sold_at
  }
  listings {
    uuid listing_id
    varchar status "draft, active, closed"
    varchar item_id "código no Mercado Livre"
    text last_error
  }
  admin {
    uuid admin_id
    boolean is_master
    boolean can_integrate
    boolean first_access
  }
  mercado_livre_accounts {
    varchar driver "mock ou http"
    varchar access_token
    varchar refresh_token
    timestamptz expires_at
  }
```

Os tokens ficam no banco sem criptografia. Proteja o acesso ao banco e aos backups.

## Situação do veículo

Não é uma coluna; vem dos dados:

- **Vendido**: `sold_at` preenchido.
- **Anunciado**: não vendido e com anúncio `active`.
- **No pátio**: todos os outros.

## Permissões

| Ação | Equipe | Pode anunciar | Principal |
| --- | :-: | :-: | :-: |
| Ver e cadastrar veículos | ✓ | ✓ | ✓ |
| Anunciar e responder perguntas | | ✓ | ✓ |
| Editar, vender ou excluir veículo anunciado | | ✓ | ✓ |
| Equipe e conta do Mercado Livre | | | ✓ |

O usuário é relido do banco a cada requisição, então remover um acesso ou uma permissão vale na hora.

## Quando o Mercado Livre falha

- **Publicar**: o erro volta para a tela e nada muda.
- **Atualizar um anúncio no ar**: o que foi salvo aqui fica, e o motivo vai para `last_error`. Salvar de novo repete o envio.
- **Descrição, logo após publicar**: o anúncio fica no ar e o aviso vai para `last_error`.
- **Encerrar**: o anúncio continua como ativo aqui, para tentar de novo.
