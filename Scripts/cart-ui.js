import {
    addProductToCart,
    applyCoupon,
    changeCartQuantity,
    clearCoupon,
    formatMoney,
    formatPostalCode,
    getCart,
    getCartSummary,
    getCouponOptions,
    removeCartItem,
    savePostalCode
} from "./cart.js";
import { getProduct } from "../data/produtos.js";
import { getAvailableStock } from "./purchases.js";

function showCartMessage(message, type, onNotice) {
    const output = document.querySelector("#carrinho-mensagem");
    if (!output) {
        onNotice(message, type);
        return;
    }

    output.textContent = message;
    output.dataset.tipo = type;
}

function createQuantityButton(label, action, productId, disabled = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "botao botao-secundario botao-quantidade";
    button.textContent = label;
    button.dataset.acaoCarrinho = action;
    button.dataset.produtoId = productId;
    button.disabled = disabled;
    return button;
}

function renderCart(getOwner) {
    const list = document.querySelector("#itens-carrinho");
    const cart = getCart(getOwner());
    const quantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    const badge = document.querySelector(".link-carrinho .contador-carrinho");
    const shortcut = document.querySelector(".atalho-carrinho");

    if (badge) {
        badge.textContent = String(quantity);
        badge.parentElement.setAttribute("aria-label", `Carrinho, ${quantity} itens`);
    }
    if (shortcut) {
        shortcut.hidden = quantity === 0;
        shortcut.href = list ? "#carrinho" : "carrinho.html";
        shortcut.setAttribute("aria-label", `Ir para o carrinho, ${quantity} ${quantity === 1 ? "item" : "itens"}`);
        shortcut.querySelector(".atalho-carrinho-contador").textContent = String(quantity);
    }
    const checkoutLink = document.querySelector("#finalizar-compra");
    if (checkoutLink) {
        checkoutLink.setAttribute("aria-disabled", String(quantity === 0));
        checkoutLink.tabIndex = quantity === 0 ? -1 : 0;
        checkoutLink.classList.toggle("botao-desabilitado", quantity === 0);
    }
    if (!list) return;

    const summary = getCartSummary(cart);
    const couponInput = document.querySelector("#codigo-cupom");
    const postalInput = document.querySelector("#cep-entrega");
    const couponMessage = document.querySelector("#cupom-mensagem");

    list.replaceChildren();
    document.querySelector("#carrinho-vazio").hidden = cart.items.length > 0;
    cart.items.forEach((item) => {
        const stock = getAvailableStock(item.id);
        const row = document.createElement("li");
        row.className = "item-carrinho";

        const image = document.createElement("img");
        image.src = item.image;
        image.alt = "";

        const description = document.createElement("div");
        description.className = "descricao-item-carrinho";
        const name = document.createElement("strong");
        name.textContent = item.name;
        const price = document.createElement("span");
        price.textContent = `${formatMoney(item.price)} cada`;
        const lineTotal = document.createElement("span");
        lineTotal.textContent = `Subtotal: ${formatMoney(item.price * item.quantity)}`;
        description.append(name, price, lineTotal);

        const controls = document.createElement("div");
        controls.className = "controles-carrinho";
        controls.setAttribute("aria-label", `Quantidade de ${item.name}`);
        controls.append(
            createQuantityButton("−", "diminuir", item.id, item.quantity <= 1)
        );
        const itemQuantity = document.createElement("span");
        itemQuantity.textContent = String(item.quantity);
        itemQuantity.setAttribute("aria-live", "polite");
        controls.append(
            itemQuantity,
            createQuantityButton("+", "aumentar", item.id, item.quantity >= stock),
            createQuantityButton("Remover", "remover", item.id)
        );

        row.append(image, description, controls);
        list.append(row);
    });

    document.querySelector("#subtotal-carrinho").textContent = formatMoney(summary.subtotal);
    document.querySelector("#desconto-carrinho").textContent = formatMoney(summary.discount);
    document.querySelector("#frete-carrinho").textContent = cart.items.length === 0
        ? "—"
        : summary.shipping === null
            ? "Informe o CEP"
            : summary.shipping === 0
                ? "Grátis"
                : formatMoney(summary.shipping);
    document.querySelector("#total-carrinho").textContent = cart.items.length > 0 && summary.shipping === null
        ? "Calcule o frete"
        : formatMoney(summary.total);

    if (couponInput && document.activeElement !== couponInput) {
        couponInput.value = cart.coupon;
    }
    if (postalInput && document.activeElement !== postalInput) {
        postalInput.value = cart.postalCode ? formatPostalCode(cart.postalCode) : "";
    }
    if (couponMessage && cart.coupon) {
        couponMessage.textContent = summary.couponMessage;
    }

    const removeCoupon = document.querySelector("#remover-cupom");
    if (removeCoupon) removeCoupon.hidden = !cart.coupon;
}

function createCartShortcut() {
    const shortcut = document.createElement("a");
    shortcut.className = "atalho-carrinho";
    shortcut.href = "carrinho.html";
    shortcut.hidden = true;
    shortcut.setAttribute("aria-label", "Ir para o carrinho");

    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M3 4h2l2.2 10.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L21 8H6M10 20h.01M18 20h.01");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    icon.append(path);

    const count = document.createElement("span");
    count.className = "atalho-carrinho-contador";
    shortcut.append(icon, count);
    document.body.append(shortcut);
    return shortcut;
}

function createAddConfirmation() {
    const dialog = document.createElement("dialog");
    dialog.className = "dialogo-confirmacao dialogo-carrinho";
    dialog.setAttribute("aria-labelledby", "titulo-adicao-carrinho");
    dialog.setAttribute("aria-describedby", "descricao-adicao-carrinho");

    const title = document.createElement("h2");
    title.id = "titulo-adicao-carrinho";
    title.textContent = "Adicionar ao carrinho?";

    const form = document.createElement("form");
    form.className = "formulario-confirmacao-carrinho";

    const description = document.createElement("p");
    description.id = "descricao-adicao-carrinho";
    description.className = "descricao-confirmacao-carrinho";
    description.textContent = "Confira o produto e escolha a quantidade.";

    const productPreview = document.createElement("div");
    productPreview.className = "produto-confirmacao-carrinho";

    const productImage = document.createElement("img");
    productImage.alt = "";

    const productDetails = document.createElement("div");
    productDetails.className = "detalhes-produto-confirmacao";

    const productName = document.createElement("strong");
    productName.id = "nome-produto-confirmacao";

    const productPrice = document.createElement("span");
    productPrice.className = "preco-produto-confirmacao";

    productDetails.append(productName, productPrice);
    productPreview.append(productImage, productDetails);

    const quantityLabel = document.createElement("span");
    quantityLabel.className = "rotulo-quantidade-confirmacao";
    quantityLabel.textContent = "Quantidade";

    const quantityControls = document.createElement("div");
    quantityControls.className = "contador-quantidade-confirmacao";
    quantityControls.setAttribute("aria-label", "Quantidade do produto");

    const decreaseButton = document.createElement("button");
    decreaseButton.className = "botao-ajuste-quantidade";
    decreaseButton.type = "button";
    decreaseButton.textContent = "−";
    decreaseButton.setAttribute("aria-label", "Diminuir quantidade");

    const quantity = document.createElement("span");
    quantity.className = "valor-quantidade-confirmacao";
    quantity.setAttribute("aria-live", "polite");
    quantity.textContent = "1";

    const increaseButton = document.createElement("button");
    increaseButton.className = "botao-ajuste-quantidade";
    increaseButton.type = "button";
    increaseButton.textContent = "+";
    increaseButton.setAttribute("aria-label", "Aumentar quantidade");

    const actions = document.createElement("div");
    actions.className = "acoes-dialogo";

    const noButton = document.createElement("button");
    noButton.className = "botao-confirmacao botao-confirmacao-nao";
    noButton.type = "button";
    noButton.textContent = "Não";
    noButton.addEventListener("click", () => dialog.close());

    const yesButton = document.createElement("button");
    yesButton.className = "botao-confirmacao botao-confirmacao-sim";
    yesButton.type = "submit";
    yesButton.textContent = "Sim";

    quantityControls.append(decreaseButton, quantity, increaseButton);
    actions.append(noButton, yesButton);
    form.append(description, productPreview, quantityLabel, quantityControls, actions);
    dialog.append(title, form);
    document.body.append(dialog);
    return {
        dialog,
        form,
        productImage,
        productName,
        productPrice,
        quantity,
        decreaseButton,
        increaseButton
    };
}

function renderCouponOptions() {
    const list = document.querySelector(".lista-cupons ul");
    if (!list) return;

    list.replaceChildren();
    getCouponOptions().forEach((option) => {
        const entry = document.createElement("li");
        const description = option.type === "percentage"
            ? `${option.value}% de desconto`
            : option.type === "fixed"
                ? `${formatMoney(option.value)} de desconto`
                : "frete grátis";
        entry.textContent = `${option.code}: ${description} em compras a partir de ${formatMoney(option.minimum)}. Válido até ${option.expires}.`;
        list.append(entry);
    });
}

export function setupCart(getOwner, onError, onNotice) {
    const shortcut = createCartShortcut();
    const confirmation = createAddConfirmation();
    const render = () => renderCart(getOwner);
    let pendingProduct = null;
    let availableQuantity = 1;

    const updateConfirmationQuantity = (quantity) => {
        confirmation.quantity.textContent = String(quantity);
        confirmation.decreaseButton.disabled = quantity <= 1;
        confirmation.increaseButton.disabled = quantity >= availableQuantity;
    };

    confirmation.decreaseButton.addEventListener("click", () => {
        updateConfirmationQuantity(Number(confirmation.quantity.textContent) - 1);
    });
    confirmation.increaseButton.addEventListener("click", () => {
        updateConfirmationQuantity(Number(confirmation.quantity.textContent) + 1);
    });

    confirmation.form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!pendingProduct) return;

        try {
            const quantity = Number(confirmation.quantity.textContent);
            const result = addProductToCart(pendingProduct, getOwner(), quantity);
            if (!result.added) {
                showCartMessage("Não há unidades suficientes em estoque.", "erro", onNotice);
                confirmation.dialog.close();
                return;
            }

            confirmation.dialog.close();
            render();
            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                shortcut.animate(
                    [{ transform: "scale(.7)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }],
                    { duration: 550, easing: "ease-out" }
                );
            }
        } catch (error) {
            onError(error, document.querySelector("#carrinho-mensagem"));
        }
    });

    document.addEventListener("click", (event) => {
        const checkoutLink = event.target.closest("#finalizar-compra[aria-disabled='true']");
        if (checkoutLink) {
            event.preventDefault();
            return;
        }

        const addButton = event.target.closest(".adicionar-carrinho");
        if (addButton) {
            try {
                const productInfo = getProduct(addButton.dataset.produtoId);
                const stock = productInfo ? getAvailableStock(productInfo.id) : 0;
                const product = {
                    id: productInfo?.id,
                    name: productInfo?.name,
                    price: productInfo?.price,
                    stock,
                    image: productInfo?.image
                };
                if (!product.id || !product.name || !product.image
                    || !Number.isSafeInteger(product.price)
                    || !Number.isSafeInteger(product.stock)) {
                    showCartMessage("Não foi possível adicionar este produto.", "erro", onNotice);
                    return;
                }

                const cart = getCart(getOwner());
                const existing = cart.items.find((item) => item.id === product.id);
                const available = product.stock - (existing?.quantity ?? 0);
                if (available < 1) {
                    showCartMessage("Não há mais unidades disponíveis.", "erro", onNotice);
                    return;
                }
                pendingProduct = product;
                availableQuantity = available;
                confirmation.productImage.src = product.image;
                confirmation.productImage.alt = product.name;
                confirmation.productName.textContent = product.name;
                confirmation.productPrice.textContent = formatMoney(product.price);
                updateConfirmationQuantity(Math.min(
                    Number(addButton.dataset.quantidade) || 1,
                    available
                ));
                confirmation.dialog.showModal();
            } catch (error) {
                onError(error, document.querySelector("#carrinho-mensagem"));
            }
            return;
        }

        const actionButton = event.target.closest("[data-acao-carrinho]");
        if (!actionButton) return;

        const { acaoCarrinho: action, produtoId: productId } = actionButton.dataset;
        try {
            if (action === "remover") {
                removeCartItem(productId, getOwner());
                showCartMessage("Produto removido do carrinho.", "info", onNotice);
            } else {
                const item = getCart(getOwner()).items.find((entry) => entry.id === productId);
                const nextQuantity = item.quantity + (action === "aumentar" ? 1 : -1);
                const result = changeCartQuantity(
                    productId,
                    nextQuantity,
                    getOwner(),
                    getAvailableStock(productId)
                );
                showCartMessage(
                    result.changed ? "Quantidade atualizada." : "A quantidade não pode ser alterada.",
                    result.changed ? "info" : "erro",
                    onNotice
                );
            }
            render();
        } catch (error) {
            onError(error, document.querySelector("#carrinho-mensagem"));
        }
    });

    document.querySelector("#form-cupom")?.addEventListener("submit", (event) => {
        event.preventDefault();
        try {
            const input = event.currentTarget.elements.cupom;
            const code = input.value;
            const result = applyCoupon(code, getOwner());
            render();
            const output = document.querySelector("#cupom-mensagem");
            output.textContent = result.message;
            output.dataset.tipo = result.applied ? "info" : "erro";
            input.value = result.applied ? result.cart.coupon : code;
        } catch (error) {
            onError(error, document.querySelector("#cupom-mensagem"));
        }
    });

    document.querySelector("#remover-cupom")?.addEventListener("click", () => {
        try {
            clearCoupon(getOwner());
            render();
            document.querySelector("#cupom-mensagem").textContent = "Cupom removido.";
        } catch (error) {
            onError(error, document.querySelector("#cupom-mensagem"));
        }
    });

    document.querySelector("#form-cep")?.addEventListener("submit", (event) => {
        event.preventDefault();
        try {
            const result = savePostalCode(event.currentTarget.elements.cep.value, getOwner());
            const output = document.querySelector("#cep-mensagem");
            output.textContent = result.message;
            output.dataset.tipo = result.saved ? "info" : "erro";
            render();
        } catch (error) {
            onError(error, document.querySelector("#cep-mensagem"));
        }
    });

    document.querySelector("#cep-entrega")?.addEventListener("input", (event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
        event.target.value = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
    });

    document.querySelectorAll(".adicionar-carrinho").forEach((button) => {
        if (Number(button.dataset.estoque) < 1) {
            button.disabled = true;
            button.textContent = "Sem estoque";
        }
    });

    renderCouponOptions();
    render();
    window.addEventListener("storage", (event) => {
        if (event.key === "loja:carrinho") render();
    });
    return render;
}
