import { products, getProduct } from "../data/produtos.js";
import { formatMoney } from "./cart.js";
import { getAvailableStock } from "./purchases.js";

function normalizeText(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function createProductCard(product, headingLevel) {
    const card = document.createElement("article");
    card.className = "cartao-produto";
    card.dataset.produtoId = product.id;

    const image = document.createElement("img");
    image.src = product.image;
    image.alt = product.name;

    const content = document.createElement("div");
    content.className = "produto-corpo";

    const category = document.createElement("span");
    category.className = "categoria-tag";
    category.textContent = product.category;

    const title = document.createElement(headingLevel);
    title.textContent = product.name;

    const description = document.createElement("p");
    description.textContent = product.description;

    const price = document.createElement("strong");
    price.dataset.precoCentavos = String(product.price);
    price.textContent = formatMoney(product.price);

    const details = document.createElement("button");
    details.className = "botao botao-secundario ver-detalhes";
    details.type = "button";
    details.dataset.produtoId = product.id;
    details.textContent = "Ver detalhes";

    content.append(category, title, description, price, details);
    card.append(image, content);
    return card;
}

function createProductDialog() {
    const dialog = document.createElement("dialog");
    dialog.className = "dialogo-confirmacao dialogo-produto";
    dialog.setAttribute("aria-labelledby", "titulo-detalhe-produto");

    const image = document.createElement("img");
    image.className = "imagem-detalhe-produto";
    image.alt = "";

    const category = document.createElement("p");
    category.className = "sobretitulo categoria-detalhe-produto";

    const title = document.createElement("h2");
    title.id = "titulo-detalhe-produto";

    const description = document.createElement("p");
    description.className = "descricao-detalhe-produto";

    const price = document.createElement("strong");
    price.className = "preco-detalhe-produto";

    const stock = document.createElement("p");
    stock.className = "estoque-detalhe-produto";
    stock.setAttribute("aria-live", "polite");

    const quantityControls = document.createElement("div");
    quantityControls.className = "contador-quantidade-confirmacao";

    const decrease = document.createElement("button");
    decrease.className = "botao-ajuste-quantidade";
    decrease.type = "button";
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", "Diminuir quantidade");

    const quantity = document.createElement("span");
    quantity.className = "valor-quantidade-confirmacao";
    quantity.setAttribute("aria-live", "polite");
    quantity.textContent = "1";

    const increase = document.createElement("button");
    increase.className = "botao-ajuste-quantidade";
    increase.type = "button";
    increase.textContent = "+";
    increase.setAttribute("aria-label", "Aumentar quantidade");

    const actions = document.createElement("div");
    actions.className = "acoes-dialogo";

    const close = document.createElement("button");
    close.className = "botao botao-secundario";
    close.type = "button";
    close.textContent = "Voltar";
    close.addEventListener("click", () => dialog.close());

    const add = document.createElement("button");
    add.className = "botao adicionar-carrinho";
    add.type = "button";
    add.textContent = "Adicionar ao carrinho";
    actions.append(close, add);
    quantityControls.append(decrease, quantity, increase);
    dialog.append(image, category, title, description, price, stock, quantityControls, actions);

    return {
        dialog,
        image,
        category,
        title,
        description,
        price,
        stock,
        quantity,
        decrease,
        increase,
        add
    };
}

export function setupCatalog() {
    const grid = document.querySelector(".grade-produtos");
    if (!grid) return;

    const filters = document.querySelector("#filtros-catalogo");
    const search = document.querySelector("#busca-produto");
    const categorySelect = document.querySelector("#categoria-produto");
    const priceSelect = document.querySelector("#preco-produto");
    const sortSelect = document.querySelector("#ordem-produto");
    const emptyMessage = document.querySelector("#catalogo-vazio");
    const headingLevel = grid.dataset.tituloElemento || "h2";
    const dialog = createProductDialog();
    let activeProduct = null;
    let availableQuantity = 0;
    let selectedQuantity = 1;
    let searchTimer;

    document.body.append(dialog.dialog);

    if (categorySelect) {
        const categories = [...new Set(products.map((product) => product.category))]
            .sort((a, b) => a.localeCompare(b, "pt-BR"));
        categories.forEach((value) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            categorySelect.append(option);
        });
    }

    const updateDialogQuantity = () => {
        dialog.quantity.textContent = String(selectedQuantity);
        dialog.decrease.disabled = selectedQuantity <= 1;
        dialog.increase.disabled = selectedQuantity >= availableQuantity;
        dialog.add.disabled = availableQuantity === 0;
    };

    dialog.decrease.addEventListener("click", () => {
        selectedQuantity = Math.max(1, selectedQuantity - 1);
        updateDialogQuantity();
    });
    dialog.increase.addEventListener("click", () => {
        selectedQuantity = Math.min(availableQuantity, selectedQuantity + 1);
        updateDialogQuantity();
    });
    dialog.add.addEventListener("click", () => {
        dialog.add.dataset.produtoId = activeProduct.id;
        dialog.add.dataset.quantidade = String(selectedQuantity);
        dialog.dialog.close();
    });

    const render = () => {
        const term = normalizeText(search?.value.trim() ?? "");
        const category = categorySelect?.value ?? "";
        const priceRange = priceSelect?.value ?? "";
        const sort = sortSelect?.value ?? "relevantes";

        const visibleProducts = products
            .filter((product) => {
                const text = normalizeText(`${product.name} ${product.category} ${product.description}`);
                if (term && !text.includes(term)) return false;
                if (category && product.category !== category) return false;
                if (priceRange === "ate-50" && product.price > 5000) return false;
                if (priceRange === "50-150" && (product.price <= 5000 || product.price > 15000)) return false;
                if (priceRange === "acima-150" && product.price <= 15000) return false;
                return true;
            })
            .sort((a, b) => {
                if (sort === "menor-preco") return a.price - b.price;
                if (sort === "maior-preco") return b.price - a.price;
                if (sort === "nome") return a.name.localeCompare(b.name, "pt-BR");
                return products.indexOf(a) - products.indexOf(b);
            });

        grid.replaceChildren(...visibleProducts.map((product) => createProductCard(product, headingLevel)));
        if (emptyMessage) emptyMessage.hidden = visibleProducts.length > 0;
    };

    grid.addEventListener("click", (event) => {
        const button = event.target.closest(".ver-detalhes");
        if (!button) return;

        try {
            activeProduct = getProduct(button.dataset.produtoId);
            if (!activeProduct) throw new Error("O produto não foi encontrado.");
            availableQuantity = getAvailableStock(activeProduct.id);
            selectedQuantity = 1;
            dialog.image.src = activeProduct.image;
            dialog.image.alt = activeProduct.name;
            dialog.category.textContent = activeProduct.category;
            dialog.title.textContent = activeProduct.name;
            dialog.description.textContent = activeProduct.description;
            dialog.price.textContent = formatMoney(activeProduct.price);
            dialog.stock.textContent = availableQuantity > 0
                ? `${availableQuantity} ${availableQuantity === 1 ? "unidade disponível" : "unidades disponíveis"}`
                : "Produto sem estoque.";
            dialog.add.dataset.produtoId = activeProduct.id;
            updateDialogQuantity();
            dialog.dialog.showModal();
        } catch (error) {
            console.error(error);
            if (emptyMessage) {
                emptyMessage.textContent = "Não foi possível carregar os detalhes do produto.";
                emptyMessage.hidden = false;
            }
        }
    });

    search?.addEventListener("input", () => {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(render, 250);
    });
    [categorySelect, priceSelect, sortSelect].forEach((select) => {
        select?.addEventListener("change", render);
    });
    filters?.addEventListener("submit", (event) => event.preventDefault());
    filters?.addEventListener("reset", () => window.setTimeout(render, 0));
    window.addEventListener("storage", (event) => {
        if (event.key === "loja:compras") render();
    });

    render();
}
