import { getProduct } from "../data/produtos.js";
import { readJSON, writeJSON, STORAGE_KEYS } from "./storage.js";
import { getCartSummary } from "./cart.js";

function emptyPurchaseStore() {
    return { compras: [], estoque: {}, proximoId: 1 };
}

function readPurchaseStore() {
    const store = readJSON(STORAGE_KEYS.purchases, emptyPurchaseStore());
    if (!store
        || typeof store !== "object"
        || Array.isArray(store)
        || !Array.isArray(store.compras)
        || !store.estoque
        || typeof store.estoque !== "object"
        || Array.isArray(store.estoque)
        || !Number.isSafeInteger(store.proximoId)
        || store.proximoId < 1) {
        throw new Error("Os dados de compras salvos estão em formato inválido.");
    }

    return store;
}

export function getAvailableStock(productId) {
    const product = getProduct(productId);
    if (!product) throw new Error("O produto não foi encontrado.");
    const store = readPurchaseStore();
    const stock = store.estoque[productId] ?? product.stock;
    if (!Number.isSafeInteger(stock) || stock < 0 || stock > product.stock) {
        throw new Error("O estoque salvo está em formato inválido.");
    }
    return stock;
}

export function getPurchaseById(purchaseId) {
    return readPurchaseStore().compras.find((purchase) => purchase.id === purchaseId) ?? null;
}

export function getAllPurchases() {
    return readPurchaseStore().compras
        .slice()
        .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
}

export function getCustomerPurchases(customerId) {
    return readPurchaseStore().compras
        .filter((purchase) => purchase.cliente.id === customerId)
        .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
}

export function updatePurchaseStatus(purchaseId, status) {
    const allowedStatuses = ["Aguardando pagamento", "Pago", "Enviado", "Entregue", "Cancelado"];
    if (!allowedStatuses.includes(status)) {
        throw new Error("O status informado não é válido.");
    }

    const store = readPurchaseStore();
    const index = store.compras.findIndex((purchase) => purchase.id === purchaseId);
    if (index < 0) {
        throw new Error("A compra não foi encontrada.");
    }

    const purchase = store.compras[index];
    if (purchase.status === "Cancelado") {
        throw new Error("Uma compra cancelada não pode ser alterada.");
    }
    if (status === "Aguardando pagamento" && purchase.status !== status) {
        throw new Error("Não é possível reabrir um pedido como aguardando pagamento.");
    }
    if (purchase.status === status) return purchase;

    const updatedStore = {
        ...store,
        compras: store.compras.map((item, itemIndex) => (
            itemIndex === index ? { ...item, status } : item
        )),
        estoque: { ...store.estoque }
    };

    if (status === "Cancelado") {
        const returnedQuantities = new Map();
        purchase.itens.forEach((item) => {
            const product = getProduct(item.id);
            if (!product || !Number.isSafeInteger(item.quantidade) || item.quantidade < 1) {
                throw new Error("Os itens salvos nesta compra estão inválidos.");
            }
            returnedQuantities.set(item.id, (returnedQuantities.get(item.id) ?? 0) + item.quantidade);
        });
        returnedQuantities.forEach((quantity, productId) => {
            const product = getProduct(productId);
            const currentStock = store.estoque[productId] ?? product.stock;
            const restoredStock = currentStock + quantity;
            if (!Number.isSafeInteger(currentStock) || currentStock < 0 || restoredStock > product.stock) {
                throw new Error(`Não foi possível devolver ${product.name} ao estoque.`);
            }
            updatedStore.estoque[productId] = restoredStock;
        });
    }

    writeJSON(STORAGE_KEYS.purchases, updatedStore);
    return updatedStore.compras[index];
}

function validateAddress(address) {
    return address
        && typeof address === "object"
        && typeof address.cep === "string"
        && /^\d{8}$/.test(address.cep)
        && typeof address.rua === "string"
        && address.rua.trim()
        && typeof address.numero === "string"
        && address.numero.trim()
        && typeof address.bairro === "string"
        && address.bairro.trim()
        && typeof address.cidade === "string"
        && address.cidade.trim()
        && typeof address.uf === "string"
        && /^[A-Z]{2}$/.test(address.uf);
}

export function createPurchase({ customer, cart, address, payment }) {
    if (!customer?.id || !customer.nome || !customer.email || !cart?.items?.length) {
        throw new Error("Não foi possível identificar o cliente ou os itens do pedido.");
    }
    if (!validateAddress(address)) {
        throw new Error("Confira o endereço de entrega.");
    }
    if (!payment || !["Pix", "Cartão", "Boleto"].includes(payment.forma)) {
        throw new Error("Escolha uma forma de pagamento válida.");
    }
    if (payment.forma === "Cartão" && !/^\d{4}$/.test(payment.ultimosDigitos)) {
        throw new Error("Os dados do cartão não são válidos.");
    }

    const store = readPurchaseStore();
    const products = cart.items.map((item) => {
        const product = getProduct(item.id);
        const stock = store.estoque[item.id] ?? product?.stock;
        if (!product || !Number.isSafeInteger(stock) || item.quantity > stock) {
            throw new Error(`Estoque insuficiente para ${item.name}. Atualize o carrinho.`);
        }
        return { product, item, stock };
    });

    const summary = getCartSummary(cart);
    if (summary.shipping === null) {
        throw new Error("Informe um CEP válido para calcular o frete.");
    }
    if (!Number.isSafeInteger(store.proximoId) || store.proximoId >= Number.MAX_SAFE_INTEGER) {
        throw new Error("Não foi possível gerar um número de pedido.");
    }

    const now = new Date();
    const id = `CP${String(store.proximoId).padStart(3, "0")}`;
    const order = {
        id,
        cliente: {
            id: customer.id,
            nome: customer.nome,
            email: customer.email
        },
        itens: products.map(({ item }) => ({
            id: item.id,
            nome: item.name,
            precoUnitario: item.price,
            quantidade: item.quantity
        })),
        subtotal: summary.subtotal,
        desconto: summary.discount,
        frete: summary.shipping,
        total: summary.total,
        endereco: {
            cep: address.cep,
            rua: address.rua.trim(),
            numero: address.numero.trim(),
            complemento: (address.complemento ?? "").trim(),
            bairro: address.bairro.trim(),
            cidade: address.cidade.trim(),
            uf: address.uf
        },
        pagamento: payment.forma,
        ...(payment.ultimosDigitos ? { ultimosDigitos: payment.ultimosDigitos } : {}),
        data: now.toISOString(),
        status: payment.forma === "Boleto" ? "Aguardando pagamento" : "Pago"
    };

    const updatedStore = {
        compras: [...store.compras, order],
        estoque: { ...store.estoque },
        proximoId: store.proximoId + 1
    };
    products.forEach(({ product, stock, item }) => {
        updatedStore.estoque[product.id] = stock - item.quantity;
    });

    writeJSON(STORAGE_KEYS.purchases, updatedStore);
    return structuredClone(order);
}
