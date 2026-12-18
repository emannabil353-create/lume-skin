const CART_KEY = "lumeCart";
const ORDERS_KEY = "lumeOrders";
const STOCK_KEY = "lumeProducts";
const LOW_STOCK_THRESHOLD = 5;

const DEFAULT_STOCK = {
    "Rose Gel Cleanser": 15,
    "Hydra Serum": 12,
    "SPF 50 Fluid": 10,
    "Moisture Cream": 8,
    "Balancing Toner": 14,
    "Acne Care Serum": 6,
    "Soothing Cream": 9,
    "Clay Mask": 11,
    "Facial Oil": 7
};

const checkoutEmpty = document.getElementById("checkoutEmpty");
const checkoutGrid = document.getElementById("checkoutGrid");
const checkoutForm = document.getElementById("checkoutForm");
const checkoutItems = document.getElementById("checkoutItems");
const deliveryMethod = document.getElementById("deliveryMethod");
const paymentMethod = document.getElementById("paymentMethod");
const promoCodeInput = document.getElementById("promoCode");
const applyPromoBtn = document.getElementById("applyPromoBtn");
const promoMessage = document.getElementById("promoMessage");
const checkoutError = document.getElementById("checkoutError");
const summarySubtotal = document.getElementById("summarySubtotal");
const summaryDiscount = document.getElementById("summaryDiscount");
const summaryDelivery = document.getElementById("summaryDelivery");
const summaryTotal = document.getElementById("summaryTotal");
const orderConfirmation = document.getElementById("orderConfirmation");
const orderNumberText = document.getElementById("orderNumberText");
const orderStatusText = document.getElementById("orderStatusText");
const orderStockNotice = document.getElementById("orderStockNotice");

let cart = [];
let discountRate = 0;

function readJSON(key, fallback) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key));
        return parsed ?? fallback;
    } catch {
        return fallback;
    }
}

function getStockMap() {
    const saved = readJSON(STOCK_KEY, null);
    if (saved && typeof saved === "object") {
        return saved;
    }
    localStorage.setItem(STOCK_KEY, JSON.stringify(DEFAULT_STOCK));
    return { ...DEFAULT_STOCK };
}

function loadCheckout() {
    const parsedCart = readJSON(CART_KEY, []);
    cart = Array.isArray(parsedCart) ? parsedCart : [];

    if (cart.length === 0) {
        checkoutGrid.style.display = "none";
        checkoutEmpty.style.display = "block";
        return;
    }

    checkoutEmpty.style.display = "none";
    checkoutGrid.style.display = "grid";
    renderSummary();
}

function getDeliveryFee() {
    const selected = deliveryMethod.options[deliveryMethod.selectedIndex];
    return Number(selected?.dataset.fee) || 0;
}

function renderSummary() {
    checkoutItems.innerHTML = "";

    let subtotal = 0;
    cart.forEach((item) => {
        const qty = Number(item.quantity) || 1;
        const price = Number(item.price) || 0;
        const lineTotal = price * qty;
        subtotal += lineTotal;

        const row = document.createElement("div");
        row.className = "checkout-item-row";
        row.innerHTML = `<span>${item.name} × ${qty}</span><strong>${lineTotal.toLocaleString()} EGP</strong>`;
        checkoutItems.appendChild(row);
    });

    const discountAmount = Math.round(subtotal * discountRate);
    const deliveryFee = getDeliveryFee();
    const total = Math.max(0, subtotal - discountAmount + deliveryFee);

    summarySubtotal.textContent = `${subtotal.toLocaleString()} EGP`;
    summaryDiscount.textContent = `-${discountAmount.toLocaleString()} EGP`;
    summaryDelivery.textContent = `${deliveryFee.toLocaleString()} EGP`;
    summaryTotal.textContent = `${total.toLocaleString()} EGP`;
}

applyPromoBtn.addEventListener("click", () => {
    const code = promoCodeInput.value.trim().toUpperCase();
    if (!code) {
        discountRate = 0;
        promoMessage.textContent = "";
        renderSummary();
        return;
    }

    if (code === "LUME10") {
        discountRate = 0.1;
        promoMessage.textContent = "10% discount applied.";
    } else {
        discountRate = 0;
        promoMessage.textContent = "This code is not valid.";
    }
    renderSummary();
});

deliveryMethod.addEventListener("change", renderSummary);

function validateAndDeductStock(stockMap) {
    for (const item of cart) {
        const qty = Number(item.quantity) || 1;
        const available = Number(stockMap[item.name] ?? 10);
        if (available < qty) {
            return {
                ok: false,
                message: `Insufficient stock for "${item.name}" (${available} left).`
            };
        }
    }

    const lowStockItems = [];
    for (const item of cart) {
        const qty = Number(item.quantity) || 1;
        const current = Number(stockMap[item.name] ?? 10);
        const updated = current - qty;
        stockMap[item.name] = updated;
        if (updated <= LOW_STOCK_THRESHOLD) {
            lowStockItems.push(`${item.name} (${updated} left)`);
        }
    }

    return { ok: true, lowStockItems };
}

checkoutForm.addEventListener("submit", (event) => {
    event.preventDefault();
    checkoutError.textContent = "";

    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const address = document.getElementById("address").value.trim();

    if (!fullName || phone.length < 8 || address.length < 8) {
        checkoutError.textContent = "Please enter your full name, valid phone, and complete delivery address.";
        return;
    }

    const stockMap = getStockMap();
    const stockResult = validateAndDeductStock(stockMap);
    if (!stockResult.ok) {
        checkoutError.textContent = stockResult.message;
        return;
    }

    const subtotal = cart.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
        0
    );
    const discountAmount = Math.round(subtotal * discountRate);
    const deliveryFee = getDeliveryFee();
    const total = Math.max(0, subtotal - discountAmount + deliveryFee);

    const order = {
        id: "ORD-" + Date.now().toString().slice(-6),
        createdAt: new Date().toISOString(),
        customer: { fullName, phone, address },
        deliveryMethod: deliveryMethod.value,
        paymentMethod: paymentMethod.value,
        paymentStatus: "Pending",
        status: "Pending",
        items: cart,
        subtotal,
        discountAmount,
        deliveryFee,
        total
    };

    const existingOrders = readJSON(ORDERS_KEY, []);
    const orders = Array.isArray(existingOrders) ? existingOrders : [];
    orders.unshift(order);

    localStorage.setItem(STOCK_KEY, JSON.stringify(stockMap));
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    localStorage.setItem(CART_KEY, JSON.stringify([]));

    if (window.syncCartCount) {
        window.syncCartCount();
    }

    checkoutGrid.style.display = "none";
    orderConfirmation.style.display = "block";
    orderNumberText.textContent = `Order Number: ${order.id} — Total: ${total.toLocaleString()} EGP`;
    orderStatusText.textContent = `Status: ${order.status} | Payment: ${order.paymentStatus}`;
    orderStockNotice.textContent = stockResult.lowStockItems.length
        ? `Low stock alert for admin: ${stockResult.lowStockItems.join(", ")}`
        : "";
});

document.addEventListener("DOMContentLoaded", loadCheckout);