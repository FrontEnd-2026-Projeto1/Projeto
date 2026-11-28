import { listCustomers, setCustomerBlocked } from "./customers.js";
import { getAllPurchases, updatePurchaseStatus } from "./purchases.js";
import { readJSON, writeJSON, STORAGE_KEYS } from "./storage.js";
import { formatCPF, isValidEmail, normalizeEmail } from "./utils.js";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });
const dateOnly = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
const PAGE_SIZE = 10;
const PAID_STATUSES = new Set(["Pago", "Enviado", "Entregue"]);
const SVG_NS = "http://www.w3.org/2000/svg";

function normalizeText(value) {
    return String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .trim();
}

function compactDigits(value) {
    return String(value ?? "").replace(/\D/g, "");
}

function localDateValue(value) {
    const date = value instanceof Date ? value : new Date(value);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function readContactMessages() {
    const messages = readJSON(STORAGE_KEYS.contactMessages, []);
    if (!Array.isArray(messages) || messages.some((message) => (
        !message
        || typeof message.id !== "string"
        || typeof message.nome !== "string"
        || typeof message.email !== "string"
        || typeof message.mensagem !== "string"
        || typeof message.data !== "string"
        || typeof message.lida !== "boolean"
    ))) {
        throw new Error("As mensagens de contato salvas estão em formato inválido.");
    }
    return messages;
}

export function saveContactMessage({ nome, email, mensagem }) {
    const cleanName = String(nome ?? "").trim().replace(/\s+/g, " ");
    const cleanEmail = normalizeEmail(String(email ?? ""));
    const cleanMessage = String(mensagem ?? "").trim();
    if (cleanName.length < 3 || cleanName.length > 100) {
        throw new Error("Digite seu nome (entre 3 e 100 caracteres).");
    }
    if (!isValidEmail(cleanEmail)) {
        throw new Error("Digite um e-mail válido.");
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 1000) {
        throw new Error("A mensagem deve ter entre 10 e 1000 caracteres.");
    }

    const entry = {
        id: crypto.randomUUID(),
        nome: cleanName,
        email: cleanEmail,
        mensagem: cleanMessage,
        data: new Date().toISOString(),
        lida: false
    };
    writeJSON(STORAGE_KEYS.contactMessages, [...readContactMessages(), entry]);
    return entry;
}

function markContactMessageRead(id) {
    const messages = readContactMessages();
    const index = messages.findIndex((message) => message.id === id);
    if (index < 0) throw new Error("A mensagem não foi encontrada.");
    if (messages[index].lida) return;
    writeJSON(STORAGE_KEYS.contactMessages, messages.map((message, itemIndex) => (
        itemIndex === index ? { ...message, lida: true } : message
    )));
}

function textCell(value) {
    const cell = document.createElement("td");
    cell.textContent = value;
    return cell;
}

function emptyRow(body, columnCount, message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = columnCount;
    cell.className = "estado-vazio";
    cell.textContent = message;
    row.append(cell);
    body.replaceChildren(row);
}

function appendHighlight(element, value, term, digitsOnly = false) {
    const text = String(value ?? "");
    const normalizedTerm = digitsOnly ? compactDigits(term) : normalizeText(term);
    if (!normalizedTerm) {
        element.textContent = text;
        return;
    }

    let normalizedText = "";
    const positions = [];
    let offset = 0;
    for (const character of text) {
        const start = offset;
        offset += character.length;
        let normalized = character.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        normalized = normalized.toLocaleLowerCase("pt-BR");
        if (digitsOnly) normalized = normalized.replace(/\D/g, "");
        for (const unit of normalized) {
            normalizedText += unit;
            positions.push({ start, end: offset });
        }
    }

    const index = normalizedText.indexOf(normalizedTerm);
    if (index < 0 || !positions[index] || !positions[index + normalizedTerm.length - 1]) {
        element.textContent = text;
        return;
    }

    const start = positions[index].start;
    const end = positions[index + normalizedTerm.length - 1].end;
    element.append(document.createTextNode(text.slice(0, start)));
    const mark = document.createElement("mark");
    mark.textContent = text.slice(start, end);
    element.append(mark, document.createTextNode(text.slice(end)));
}

function downloadCSV(filename, headers, rows) {
    const escapeCell = (value) => {
        let cell = String(value ?? "");
        if (/^[\s]*[=+\-@]/.test(cell)) cell = `'${cell}`;
        return `"${cell.replace(/"/g, '""')}"`;
    };
    const content = `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n")}`;
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function appendSvgElement(parent, name, attributes, text = "") {
    const element = document.createElementNS(SVG_NS, name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
    if (text) element.textContent = text;
    parent.append(element);
    return element;
}

function renderSalesChart(container, purchases) {
    container.replaceChildren();
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(start);
        date.setDate(start.getDate() + index);
        return { date, total: 0 };
    });

    purchases.filter((purchase) => PAID_STATUSES.has(purchase.status)).forEach((purchase) => {
        const purchasedAt = new Date(purchase.data);
        const day = days.find(({ date }) => date.toDateString() === purchasedAt.toDateString());
        if (day) day.total += purchase.total;
    });

    const maximum = Math.max(...days.map((day) => day.total), 1);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 700 250");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Vendas por dia nos últimos sete dias");
    appendSvgElement(svg, "line", { x1: 34, y1: 202, x2: 690, y2: 202, stroke: "#d5dce3" });

    days.forEach(({ date, total }, index) => {
        const x = 48 + index * 92;
        const height = total ? Math.max(4, (total / maximum) * 142) : 0;
        appendSvgElement(svg, "rect", {
            x, y: 198 - height, width: 44, height,
            rx: 5, fill: "#174a78"
        });
        appendSvgElement(svg, "text", {
            x: x + 22, y: 220, "text-anchor": "middle", fill: "#52616e", "font-size": 12
        }, dateOnly.format(date));
        appendSvgElement(svg, "text", {
            x: x + 22, y: Math.max(14, 188 - height), "text-anchor": "middle",
            fill: "#193e60", "font-size": 11
        }, money.format(total / 100));
    });
    container.append(svg);
}

function renderIndicators(container, chart, customers, purchases) {
    const revenueOrders = purchases.filter((purchase) => PAID_STATUSES.has(purchase.status));
    const revenue = revenueOrders.reduce((total, purchase) => total + purchase.total, 0);
    const metrics = [
        ["Clientes", String(customers.filter((customer) => customer.perfil === "cliente").length)],
        ["Compras", String(purchases.length)],
        ["Faturamento", money.format(revenue / 100)],
        ["Ticket médio", money.format(revenueOrders.length ? revenue / revenueOrders.length / 100 : 0)]
    ];
    const cards = metrics.map(([label, value]) => {
        const card = document.createElement("article");
        card.className = "cartao-indicador";
        const title = document.createElement("h3");
        title.textContent = label;
        const number = document.createElement("p");
        number.textContent = value;
        card.append(title, number);
        return card;
    });

    const productTotals = new Map();
    purchases.filter((purchase) => purchase.status !== "Cancelado").forEach((purchase) => {
        purchase.itens.forEach((item) => {
            productTotals.set(item.nome, (productTotals.get(item.nome) ?? 0) + item.quantidade);
        });
    });
    const topProducts = Array.from(productTotals.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
        .slice(0, 5);
    const topCard = document.createElement("article");
    topCard.className = "cartao-indicador cartao-mais-vendidos";
    const title = document.createElement("h3");
    title.textContent = "5 produtos mais vendidos";
    const list = document.createElement("ol");
    if (!topProducts.length) {
        const item = document.createElement("li");
        item.textContent = "Ainda não há vendas.";
        list.append(item);
    } else {
        topProducts.forEach(([name, quantity]) => {
            const item = document.createElement("li");
            item.textContent = `${name} — ${quantity} un.`;
            list.append(item);
        });
    }
    topCard.append(title, list);
    container.replaceChildren(...cards, topCard);
    renderSalesChart(chart, purchases);
}

function readClientRows() {
    return listCustomers().filter((customer) => customer.perfil === "cliente");
}

function setupCustomers(onError) {
    const form = document.querySelector("#busca-clientes");
    const body = document.querySelector("#linhas-clientes");
    if (!form || !body) return () => {};

    const summary = document.querySelector("#resumo-clientes");
    const pageLabel = document.querySelector("#pagina-clientes");
    const previous = document.querySelector("#pagina-anterior");
    const next = document.querySelector("#pagina-proxima");
    let page = 1;
    let sortKey = "nome";
    let sortDirection = 1;
    let matchingRows = [];
    let currentPageRows = [];

    const getFilteredRows = () => {
        const criterion = form.elements.criterio.value;
        const term = form.elements.termo.value.trim();
        const normalizedTerm = criterion === "cpf" ? compactDigits(term) : normalizeText(term);
        const fieldByCriterion = { nome: "nome", id: "id", email: "email", cpf: "cpf" };
        return readClientRows().filter((customer) => {
            if (!normalizedTerm) return true;
            const value = customer[fieldByCriterion[criterion]] ?? "";
            const normalizedValue = criterion === "cpf" ? compactDigits(value) : normalizeText(value);
            return normalizedValue.includes(normalizedTerm);
        });
    };

    const render = () => {
        try {
            matchingRows = getFilteredRows();
            matchingRows.sort((a, b) => {
                const left = sortKey === "cpf" ? compactDigits(a[sortKey]) : normalizeText(a[sortKey]);
                const right = sortKey === "cpf" ? compactDigits(b[sortKey]) : normalizeText(b[sortKey]);
                return left.localeCompare(right, "pt-BR", { numeric: true }) * sortDirection;
            });
            const pageCount = Math.max(1, Math.ceil(matchingRows.length / PAGE_SIZE));
            page = Math.min(page, pageCount);
            const start = (page - 1) * PAGE_SIZE;
            currentPageRows = matchingRows.slice(start, start + PAGE_SIZE);
            const term = form.elements.termo.value.trim();
            const criterion = form.elements.criterio.value;
            const field = { nome: "nome", id: "id", email: "email", cpf: "cpf" }[criterion];

            if (!currentPageRows.length) {
                emptyRow(body, 6, "Nenhum cliente encontrado.");
            } else {
                const rows = currentPageRows.map((customer) => {
                    const row = document.createElement("tr");
                    const id = document.createElement("th");
                    id.scope = "row";
                    appendHighlight(id, customer.id, field === "id" ? term : "");
                    const name = document.createElement("td");
                    appendHighlight(name, customer.nome, field === "nome" ? term : "");
                    const email = document.createElement("td");
                    appendHighlight(email, customer.email, field === "email" ? term : "");
                    const cpf = document.createElement("td");
                    appendHighlight(cpf, formatCPF(customer.cpf), field === "cpf" ? term : "", true);
                    const situation = textCell(customer.bloqueado ? "Bloqueado" : "Ativo");
                    const actionCell = document.createElement("td");
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "botao botao-secundario botao-bloqueio";
                    button.dataset.bloquearCliente = customer.id;
                    button.dataset.bloqueado = String(Boolean(customer.bloqueado));
                    button.textContent = customer.bloqueado ? "Desbloquear" : "Bloquear";
                    button.setAttribute("aria-label", `${button.textContent} ${customer.nome}`);
                    actionCell.append(button);
                    row.append(id, name, email, cpf, situation, actionCell);
                    return row;
                });
                body.replaceChildren(...rows);
            }

            summary.textContent = `${matchingRows.length} de ${readClientRows().length} clientes`;
            pageLabel.textContent = `Página ${page} de ${pageCount}`;
            previous.disabled = page <= 1;
            next.disabled = page >= pageCount;
            document.querySelectorAll("[data-ordenar-cliente]").forEach((header) => {
                const active = header.dataset.ordenarCliente === sortKey;
                header.setAttribute(
                    "aria-sort",
                    active ? (sortDirection > 0 ? "ascending" : "descending") : "none"
                );
            });
        } catch (error) {
            onError(error);
        }
    };

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        page = 1;
        render();
    });
    form.elements.termo.addEventListener("input", () => {
        page = 1;
        render();
    });
    form.elements.criterio.addEventListener("change", () => {
        page = 1;
        render();
    });
    document.querySelectorAll("[data-ordenar-cliente]").forEach((header) => {
        header.querySelector("button").addEventListener("click", () => {
            const key = header.dataset.ordenarCliente;
            if (sortKey === key) sortDirection *= -1;
            else {
                sortKey = key;
                sortDirection = 1;
            }
            render();
        });
    });
    previous.addEventListener("click", () => {
        page -= 1;
        render();
    });
    next.addEventListener("click", () => {
        page += 1;
        render();
    });
    body.addEventListener("click", (event) => {
        const button = event.target.closest("[data-bloquear-cliente]");
        if (!button) return;
        try {
            const willBlock = button.dataset.bloqueado !== "true";
            setCustomerBlocked(button.dataset.bloquearCliente, willBlock);
            render();
        } catch (error) {
            onError(error);
        }
    });

    render();
    return render;
}

function readPurchaseFilters(form) {
    const values = new FormData(form);
    const minimum = String(values.get("valorMinimo") ?? "").trim();
    const maximum = String(values.get("valorMaximo") ?? "").trim();
    const minAmount = minimum === "" ? null : Math.round(Number(minimum) * 100);
    const maxAmount = maximum === "" ? null : Math.round(Number(maximum) * 100);
    const error = document.querySelector("#erro-filtros-compras");
    if ((minAmount !== null && (!Number.isSafeInteger(minAmount) || minAmount < 0))
        || (maxAmount !== null && (!Number.isSafeInteger(maxAmount) || maxAmount < 0))) {
        error.textContent = "Informe valores válidos.";
        return null;
    }
    if (minAmount !== null && maxAmount !== null && minAmount > maxAmount) {
        error.textContent = "O valor mínimo não pode ser maior que o máximo.";
        return null;
    }
    const from = String(values.get("dataInicial") ?? "");
    const to = String(values.get("dataFinal") ?? "");
    if (from && to && from > to) {
        error.textContent = "A data inicial não pode ser posterior à data final.";
        return null;
    }
    error.textContent = "";
    return {
        id: normalizeText(values.get("id")),
        customer: normalizeText(values.get("cliente")),
        product: normalizeText(values.get("produto")),
        from,
        to,
        minAmount,
        maxAmount
    };
}

function purchaseMatches(purchase, filters) {
    const date = localDateValue(purchase.data);
    return (!filters.id || normalizeText(purchase.id).includes(filters.id))
        && (!filters.customer
            || normalizeText(`${purchase.cliente.nome} ${purchase.cliente.email} ${purchase.cliente.id}`).includes(filters.customer))
        && (!filters.product
            || purchase.itens.some((item) => normalizeText(item.nome).includes(filters.product)))
        && (!filters.from || date >= filters.from)
        && (!filters.to || date <= filters.to)
        && (filters.minAmount === null || purchase.total >= filters.minAmount)
        && (filters.maxAmount === null || purchase.total <= filters.maxAmount);
}

function setupPurchases(onError) {
    const form = document.querySelector("#busca-compras");
    const body = document.querySelector("#linhas-compras");
    const dialog = document.querySelector("#detalhe-compra");
    if (!form || !body || !dialog) return () => {};

    const summary = document.querySelector("#resumo-compras");
    const detail = document.querySelector("#conteudo-detalhe-compra");
    const statusForm = document.querySelector("#form-status-compra");
    const statusMessage = document.querySelector("#mensagem-status-compra");
    let filteredPurchases = [];
    let selectedPurchaseId = null;
    let filters = readPurchaseFilters(form);

    const render = () => {
        try {
            filters = readPurchaseFilters(form);
            if (!filters) return;
            filteredPurchases = getAllPurchases().filter((purchase) => purchaseMatches(purchase, filters));
            if (!filteredPurchases.length) {
                emptyRow(body, 8, "Nenhuma compra encontrada.");
            } else {
                const rows = filteredPurchases.map((purchase) => {
                    const row = document.createElement("tr");
                    const id = document.createElement("th");
                    id.scope = "row";
                    id.textContent = purchase.id;
                    const productsList = purchase.itens
                        .map((item) => `${item.nome} × ${item.quantidade}`)
                        .join(", ");
                    const quantity = purchase.itens.reduce((sum, item) => sum + item.quantidade, 0);
                    const date = dateTime.format(new Date(purchase.data));
                    const actionCell = document.createElement("td");
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "botao botao-secundario";
                    button.dataset.detalharCompra = purchase.id;
                    button.textContent = "Ver detalhes";
                    button.setAttribute("aria-label", `Ver detalhes da compra ${purchase.id}`);
                    actionCell.append(button);
                    row.append(
                        id,
                        textCell(purchase.cliente.nome),
                        textCell(productsList),
                        textCell(String(quantity)),
                        textCell(money.format(purchase.total / 100)),
                        textCell(date),
                        textCell(purchase.status),
                        actionCell
                    );
                    return row;
                });
                body.replaceChildren(...rows);
            }

            const total = filteredPurchases.reduce((sum, purchase) => sum + purchase.total, 0);
            summary.textContent = `${filteredPurchases.length} compras · Soma do resultado: ${money.format(total / 100)}`;
        } catch (error) {
            onError(error);
        }
    };

    const openPurchase = (purchase) => {
        selectedPurchaseId = purchase.id;
        detail.replaceChildren();
        const addLine = (label, value) => {
            const paragraph = document.createElement("p");
            const strong = document.createElement("strong");
            strong.textContent = `${label}: `;
            paragraph.append(strong, document.createTextNode(value));
            detail.append(paragraph);
        };
        addLine("Pedido", purchase.id);
        addLine("Cliente", `${purchase.cliente.nome} (${purchase.cliente.id}) · ${purchase.cliente.email}`);
        addLine("Data", dateTime.format(new Date(purchase.data)));
        addLine("Endereço", `${purchase.endereco.rua}, ${purchase.endereco.numero} — ${purchase.endereco.bairro}, ${purchase.endereco.cidade}/${purchase.endereco.uf} (${purchase.endereco.cep})`);
        addLine("Pagamento", `${purchase.pagamento}${purchase.ultimosDigitos ? ` •••• ${purchase.ultimosDigitos}` : ""}`);
        const items = document.createElement("ul");
        purchase.itens.forEach((item) => {
            const line = document.createElement("li");
            line.textContent = `${item.nome} × ${item.quantidade} — ${money.format(item.precoUnitario * item.quantidade / 100)}`;
            items.append(line);
        });
        detail.append(items);
        addLine("Subtotal", money.format(purchase.subtotal / 100));
        addLine("Desconto", money.format(purchase.desconto / 100));
        addLine("Frete", money.format(purchase.frete / 100));
        addLine("Total", money.format(purchase.total / 100));
        statusForm.elements.status.value = purchase.status === "Aguardando pagamento"
            ? "Aguardando pagamento"
            : purchase.status;
        const cancelled = purchase.status === "Cancelado";
        statusForm.elements.status.disabled = cancelled;
        document.querySelector("#salvar-status-compra").disabled = cancelled;
        statusMessage.textContent = cancelled ? "Este pedido já foi cancelado." : "";
        dialog.showModal();
    };

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        render();
    });
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("reset", () => window.setTimeout(render, 0));
    body.addEventListener("click", (event) => {
        const button = event.target.closest("[data-detalhar-compra]");
        if (!button) return;
        try {
            const purchase = getAllPurchases().find((item) => item.id === button.dataset.detalharCompra);
            if (!purchase) throw new Error("A compra não foi encontrada.");
            openPurchase(purchase);
        } catch (error) {
            onError(error);
        }
    });
    document.querySelector("#fechar-detalhe-compra").addEventListener("click", () => dialog.close());
    statusForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!selectedPurchaseId) return;
        try {
            const updated = updatePurchaseStatus(selectedPurchaseId, statusForm.elements.status.value);
            render();
            openPurchase(updated);
            statusMessage.textContent = updated.status === "Cancelado"
                ? "Pedido cancelado e itens devolvidos ao estoque."
                : "Status atualizado.";
        } catch (error) {
            onError(error);
        }
    });
    document.querySelector("#exportar-compras").addEventListener("click", () => {
        downloadCSV(
            "compras-adriexpress.csv",
            ["ID", "Cliente", "E-mail", "Produtos", "Quantidade", "Subtotal", "Desconto", "Frete", "Total", "Pagamento", "Status", "Data"],
            filteredPurchases.map((purchase) => [
                purchase.id,
                purchase.cliente.nome,
                purchase.cliente.email,
                purchase.itens.map((item) => `${item.nome} x ${item.quantidade}`).join("; "),
                purchase.itens.reduce((sum, item) => sum + item.quantidade, 0),
                (purchase.subtotal / 100).toFixed(2),
                (purchase.desconto / 100).toFixed(2),
                (purchase.frete / 100).toFixed(2),
                (purchase.total / 100).toFixed(2),
                purchase.pagamento,
                purchase.status,
                dateTime.format(new Date(purchase.data))
            ])
        );
    });
    document.querySelector("#imprimir-relatorio").addEventListener("click", () => {
        const issuedAt = document.querySelector("#emissao-relatorio");
        const footer = document.querySelector("#responsavel-relatorio");
        issuedAt.replaceChildren();
        const label = document.createElement("strong");
        label.textContent = "Emitido em";
        issuedAt.append(label, document.createElement("br"), document.createTextNode(dateTime.format(new Date())));
        footer.textContent = document.querySelector("#responsavel-relatorio").textContent;
        window.print();
    });
    document.querySelector("#exportar-clientes").addEventListener("click", () => {
        const criterion = document.querySelector("#criterio-cliente").value;
        const term = document.querySelector("#termo-cliente").value.trim();
        const field = { nome: "nome", id: "id", email: "email", cpf: "cpf" }[criterion];
        const normalizedTerm = criterion === "cpf" ? compactDigits(term) : normalizeText(term);
        const clients = readClientRows().filter((customer) => {
            if (!normalizedTerm) return true;
            const value = criterion === "cpf" ? compactDigits(customer.cpf) : normalizeText(customer[field]);
            return value.includes(normalizedTerm);
        }).sort((a, b) => normalizeText(a.nome).localeCompare(normalizeText(b.nome), "pt-BR"));
        downloadCSV(
            "clientes-adriexpress.csv",
            ["ID", "Nome", "E-mail", "CPF", "Telefone", "Situação"],
            clients.map((customer) => [
                customer.id,
                customer.nome,
                customer.email,
                formatCPF(customer.cpf),
                customer.telefone,
                customer.bloqueado ? "Bloqueado" : "Ativo"
            ])
        );
    });

    render();
    return render;
}

function setupMessages(onError) {
    const body = document.querySelector("#linhas-mensagens");
    if (!body) return () => {};

    const render = () => {
        try {
            const messages = readContactMessages()
                .slice()
                .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
            if (!messages.length) {
                emptyRow(body, 6, "Ainda não há mensagens.");
                return;
            }
            const rows = messages.map((message) => {
                const row = document.createElement("tr");
                const date = dateTime.format(new Date(message.data));
                const action = document.createElement("td");
                if (message.lida) {
                    action.textContent = "Lida";
                } else {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "botao botao-secundario";
                    button.dataset.marcarMensagem = message.id;
                    button.textContent = "Marcar como lida";
                    action.append(button);
                }
                row.append(
                    textCell(date),
                    textCell(message.nome),
                    textCell(message.email),
                    textCell(message.mensagem),
                    textCell(message.lida ? "Lida" : "Não lida"),
                    action
                );
                return row;
            });
            body.replaceChildren(...rows);
        } catch (error) {
            onError(error);
        }
    };

    body.addEventListener("click", (event) => {
        const button = event.target.closest("[data-marcar-mensagem]");
        if (!button) return;
        try {
            markContactMessageRead(button.dataset.marcarMensagem);
            render();
        } catch (error) {
            onError(error);
        }
    });
    render();
    return render;
}

export function setupContactForm(onNotice, onError) {
    const form = document.querySelector("#form-contato-inicio");
    if (!form) return;
    const feedback = document.querySelector("#contato-mensagem");
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        feedback.textContent = "";
        const data = new FormData(form);
        try {
            saveContactMessage({
                nome: data.get("nome"),
                email: data.get("email"),
                mensagem: data.get("mensagem")
            });
            form.reset();
            onNotice("Mensagem enviada. Obrigado pelo contato.");
        } catch (error) {
            if (/Digite|mensagem deve/i.test(error.message)) {
                feedback.textContent = error.message;
                feedback.dataset.tipo = "erro";
                return;
            }
            onError(error, feedback);
        }
    });
}

export function setupAdminDashboard(session, admin, onError) {
    if (document.querySelector("#linhas-clientes") === null) return;
    if (session?.perfil !== "administrador" || !admin) {
        throw new Error("A área administrativa exige uma sessão de administrador.");
    }

    const renderClients = setupCustomers(onError);
    const renderPurchases = setupPurchases(onError);
    const renderMessages = setupMessages(onError);
    const indicators = document.querySelector("#indicadores");
    const chart = document.querySelector("#grafico-vendas");

    const renderAll = () => {
        try {
            const customers = listCustomers();
            const purchases = getAllPurchases();
            renderIndicators(indicators, chart, customers, purchases);
            renderClients();
            renderPurchases();
            renderMessages();
        } catch (error) {
            onError(error);
        }
    };

    document.querySelector("#responsavel-relatorio").textContent = `Responsável: ${admin.nome}`;
    const issuedAt = document.querySelector("#emissao-relatorio");
    const label = document.createElement("strong");
    label.textContent = "Emitido em";
    issuedAt.append(label, document.createElement("br"), document.createTextNode(dateTime.format(new Date())));
    window.addEventListener("storage", (event) => {
        if ([null, STORAGE_KEYS.customers, STORAGE_KEYS.purchases, STORAGE_KEYS.contactMessages].includes(event.key)) {
            renderAll();
        }
    });
    renderAll();
}
