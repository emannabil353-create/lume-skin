const CART_KEY = "lumeCart";
const ORDERS_KEY = "lumeOrders";
const EMAIL_RECEIPT_KEY = "lumeLastEmailReceipt";

function getCart() {
    try {
        const parsed = JSON.parse(localStorage.getItem(CART_KEY));
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function getOrders() {
    try {
        const parsed = JSON.parse(localStorage.getItem(ORDERS_KEY));
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function formatEgp(val) {
    return (Number(val) || 0).toLocaleString("en-US") + " EGP";
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// --- Toast Notification (إشعار الإيميل العلوي) ---
const emailToast = document.getElementById("emailToast");
const customerEmailInput = document.getElementById("customerEmail");
let toastTimer;

function showEmailToast(message) {
    if (!emailToast) return;
    emailToast.textContent = message;
    emailToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        emailToast.classList.remove("show");
    }, 3500);
}

customerEmailInput?.addEventListener("blur", () => {
    const email = customerEmailInput.value.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showEmailToast(`Confirmation email will be sent to ${email}`);
    }
});

// --- Order Summary ---
function renderSummary() {
    const cart = getCart();
    const itemsEl = document.getElementById("summaryItems");
    const subtotalEl = document.getElementById("summarySubtotal");
    const shippingEl = document.getElementById("summaryShipping");
    const totalEl = document.getElementById("summaryTotal");

    if (!itemsEl) return;

    if (cart.length === 0) {
        itemsEl.innerHTML = `<p style="color:#6b7280;font-size:14px;">Your cart is empty.</p>`;
        subtotalEl.textContent = "0 EGP";
        shippingEl.textContent = "0 EGP";
        totalEl.textContent = "0 EGP";
        return;
    }

    const subtotal = cart.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
        0
    );
    const shipping = subtotal >= 800 ? 0 : 50;
    const total = subtotal + shipping;

    itemsEl.innerHTML = cart
        .map(
            (item) => `
            <div class="summary-item">
                <span>${escapeHtml(item.name)} × ${item.quantity || 1}</span>
                <strong>${formatEgp((Number(item.price) || 0) * (Number(item.quantity) || 1))}</strong>
            </div>
        `
        )
        .join("");

    subtotalEl.textContent = formatEgp(subtotal);
    shippingEl.textContent = shipping === 0 ? "Free" : formatEgp(shipping);
    totalEl.textContent = formatEgp(total);
}

// --- Payment Logic (COD / Visa Mock) ---
const paymentRadios = document.querySelectorAll('input[name="paymentMethod"]');
const visaFields = document.getElementById("visaFields");
const cardNameInput = document.getElementById("cardName");
const cardNumberInput = document.getElementById("cardNumber");
const cardExpiryInput = document.getElementById("cardExpiry");
const cardCvvInput = document.getElementById("cardCvv");

function getSelectedPaymentMethod() {
    return document.querySelector('input[name="paymentMethod"]:checked')?.value || "COD";
}

function toggleVisaFields() {
    const isVisa = getSelectedPaymentMethod() === "Visa";
    if (visaFields) visaFields.style.display = isVisa ? "block" : "none";
}

paymentRadios.forEach((r) => r.addEventListener("change", toggleVisaFields));

cardNumberInput?.addEventListener("input", (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
    e.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
});

cardExpiryInput?.addEventListener("input", (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
    e.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});

function validateAndGetPayment() {
    const method = getSelectedPaymentMethod();
    if (method !== "Visa") {
        return { ok: true, payment: { method: "COD", status: "Unpaid (On Delivery)" } };
    }

    const name = (cardNameInput?.value || "").trim();
    const digits = (cardNumberInput?.value || "").replace(/\D/g, "");
    const expiry = (cardExpiryInput?.value || "").trim();
    const cvv = (cardCvvInput?.value || "").replace(/\D/g, "");

    if (!name) return { ok: false, error: "Please enter the cardholder name." };
    if (digits.length < 13 || digits.length > 16) return { ok: false, error: "Please enter a valid card number." };
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return { ok: false, error: "Please enter expiry as MM/YY." };
    if (cvv.length < 3 || cvv.length > 4) return { ok: false, error: "Please enter a valid CVV." };

    return {
        ok: true,
        payment: {
            method: "Visa",
            cardLast4: digits.slice(-4),
            status: "Paid (Demo)"
        }
    };
}

// --- Submit Checkout Form ---
document.getElementById("checkoutForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const msgEl = document.getElementById("checkoutMessage");
    const previewEl = document.getElementById("emailPreviewBox");
    const submitBtn = e.currentTarget.querySelector('button[type="submit"]');
    const cart = getCart();

    if (cart.length === 0) {
        msgEl.textContent = "Your cart is empty. Add products before placing an order.";
        msgEl.className = "checkout-msg error";
        return;
    }

    const paymentCheck = validateAndGetPayment();
    if (!paymentCheck.ok) {
        msgEl.textContent = paymentCheck.error;
        msgEl.className = "checkout-msg error";
        return;
    }

    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const customerEmail = (customerEmailInput?.value || "customer@example.com").trim();
    const address = document.getElementById("address").value.trim();

    const subtotal = cart.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
        0
    );
    const shipping = subtotal >= 800 ? 0 : 50;
    const total = subtotal + shipping;

    const newOrder = {
        orderId: "LUME-" + Math.floor(1000 + Math.random() * 9000),
        createdAt: new Date().toLocaleString("en-EG"),
        status: "Pending",
        customer: { fullName, phone, email: customerEmail, address },
        items: cart,
        payment: paymentCheck.payment,
        summary: { subtotal, shipping, total },
        total
    };

    const orders = getOrders();
    orders.push(newOrder);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    localStorage.removeItem(CART_KEY);

    const paymentLabel =
        paymentCheck.payment.method === "Visa"
            ? `Visa (•••• ${paymentCheck.payment.cardLast4})`
            : "Cash on Delivery (COD)";

    const mockEmailReceipt = {
        to: customerEmail,
        subject: `Order Confirmation - #${newOrder.orderId}`,
        sentAt: new Date().toLocaleString("en-EG"),
        total: formatEgp(total),
        payment: paymentLabel,
        status: "Mock Sent (Demo)"
    };
    localStorage.setItem(EMAIL_RECEIPT_KEY, JSON.stringify(mockEmailReceipt));

    if (window.syncCartCount) window.syncCartCount();

    showEmailToast(`Email sent to ${customerEmail} (Order #${newOrder.orderId})`);

    msgEl.textContent =
        paymentCheck.payment.method === "Visa"
            ? `Order #${newOrder.orderId} confirmed (Paid by Visa •••• ${paymentCheck.payment.cardLast4}).`
            : `Order #${newOrder.orderId} placed successfully (Cash on Delivery).`;
    msgEl.className = "checkout-msg success";

    if (previewEl) {
        previewEl.style.display = "block";
        previewEl.innerHTML = `
            <div><strong>Demo Email Sent</strong></div>
            <div><strong>To:</strong> ${escapeHtml(mockEmailReceipt.to)}</div>
            <div><strong>Subject:</strong> ${escapeHtml(mockEmailReceipt.subject)}</div>
            <div><strong>Payment:</strong> ${escapeHtml(mockEmailReceipt.payment)}</div>
            <div><strong>Total:</strong> ${escapeHtml(mockEmailReceipt.total)}</div>
        `;
    }

    if (submitBtn) submitBtn.disabled = true;

    setTimeout(() => {
        window.location.href = "orders.html";
    }, 2800);
});

document.addEventListener("DOMContentLoaded", () => {
    renderSummary();
    toggleVisaFields();
    if (window.syncCartCount) window.syncCartCount();
});