# Dona Liz · App de pedidos do cliente

Página onde o cliente escolhe os cookies, monta o carrinho e envia o pedido.
O pedido chega no app da Dona Liz (painel de estoque) na hora.

**Link para os clientes:** https://donalizcookies.github.io/

- Cardápio, combos (a partir de quarta) e 5% de desconto nos sabores para pedidos de segunda e terça.
- Retirada e entrega de quinta a sábado, com corte às 18h. Horários, períodos, datas fechadas,
  taxas por bairro e Pix são configurados no painel (Ajustes → Pedidos pelo app do cliente).
- O cliente não precisa de cadastro: informa nome e WhatsApp. "Meus pedidos" fica salvo no navegador dele.
- `firestore.rules` tem as regras de segurança do Firestore (cole em Firestore Database → Regras).

Cada envio para a branch `main` publica a página de novo pelo GitHub Actions.

## Site novo (26/12/2026)

- `index.html` carrega os arquivos soltos da raiz: `regras.js` (contas, estoque, cupons, envio), `telas.js` (desenho das telas),
  `site.js`/`cena.js`/`caixa.js` (abertura, sabores e caixas em 3D), `pc.css`/`pc.js` (só computador), `ferias.js` (praia do modo férias).
- `firebase.js`, `three.min.js` e as fontes ficam no próprio site: nada é buscado de outros endereços além do Firebase.
- Para voltar ao site antigo: `git checkout site-antigo -- index.html` e enviar para a `main`.
