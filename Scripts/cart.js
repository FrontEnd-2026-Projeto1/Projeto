import { readJSON, writeJSON, STORAGE_KEYS } from "./storage.js";

const FREE_SHIPPING_LIMIT = 40000;
const COUPONS = Object.freeze({
    BEMVINDO10: {
        type: "percentage",
        value: 10,
        minimum: 10000,
        expires: "2027-12-31"
    },
    QUERO20: {
        type: "fixed",
        value: 2000,
        minimum: 15000,
        expires: "2027-12-31"
    },
    FRETEGRATIS: {
        type: "free-shipping",
        value: 0,
        minimum: 20000,
        expires: "2027-12-31"
    }
});

function emptyCart() {
    return { items: [], coupon: "", postalCode: "" };
}

function validCart(cart) {
    const productIds = new Set();

    return cart
        && typeof cart === "object"
        && !Array.isArray(cart)
        && Array.isArray(cart.items)
        && typeof cart.coupon === "string"
        && typeof cart.postalCode === "string"
        && cart.items.every((item) => {
            if (!item
                || typeof item.id !== "string"
                || productIds.has(item.id)
                || typeof item.name !== "string"
                || typeof item.image !== "string"
                || !Number.isSafeInteger(item.price)
                || item.price < 0
                || !Number.isSafeInteger(item.quantity)
                || item.quantity < 1
                || !Number.isSafeInteger(item.stock)
                || item.stock < 1
                || item.quantity > item.stock) {
                return false;
            }

            productIds.add(item.id);
            return true;
        });
}

function readCarts() {
    const carts = readJSON(STORAGE_KEYS.cart, { visitante: emptyCart(), clientes: {} });

    if (!carts
        || typeof carts !== "object"
        || Array.isArray(carts)
        || !carts.clientes
        || typeof carts.clientes !== "object"
        || Array.isArray(carts.clientes)) {
        throw new Error("Os carrinhos salvos estão em formato inválido.");
    }

    carts.visitante ??= emptyCart();
    if (!validCart(carts.visitante)
        || Object.values(carts.clientes).some((cart) => !validCart(cart))) {
        throw new Error("Um dos carrinhos salvos está em formato inválido.");
    }

    return carts;
}

function saveCart(cart, userId) {
    const carts = readCarts();

    if (userId) {
        carts.clientes[userId] = cart;
    } else {
        carts.visitante = cart;
    }

    writeJSON(STORAGE_KEYS.cart, carts);
}

export function getCart(userId) {
    const carts = readCarts();
    const cart = userId ? carts.clientes[userId] : carts.visitante;
    return cart ? structuredClone(cart) : emptyCart();
}

export function addProductToCart(product, userId, quantity = 1) {
    if (!product
        || typeof product.id !== "string"
        || !product.id
        || typeof product.name !== "string"
        || typeof product.image !== "string"
        || !Number.isSafeInteger(product.price)
        || product.price < 0
        || !Number.isSafeInteger(product.stock)
        || product.stock < 1
        || !Number.isSafeInteger(quantity)
        || quantity < 1) {
        throw new Error("Os dados do produto não são válidos para o carrinho.");
    }

    const cart = getCart(userId);
    const existing = cart.items.find((item) => item.id === product.id);

    if (existing) {
        if (existing.quantity + quantity > product.stock) {
            return { added: false, cart };
        }
        existing.quantity += quantity;
        existing.name = product.name;
        existing.price = product.price;
        existing.image = product.image;
        existing.stock = product.stock;
    } else {
        if (quantity > product.stock) {
            return { added: false, cart };
        }
        cart.items.push({ ...product, quantity });
    }

    saveCart(cart, userId);
    return { added: true, cart };
}

export function changeCartQuantity(productId, quantity, userId, stock = null) {
    const cart = getCart(userId);
    const item = cart.items.find((entry) => entry.id === productId);
    if (item && Number.isSafeInteger(stock) && stock >= 0) {
        item.stock = stock;
    }

    if (!item || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > item.stock) {
        return { changed: false, cart };
    }

    item.quantity = quantity;
    saveCart(cart, userId);
    return { changed: true, cart };
}

export function removeCartItem(productId, userId) {
    const cart = getCart(userId);
    cart.items = cart.items.filter((item) => item.id !== productId);
    saveCart(cart, userId);
    return cart;
}

export function clearCart(userId) {
    const cart = getCart(userId);
    cart.items = [];
    cart.coupon = "";
    cart.postalCode = "";
    saveCart(cart, userId);
    return cart;
}

export function updateCartDetails(details, userId) {
    const cart = getCart(userId);
    const updated = { ...cart, ...details };
    saveCart(updated, userId);
    return updated;
}

export function mergeVisitorCart(userId) {
    const carts = readCarts();
    const visitorCart = carts.visitante;
    const customerCart = carts.clientes[userId] ?? emptyCart();

    visitorCart.items.forEach((visitorItem) => {
        const existing = customerCart.items.find((item) => item.id === visitorItem.id);

        if (existing) {
            existing.quantity = Math.min(existing.stock, existing.quantity + visitorItem.quantity);
        } else {
            customerCart.items.push(visitorItem);
        }
    });

    if (!customerCart.coupon) customerCart.coupon = visitorCart.coupon;
    if (!customerCart.postalCode) customerCart.postalCode = visitorCart.postalCode;

    carts.clientes[userId] = customerCart;
    carts.visitante = emptyCart();
    writeJSON(STORAGE_KEYS.cart, carts);
    return structuredClone(customerCart);
}

function couponStatus(code, subtotal) {
    if (!code) return { coupon: null, message: "" };
    const coupon = Object.hasOwn(COUPONS, code) ? COUPONS[code] : null;

    if (!coupon) {
        return { coupon: null, message: "Cupom não encontrado." };
    }

    const today = new Date();
    const expiry = new Date(`${coupon.expires}T23:59:59`);
    if (today > expiry) {
        return { coupon: null, message: "Esse cupom venceu." };
    }
    if (subtotal < coupon.minimum) {
        return {
            coupon: null,
            message: `Este cupom vale para compras a partir de ${formatMoney(coupon.minimum)}.`
        };
    }

    return { coupon, message: `${code} aplicado.` };
}

export function getShipping(postalCode, subtotal, coupon) {
    if (coupon?.type === "free-shipping") return 0;
    if (subtotal >= FREE_SHIPPING_LIMIT) return 0;

    const digits = postalCode.replace(/\D/g, "");
    if (digits.length !== 8) return null;

    const prefix = Number(digits.slice(0, 2));
    if (prefix <= 19) return 1590;
    if (prefix <= 39) return 2490;
    return 3490;
}

export function getCartSummary(cart) {
    const subtotal = cart.items.reduce((total, item) => total + item.price * item.quantity, 0);
    const result = couponStatus(cart.coupon, subtotal);
    const coupon = result.coupon;
    let discount = 0;

    if (coupon?.type === "percentage") {
        discount = Math.round(subtotal * coupon.value / 100);
    } else if (coupon?.type === "fixed") {
        discount = Math.min(coupon.value, subtotal);
    }

    const shipping = getShipping(cart.postalCode, subtotal, coupon);

    return {
        subtotal,
        discount,
        shipping,
        total: subtotal - discount + (shipping ?? 0),
        coupon,
        couponMessage: result.message
    };
}

export function applyCoupon(code, userId) {
    const cart = getCart(userId);
    const normalizedCode = code.trim().toLocaleUpperCase("pt-BR");
    const subtotal = cart.items.reduce((total, item) => total + item.price * item.quantity, 0);
    const result = couponStatus(normalizedCode, subtotal);

    if (!result.coupon) {
        return { applied: false, message: result.message || "Digite o código do cupom.", cart };
    }

    cart.coupon = normalizedCode;
    saveCart(cart, userId);
    return { applied: true, message: result.message, cart };
}

export function clearCoupon(userId) {
    return updateCartDetails({ coupon: "" }, userId);
}

export function savePostalCode(value, userId) {
    const digits = value.replace(/\D/g, "");
    if (digits.length !== 8) {
        return { saved: false, message: "Digite um CEP com 8 números." };
    }

    const cart = updateCartDetails({ postalCode: digits }, userId);
    return { saved: true, message: `CEP salvo: ${formatPostalCode(digits)}.`, cart };
}

export function formatMoney(value) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
    }).format(value / 100);
}

export function formatPostalCode(value) {
    return value.replace(/^(\d{5})(\d{3})$/, "$1-$2");
}

export function getCouponOptions() {
    return Object.entries(COUPONS).map(([code, coupon]) => ({
        code,
        type: coupon.type,
        value: coupon.value,
        minimum: coupon.minimum,
        expires: new Intl.DateTimeFormat("pt-BR").format(new Date(`${coupon.expires}T12:00:00`))
    }));
}
