# AdriExpress

Projeto da disciplina de Front-end 1 do curso de ADS do IFSC. O site começou como uma interface em HTML e CSS e agora está recebendo as funções da Parte 2.

## Páginas do site

- `Abas/index.html`: destaque, catálogo dinâmico e contato.
- `Abas/cadastro.html`: criação de conta.
- `Abas/login.html`: entrada na conta.
- `Abas/perfil.html`: edição e exclusão da conta.
- `Abas/loja.html`: catálogo com busca, filtros, ordenação e detalhes dos produtos.
- `Abas/carrinho.html`: itens, cupons e cálculo do frete.
- `Abas/finalizar-compra.html`: endereço, pagamento e confirmação do pedido.
- `Abas/relatorios.html`: relatórios de clientes e compras, com versão para impressão.
- `Abas/Contato.html`: página de contato com informações e formulário.

## Integrantes

- Adriel Alves Ferreira De Souza.

## Estrutura do projeto

### Páginas (`Abas/`)

| Arquivo | Responsabilidade |
|---|---|
| `Contato.html` | Apresenta os canais de contato da loja. |
| `cadastro.html` | Recebe os dados para criar uma conta. |
| `carrinho.html` | Exibe itens, cupons, frete e resumo do carrinho. |
| `finalizar-compra.html` | Conduz as etapas de endereço, pagamento e confirmação. |
| `index.html` | Apresenta a loja, os produtos em destaque e o formulário de contato. |
| `login.html` | Recebe os dados de acesso à conta. |
| `loja.html` | Exibe o catálogo e os controles de busca, filtro e ordenação. |
| `perfil.html` | Permite editar a conta e consultar os pedidos. |
| `relatorios.html` | Reúne os relatórios e as ferramentas administrativas. |

### Estilos (`CSS/`)

| Arquivo | Responsabilidade |
|---|---|
| `Contato.css` | Define o visual da página de contato. |
| `base.css` | Reúne estilos compartilhados de navegação, botões, formulários e diálogos. |
| `cadastro.css` | Define o visual do formulário de cadastro. |
| `checkout.css` | Define o visual das etapas e da confirmação da compra. |
| `index.css` | Define o visual da página inicial e das seções de destaque. |
| `login.css` | Define o visual do formulário de login. |
| `loja.css` | Define o visual do catálogo, dos filtros e do carrinho. |
| `perfil.css` | Define o visual do perfil e do histórico de pedidos. |
| `relatorios.css` | Define o visual dos relatórios e da versão para impressão. |

### Imagens (`Imgs/`)

| Arquivo | Uso |
|---|---|
| `camera.avif` | Câmera instantânea. |
| `headset-fio.avif` | Headset com fio. |
| `headset.avif` | Fone Bluetooth. |
| `laranja.avif` | Laranja do catálogo. |
| `oculos-escuros.avif` | Óculos de sol. |
| `perfume.avif` | Perfume. |
| `relogio-digital.avif` | Smartwatch. |
| `relogio-mini.avif` | Relógio minimalista. |
| `tenis-preto.avif` | Tênis impermeável. |
| `tenis-vermelho.avif` | Tênis esportivo Runner. |

### Lógica da aplicação (`Scripts/`)

| Arquivo | Responsabilidade |
|---|---|
| `admin.js` | Gerencia relatórios, indicadores, exportação CSV e mensagens de contato. |
| `app.js` | Inicializa páginas, formulários, navegação, sessão e permissões. |
| `auth.js` | Controla login, sessão, bloqueio de tentativas e conta administradora. |
| `cart-ui.js` | Atualiza a interface do carrinho e seus controles. |
| `cart.js` | Implementa itens, cupons, frete e persistência do carrinho. |
| `catalog-ui.js` | Renderiza o catálogo e controla busca, filtros, ordenação e detalhes. |
| `checkout-ui.js` | Controla checkout, pagamento, confirmação e histórico de pedidos. |
| `customers.js` | Valida, cria, consulta, atualiza e bloqueia contas. |
| `purchases.js` | Registra pedidos, consulta compras e atualiza o estoque e o status. |
| `storage.js` | Centraliza a leitura e a gravação no `localStorage`. |
| `utils.js` | Reúne validações, formatações e normalizações compartilhadas. |

### Dados (`data/`)

| Arquivo | Responsabilidade |
|---|---|
| `produtos.js` | Define o catálogo e permite localizar produtos pelo ID. |

### Documentação

| Arquivo | Responsabilidade |
|---|---|
| `README.md` | Documenta o projeto, como executá-lo, os dados salvos e o modelo de dados. |
| `TESTES.md` | Roteiro de testes manuais, com ações, resultados esperados e espaço para registrar os resultados obtidos. |

## Como abrir o site

Como o site usa módulos JavaScript, inicie um servidor na pasta do projeto:

```powershell
python -m http.server 8000
```

Abra `http://localhost:8000/Abas/index.html` no navegador. Não abra o arquivo HTML direto.

## Conta de administrador

Na primeira abertura, é criada esta conta:

- E-mail: `admin@adriexpress.com.br`
- Senha: `Admin123!`

Use-a apenas para testar o projeto. As contas ficam salvas no `localStorage` do navegador.

## Dados salvos no navegador

O arquivo `Scripts/storage.js` lê e grava os dados. Estas são as chaves usadas:

- `loja:clientes`: contas e senhas protegidas com SHA-256 e um valor aleatório por conta.
- `loja:contadores`: próximo número de cadastro.
- `loja:sessao`: conta conectada e tempo da sessão.
- `loja:login-bloqueio`: tentativas de acesso e tempo de espera.
- `loja:carrinho`: carrinho de visitante e carrinhos separados por conta.
- `loja:compras`: pedidos e estoque atualizado.
- `loja:mensagens-contato`: mensagens enviadas pelo formulário de contato.
- `loja:tema`: preferência de tema claro ou escuro.

Os produtos são definidos em `data/produtos.js` e usados na página inicial e no catálogo. O checkout registra pedidos com endereço, forma de pagamento e os quatro últimos dígitos do cartão (quando usado); número completo e CVV não são salvos.

## Diagrama de classes

O projeto usa objetos JavaScript e módulos, sem declarar classes. O diagrama abaixo representa o modelo dos dados e as relações entre eles:

```mermaid
classDiagram
    direction LR

    class Conta {
        +String id
        +String nome
        +String email
        +String telefone
        +String cpf
        +String perfil
        +Boolean bloqueado
        +String salt
        +String passwordHash
        +String criadoEm
    }

    class Cliente
    class Administrador
    Conta <|-- Cliente
    Conta <|-- Administrador

    class Sessao {
        +String userId
        +String perfil
        +Number inicio
        +Number expiraEm
    }
    Sessao --> Conta : identifica

    class Produto {
        +String id
        +String name
        +String category
        +String description
        +Number price
        +String image
        +Number stockInicial
    }

    class Carrinho {
        +String coupon
        +String postalCode
    }
    class ItemCarrinho {
        +String id
        +String name
        +String image
        +Number price
        +Number stock
        +Number quantity
    }
    Carrinho "1" *-- "0..*" ItemCarrinho : contém
    ItemCarrinho --> Produto : referencia pelo id
    Cliente "0..1" --> "1" Carrinho : possui

    class Compra {
        +String id
        +Number subtotal
        +Number desconto
        +Number frete
        +Number total
        +String pagamento
        +String ultimosDigitos
        +String data
        +String status
    }
    class ClienteCompra {
        +String id
        +String nome
        +String email
    }
    class ItemCompra {
        +String id
        +String nome
        +Number precoUnitario
        +Number quantidade
    }
    class EnderecoEntrega {
        +String cep
        +String rua
        +String numero
        +String complemento
        +String bairro
        +String cidade
        +String uf
    }
    Cliente "1" --> "0..*" Compra : histórico
    Compra "1" *-- "1" ClienteCompra : cópia no momento da compra
    Compra "1" *-- "1..*" ItemCompra : itens
    ItemCompra --> Produto : referencia pelo id
    Compra "1" *-- "1" EnderecoEntrega : entrega

    class MensagemContato {
        +String id
        +String nome
        +String email
        +String mensagem
        +String data
        +Boolean lida
    }
```

Os preços (`price`, `precoUnitario`, `subtotal`, `desconto`, `frete` e `total`) são armazenados em centavos. Cliente e administrador compartilham a estrutura `Conta`; o campo `perfil` distingue cada tipo. A compra mantém uma cópia dos dados do cliente para preservar o histórico.

## Fluxograma da aplicação

O fluxo resume o acesso à loja, a compra e as tarefas administrativas:

```mermaid
flowchart TD
    Inicio([Acessar a loja]) --> Sessao{Tem sessão ativa?}
    Sessao -- Não --> Visitante[Explorar como visitante]
    Visitante --> CadastroLogin{Quer entrar ou criar conta?}
    CadastroLogin -- Criar conta --> Cadastro[Validar e salvar cadastro]
    Cadastro --> Login[Entrar na conta]
    CadastroLogin -- Entrar --> Login
    Login --> Perfil{Qual é o perfil?}
    Sessao -- Sim --> Perfil

    Perfil -- Cliente --> Catalogo[Buscar e escolher produtos]
    Visitante --> Catalogo
    Catalogo --> Carrinho[Adicionar itens ao carrinho]
    Carrinho --> Continuar{Continuar comprando?}
    Continuar -- Sim --> Catalogo
    Continuar -- Não --> Finalizar{Cliente está conectado?}
    Finalizar -- Não --> Login
    Finalizar -- Sim --> Resumo[Revisar carrinho e frete]
    Resumo --> Endereco[Informar endereço de entrega]
    Endereco --> Pagamento[Escolher forma de pagamento]
    Pagamento --> DadosValidos{Dados válidos e estoque disponível?}
    DadosValidos -- Não --> Corrigir[Exibir erro e corrigir dados ou carrinho]
    Corrigir --> Resumo
    DadosValidos -- Sim --> Registrar[Registrar pedido e atualizar estoque]
    Registrar --> Limpar[Limpar carrinho]
    Limpar --> Confirmar[Exibir confirmação do pedido]
    Confirmar --> Historico[Consultar pedidos no perfil]

    Perfil -- Administrador --> Painel[Consultar painel administrativo]
    Painel --> Gestao[Filtrar clientes e compras]
    Gestao --> Acao{Ação administrativa}
    Acao -- Cliente --> Bloquear[Bloquear ou desbloquear cliente]
    Acao -- Pedido --> Status[Atualizar status do pedido]
    Status --> Cancelamento{Pedido cancelado?}
    Cancelamento -- Sim --> Estoque[Devolver itens ao estoque]
    Cancelamento -- Não --> Gestao
    Estoque --> Gestao
    Acao -- Relatório --> Exportar[Imprimir ou exportar CSV]
    Acao -- Mensagens --> Mensagens[Consultar e marcar mensagens como lidas]
```

## Carrinho, cupons e frete

O carrinho guarda os itens enquanto você navega. Ao entrar, os itens do visitante são juntados ao carrinho da conta. Ao sair, o carrinho da conta continua salvo.

Os produtos desta etapa começam com 10 unidades em estoque. Os cupons disponíveis são `BEMVINDO10` (10% acima de R$ 100,00), `QUERO20` (R$ 20,00 acima de R$ 150,00) e `FRETEGRATIS` (frete grátis acima de R$ 200,00). Todos vencem em 31/12/2027.

O frete é grátis em compras a partir de R$ 400,00. Abaixo desse valor, o preço depende dos dois primeiros números do CEP: de 00 a 19, R$ 15,90; de 20 a 39, R$ 24,90; de 40 a 99, R$ 34,90.

No checkout, Pix e cartão são simulados como pagos; boleto fica aguardando pagamento. Para cartões, o site valida os dados e guarda somente os quatro últimos dígitos.

## Área administrativa

Entre com a conta administradora para consultar clientes e compras. Os relatórios permitem filtrar, ordenar, paginar, bloquear clientes, alterar o status dos pedidos, imprimir ou exportar os resultados em CSV. O cancelamento de uma compra devolve os itens ao estoque. Mensagens enviadas pelo formulário da página inicial também ficam disponíveis no painel para leitura.
