# Roteiro de 15 testes

Os 15 testes foram executados no servidor local. A tabela registra os resultados observados.

| # | Requisito | Ação | Resultado esperado | Resultado obtido |
|---:|---|---|---|---|
| 1 | Cadastro | Enviar o formulário vazio e, em seguida, informar um CPF inválido. | Os campos inválidos são indicados; nenhuma conta é criada. | Formulário vazio marcou os campos e focou o primeiro. CPF inválido foi recusado; nada foi salvo. |
| 2 | Cadastro | Criar uma conta válida e tentar cadastrá-la novamente com o mesmo e-mail. | O cadastro válido é salvo e a tentativa duplicada é recusada. | Conta criada; repetição recusada por e-mail já usado. |
| 3 | Login | Informar credenciais inválidas e repetir a tentativa até atingir o limite. | É exibida uma mensagem genérica e, ao atingir o limite, o login fica temporariamente bloqueado. | Erro genérico; após 3 tentativas, bloqueio de 60 segundos seguiu ativo após recarregar. |
| 4 | Perfil | Alterar a senha sem informar a senha atual e tentar salvar. | A alteração é recusada e a senha existente permanece válida. | Sem a senha atual, a troca foi recusada. |
| 5 | Acesso | Abrir o checkout como visitante e entrar na conta solicitada. | O visitante é direcionado ao login e, após entrar, retorna ao checkout com os itens no carrinho. | Checkout pediu login; após entrar, voltou à compra com o item mantido. |
| 6 | Catálogo | Buscar um produto com variação de maiúsculas e sem acentos; aplicar categoria, preço e ordenação. | A busca e os filtros retornam os produtos correspondentes sem recarregar a página. | Busca sem acento encontrou o produto; filtros e ordenação funcionaram. |
| 7 | Carrinho | Adicionar um produto, alterar a quantidade, aplicar um cupom válido e removê-lo. | A quantidade, o desconto, os totais e o contador são atualizados corretamente. | Quantidade e desconto atualizaram; cupom inválido não removeu o válido; remoção zerou o carrinho. |
| 8 | Checkout | Avançar sem preencher os dados obrigatórios de entrega. | O checkout não avança e indica os campos inválidos. | Checkout não avançou e indicou os campos obrigatórios. |
| 9 | Pagamento | Tentar pagar com cartão inválido e depois concluir com dados válidos. | O cartão inválido é recusado; a compra válida é registrada sem armazenar o número completo do cartão. | Cartão inválido recusado; pedido CP001 confirmado. Só os quatro últimos dígitos foram salvos. |
| 10 | Estoque e pedidos | Concluir uma compra e consultar “Meus pedidos” no perfil. | O pedido aparece com os valores registrados e o estoque é atualizado. | CP001 apareceu no perfil com itens, valores e dados do pedido. |
| 11 | Administração | Acessar os relatórios como visitante ou cliente. | O acesso é negado e os dados administrativos não são exibidos. | Acesso negado; redirecionou ao login sem exibir os relatórios. |
| 12 | Administração | Pesquisar clientes e filtrar pedidos por cliente, produto, data e valor. | As listas exibem resultados correspondentes aos filtros aplicados. | Busca por nome/CPF e filtros retornaram CP001; soma conferiu: R$ 304,72. |
| 13 | Administração | Cancelar um pedido e exportar os resultados filtrados em CSV. | O pedido é cancelado, o estoque é devolvido uma única vez e o CSV contém os resultados filtrados. | CSV trouxe só o resultado filtrado, com acentos. Cancelamento devolveu o estoque de 8 para 10 uma vez. |
| 14 | Contato | Enviar uma mensagem válida e consultá-la no painel administrativo. | A mensagem é salva e pode ser marcada como lida. | Mensagem salva e marcada como lida no painel. |
| 15 | Tema | Alternar entre tema claro e escuro, recarregar e abrir outra página. | A escolha permanece salva e aplicada nas páginas; sem escolha salva, vale a preferência do sistema. | Temas alternaram; escolha persistiu ao recarregar e mudar de página. Sem escolha salva, valeu a preferência do sistema. |
