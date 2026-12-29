# Mercado Livre

## Os dois modos

| `MERCADO_LIVRE_DRIVER` | O que acontece |
| --- | --- |
| `mock` (padrão) | Tudo em memória, com perguntas de exemplo. Nenhuma requisição sai da máquina |
| `http` | Usa a API real. Exige `CLIENT_ID` e `CLIENT_SECRET` |

Cada modo guarda a própria conta, então alternar não mistura os tokens.

## Usar uma conta real

> [!WARNING]
> Comece com um banco sem os dados do `yarn seed`. Os anúncios de demonstração têm códigos inventados, que não existem na sua conta.

1. Crie uma aplicação na [central de desenvolvedores](https://developers.mercadolivre.com.br/).
2. Cadastre nela o endereço de retorno, idêntico ao `REDIRECT_URI`. Sem valor, ele é `FRONT_END_URL/mercado-livre-integration`. Confira se a central exige HTTPS; nesse caso, use um túnel ou um servidor com certificado.
3. No `.env`, preencha `MERCADO_LIVRE_DRIVER=http`, `CLIENT_ID`, `CLIENT_SECRET` e `MERCADO_LIVRE_CITY_ID`.
4. Aponte `API_PUBLIC_URL` para um endereço acessível pela internet: é por ele que o Mercado Livre baixa as fotos de `/uploads`. `localhost` não serve. Fotos no Firebase não têm essa exigência.
5. Defina `MERCADO_LIVRE_MAX_LISTINGS=1` enquanto testa.
6. Reinicie a API e conecte a conta na tela Integração.

## Roteiro de teste

Nada nesta lista foi testado com a API real na versão 2.0. Faça na ordem:

- [ ] Conectar a conta e voltar para a tela Integração já conectado.
- [ ] Publicar um veículo com duas fotos. Conferir título, preço, fotos, ficha técnica e descrição.
- [ ] Conferir que opcionais desmarcados aparecem como "Não".
- [ ] Mudar preço e descrição pelo sistema e ver a mudança no anúncio.
- [ ] Fazer uma pergunta com outra conta e responder pelo sistema.
- [ ] Encerrar o anúncio e confirmar que saiu do ar.
- [ ] Deixar o token vencer (cerca de 6 horas) e publicar de novo.
- [ ] Desconectar e conectar outra vez.

Se um passo falhar, o log da API mostra a rota, o código de resposta e o motivo, sem tokens.

## Pontos a conferir na documentação oficial

- `listing_type_id` está fixo em `free`. A disponibilidade depende da conta.
- A categoria está fixa em `MLB1744` (carros e caminhonetes).
- A descrição é atualizada por `PUT /items/:id/description?api_version=2`.
- O Mercado Livre pode restringir a troca de título em anúncios já publicados.

## Chamadas feitas

| Quando | Chamada |
| --- | --- |
| Conectar e renovar | `POST /oauth/token` |
| Publicar | `POST /items` e `POST /items/:id/description` |
| Atualizar | `PUT /items/:id` e `PUT /items/:id/description` |
| Encerrar | `PUT /items/:id` com `closed` e depois `deleted` |
| Perguntas | `GET /questions/search` e `POST /answers` |

O token é renovado a cada 4 horas e também quando faltam menos de 10 minutos para vencer.
