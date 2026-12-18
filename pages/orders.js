const ORDERS_KEYS = ["lumeOrders", "orders"];
let activeStatus = "all";

function readOrders() {
    for (const key of ORDERS_KEYS) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return { key, orders: parsed };
            }
        } catch {
            // تجاهل أي قيمة غير صالحة
        }
    }
    return { key: "lumeOrders", orders: [] };
}

function writeOrders(key, orders) {
    localStorage.setItem(key, JSON.stringify(orders));
}

function formatPrice(val) {
    return (Number(val) || 0).toLocaleString("en-US") + " EGP";
}

function statusClass(status) {
    const normalized = (status || "Pending").toLowerCase();
    if (normalized === "shipped") return "status-shipped";
    if (normalized === "delivered") return "status-delivered";
    if (normalized === "cancelled") return "status-cancelled";
    return "status-pending";
}

function renderOrders() {
    const listEl = document.getElementById("ordersList");
    const emptyEl = document.getElementById("emptyOrders");
    if (!listEl || !emptyEl) return;

    const { orders } = readOrders();
    const filtered =
        activeStatus === "all"
            ? orders
            : orders.filter((o) => (o.status || "Pending") === activeStatus);

    if (filtered.length === 0) {
        listEl.innerHTML = "";
        emptyEl.style.display = "block";
        return;
    }

    emptyEl.style.display = "none";

    listEl.innerHTML = filtered
        .slice()
        .reverse()
        .map((order) => {
            const id = order.orderId || order.id || "ORD-000";
            const status = order.status || "Pending";
            const date = order.createdAt || order.date || "Recent";
            const items = Array.isArray(order.items) ? order.items : [];
            const total = order.total ?? order.summary?.total ?? 0;
            const customer = order.customer || {};
            const addressText = customer.address
                ? `${customer.fullName || ""} • ${customer.address}`
                : order.deliveryMethod || "Cash on Delivery";

            const itemsHtml = items
                .map((item) => {
                    const qty = Number(item.quantity) || 1;
                    const price = Number(item.price) || 0;
                    return `
                        <div class="order-item-row">
                            <span>${item.name || "Product"} × ${qty}</span>
                            <strong>${formatPrice(price * qty)}</strong>
                        </div>
                    `;
                })
                .join("");

            const canCancel = status === "Pending";

            return `
                <article class="order-card" data-order-id="${id}">
                    <div class="order-top">
                        <div>
                            <div class="order-id">Order #${id}</div>
                            <div class="order-date">${date}</div>
                        </div>
                        <span class="status-badge ${statusClass(status)}">${status}</span>
                    </div>

                    <div class="order-items">
                        ${itemsHtml || `<div class="order-item-row"><span>Items recorded at checkout</span></div>`}
                    </div>

                    <div class="order-meta">
                        <div class="order-address">${addressText}</div>
                        <div class="order-footer-right">
                            <span class="order-total">Total: ${formatPrice(total)}</span>
                            ${
                                canCancel
                                    ? `<button type="button" class="cancel-order-btn" data-cancel-id="${id}">Cancel Order</button>`
                                    : ""
                            }
                        </div>
                    </div>
                </article>
            `;
        })
        .join("");
}

document.querySelectorAll(".filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
        activeStatus = btn.dataset.status || "all";
        document.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderOrders();
    });
});

document.getElementById("ordersList")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-cancel-id]");
    if (!btn) return;

    const targetId = btn.dataset.cancelId;
    const { key, orders } = readOrders();
    const updated = orders.map((order) => {
        const id = order.orderId || order.id;
        if (id === targetId) {
            return { ...order, status: "Cancelled" };
        }
        return order;
    });

    writeOrders(key, updated);
    renderOrders();
});

document.addEventListener("DOMContentLoaded", () => {
    renderOrders();
    if (window.syncCartCount) window.syncCartCount();
});