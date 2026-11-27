import { clearCart, formatMoney, formatPostalCode, getCart, getCartSummary, savePostalCode } from "./cart.js";
import { createPurchase, getCustomerPurchases, getPurchaseById } from "./purchases.js";

function luhnValid(value) {
    const digits = value.replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    let double = false;

    for (let index = digits.length - 1; index >= 0; index -= 1) {
        let digit = Number(digits[index]);
        if (double) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
        double = !double;
    }

    return sum % 10 === 0;
}

function validExpiry(value) {
    const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value);
    if (!match) return false;
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    const now = new Date();
    return year > now.getFullYear()
        || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

function itemsMarkup(list, items) {
    list.replaceChildren();
    items.forEach((item) => {
        const row = document.createElement("li");
        const name = document.createElement("strong");
        name.textContent = item.nome ?? item.name;
        const quantity = document.createElement("span");
        quantity.textContent = ` × ${item.quantidade ?? item.quantity}`;
        const total = document.createElement("strong");
        total.textContent = formatMoney((item.precoUnitario ?? item.price) * (item.quantidade ?? item.quantity));
        row.append(name, quantity, total);
        list.append(row);
    });
}

function updateTotals(prefix, values) {
    document.querySelector(`#${prefix}-subtotal`).textContent = formatMoney(values.subtotal);
    document.querySelector(`#${prefix}-desconto`).textContent = formatMoney(values.desconto);
    document.querySelector(`#${prefix}-frete`).textContent = formatMoney(values.frete);
    document.querySelector(`#${prefix}-total`).textContent = formatMoney(values.total);
}

function showSavedPurchase(order) {
    const container = document.querySelector("#checkout-container");
    const confirmation = document.querySelector("#checkout-confirmacao");
    if (!container || !confirmation) return;

    container.hidden = true;
    confirmation.hidden = false;
    document.querySelector("#confirmacao-id").textContent = order.id;
    document.querySelector("#confirmacao-status").textContent = `Status: ${order.status}`;
    itemsMarkup(document.querySelector("#confirmacao-itens"), order.itens);
    updateTotals("confirmacao", {
        subtotal: order.subtotal,
        desconto: order.desconto,
        frete: order.frete,
        total: order.total
    });
}

export function setupCheckout(session, customer, onError, onCartUpdated = () => {}) {
    const container = document.querySelector("#checkout-container");
    if (!container) return;

    const owner = session?.perfil === "cliente" ? session.userId : null;
    const query = new URLSearchParams(window.location.search);
    const purchaseId = query.get("pedido");
    if (purchaseId) {
        const order = getPurchaseById(purchaseId);
        if (!order || order.cliente.id !== owner) {
            window.location.replace("perfil.html");
            return;
        }
        showSavedPurchase(order);
        return;
    }

    const feedback = document.querySelector("#checkout-mensagem");
    const addressForm = document.querySelector("#form-endereco");
    const paymentForm = document.querySelector("#form-pagamento");
    const cardFields = document.querySelector("#dados-cartao");
    const cart = getCart(owner);
    if (!cart.items.length) {
        feedback.textContent = "Seu carrinho está vazio.";
        feedback.dataset.tipo = "erro";
        container.querySelectorAll("button").forEach((button) => { button.disabled = true; });
        return;
    }

    const summary = getCartSummary(cart);
    itemsMarkup(document.querySelector("#checkout-itens"), cart.items);
    document.querySelector("#checkout-subtotal").textContent = formatMoney(summary.subtotal);
    document.querySelector("#checkout-desconto").textContent = formatMoney(summary.discount);
    document.querySelector("#checkout-frete").textContent = summary.shipping === null
        ? "Informe o CEP"
        : formatMoney(summary.shipping);
    document.querySelector("#checkout-total").textContent = summary.shipping === null
        ? "Calcule o frete"
        : formatMoney(summary.total);

    addressForm.elements.cep.value = cart.postalCode ? formatPostalCode(cart.postalCode) : "";
    addressForm.elements.uf.addEventListener("input", (event) => {
        event.target.value = event.target.value.replace(/[^a-z]/gi, "").slice(0, 2).toLocaleUpperCase("pt-BR");
    });
    addressForm.elements.cep.addEventListener("input", (event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
        event.target.value = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
    });
    addressForm.addEventListener("change", (event) => {
        if (event.target.name !== "cep") return;
        const result = savePostalCode(event.target.value, owner);
        if (result.saved) {
            const updated = getCartSummary(result.cart);
            document.querySelector("#checkout-frete").textContent = formatMoney(updated.shipping);
            document.querySelector("#checkout-total").textContent = formatMoney(updated.total);
        }
    });

    let currentStep = 1;
    const setStep = (step) => {
        currentStep = step;
        container.querySelectorAll("[data-etapa]").forEach((section) => {
            section.hidden = Number(section.dataset.etapa) !== step;
        });
        container.querySelectorAll("[data-indicador-etapa]").forEach((indicator) => {
            if (Number(indicator.dataset.indicadorEtapa) === step) {
                indicator.setAttribute("aria-current", "step");
            } else {
                indicator.removeAttribute("aria-current");
            }
        });
        feedback.textContent = "";
    };

    container.addEventListener("click", (event) => {
        const next = event.target.closest("[data-avancar]");
        const back = event.target.closest("[data-voltar]");
        if (back) {
            setStep(Number(back.dataset.voltar));
            return;
        }
        if (!next) return;

        if (currentStep === 1) {
            setStep(2);
            return;
        }
        if (currentStep === 2) {
            if (!addressForm.reportValidity()) return;
            if (!/^[A-Z]{2}$/.test(addressForm.elements.uf.value)) {
                feedback.textContent = "Digite uma UF com duas letras.";
                feedback.dataset.tipo = "erro";
                addressForm.elements.uf.focus();
                return;
            }
            const postal = savePostalCode(addressForm.elements.cep.value, owner);
            if (!postal.saved) {
                feedback.textContent = postal.message;
                feedback.dataset.tipo = "erro";
                addressForm.elements.cep.focus();
                return;
            }
            const updated = getCartSummary(postal.cart);
            document.querySelector("#checkout-frete").textContent = formatMoney(updated.shipping);
            document.querySelector("#checkout-total").textContent = formatMoney(updated.total);
            setStep(3);
        }
    });

    const updatePaymentFields = () => {
        const isCard = paymentForm.elements.forma.value === "Cartão";
        cardFields.hidden = !isCard;
        ["numeroCartao", "validade", "cvv"].forEach((name) => {
            paymentForm.elements[name].required = isCard;
        });
    };
    paymentForm.elements.forma.forEach((radio) => {
        radio.addEventListener("change", updatePaymentFields);
    });
    paymentForm.elements.numeroCartao.addEventListener("input", (event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 19);
        event.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
    });
    paymentForm.elements.validade.addEventListener("input", (event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
        event.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    });
    paymentForm.elements.cvv.addEventListener("input", (event) => {
        event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4);
    });
    paymentForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (currentStep !== 3 || !paymentForm.reportValidity()) return;

        const method = paymentForm.elements.forma.value;
        const cardNumber = paymentForm.elements.numeroCartao.value.replace(/\D/g, "");
        if (method === "Cartão"
            && (!luhnValid(cardNumber)
                || !validExpiry(paymentForm.elements.validade.value)
                || !/^\d{3,4}$/.test(paymentForm.elements.cvv.value))) {
            feedback.textContent = "Confira o número, a validade e o CVV do cartão.";
            feedback.dataset.tipo = "erro";
            return;
        }

        try {
            const currentCart = getCart(owner);
            const order = createPurchase({
                customer,
                cart: currentCart,
                address: {
                    cep: addressForm.elements.cep.value.replace(/\D/g, ""),
                    rua: addressForm.elements.rua.value,
                    numero: addressForm.elements.numero.value,
                    complemento: addressForm.elements.complemento.value,
                    bairro: addressForm.elements.bairro.value,
                    cidade: addressForm.elements.cidade.value,
                    uf: addressForm.elements.uf.value
                },
                payment: {
                    forma: method,
                    ...(method === "Cartão" ? { ultimosDigitos: cardNumber.slice(-4) } : {})
                }
            });
            clearCart(owner);
            onCartUpdated();
            window.history.replaceState({}, "", `finalizar-compra.html?pedido=${encodeURIComponent(order.id)}`);
            showSavedPurchase(order);
        } catch (error) {
            onError(error, feedback);
            feedback.textContent = error.message || "Não foi possível registrar o pedido.";
            feedback.dataset.tipo = "erro";
        }
    });
}

export function setupCustomerOrderHistory(session) {
    const list = document.querySelector("#meus-pedidos");
    if (!list) return;

    const orders = session?.perfil === "cliente"
        ? getCustomerPurchases(session.userId)
        : [];
    list.replaceChildren();
    const empty = document.querySelector("#sem-pedidos");
    empty.hidden = orders.length > 0;

    orders.forEach((order) => {
        const entry = document.createElement("li");
        const details = document.createElement("details");
        details.className = "pedido-historico";
        const summary = document.createElement("summary");
        const date = new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "short",
            timeStyle: "short"
        }).format(new Date(order.data));
        summary.textContent = `${order.id} · ${date} · ${formatMoney(order.total)} · ${order.status}`;

        const items = document.createElement("ul");
        itemsMarkup(items, order.itens);
        const address = document.createElement("p");
        address.textContent = `Entrega: ${order.endereco.rua}, ${order.endereco.numero} — ${order.endereco.bairro}, ${order.endereco.cidade}/${order.endereco.uf} (${formatPostalCode(order.endereco.cep)})`;
        const payment = document.createElement("p");
        payment.textContent = order.ultimosDigitos
            ? `Pagamento: ${order.pagamento} •••• ${order.ultimosDigitos}`
            : `Pagamento: ${order.pagamento}`;
        const total = document.createElement("strong");
        total.textContent = `Total: ${formatMoney(order.total)}`;
        details.append(summary, items, address, payment, total);
        entry.append(details);
        list.append(entry);
    });
}
