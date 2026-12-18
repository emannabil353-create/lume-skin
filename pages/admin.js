const ADMIN_ORDERS_KEYS = ["lumeOrders", "orders"];
const ADMIN_EMAILS = ["admin@123", "admin@lumeskin.com", "emannabil353@gmail.com"];

const CATALOG_SNAPSHOT = [
    { name: "Rose Gel Cleanser", category: "Cleansers", price: 220, badge: "Best Seller", cls: "best" },
    { name: "Hydra Serum", category: "Serums", price: 340, badge: "Low Stock", cls: "low" },
    { name: "Moisture Cream", category: "Moisturizers", price: 310, badge: "Best Seller", cls: "best" },
    { name: "SPF 50 Fluid", category: "Sunscreens", price: 290, badge: "Best Seller", cls: "best" }
];

function isAdminSession() {
    try {
        const currentUser = JSON.parse(localStorage.getItem("lumeCurrentUser"));
        if (!currentUser) return false;
        const email = (currentUser.email || "").trim().toLowerCase();
        return currentUser.role === "admin" || ADMIN_EMAILS.includes(email);
    } catch {
        return false;
    }
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function readAdminOrders() {
    for (const key of ADMIN_ORDERS_KEYS) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                return { key, orders: parsed };
            }
        } catch {
            // تجاهل البيانات التالفة
        }
    }
    return { key: "lumeOrders", orders: [] };
}

function writeAdminOrders(key, orders) {
    localStorage.setItem(key, JSON.stringify(orders));
}

function formatEgp(val) {
    return (Number(val) || 0).toLocaleString("en-US") + " EGP";
}

function renderStats(orders) {
    const totalOrders = orders.length;
    const pendingCount = orders.filter((o) => (o.status || "Pending") === "Pending").length;
    const activeRevenue = orders
        .filter((o) => (o.status || "Pending") !== "Cancelled")
        .reduce((sum, o) => sum + (Number(o.total ?? o.summary?.total) || 0), 0);

    document.getElementById("statOrders").textContent = String(totalOrders);
    document.getElementById("statPending").textContent = String(pendingCount);
    document.getElementById("statRevenue").textContent = formatEgp(activeRevenue);
    document.getElementById("statProducts").textContent = String(CATALOG_SNAPSHOT.length);
}

function renderOrdersTable() {
    const tbody = document.getElementById("adminOrdersBody");
    const emptyMsg = document.getElementById("adminEmptyMsg");
    const filterVal = document.getElementById("adminStatusFilter")?.value || "all";

    const { orders } = readAdminOrders();
    renderStats(orders);

    const filtered =
        filterVal === "all"
            ? orders
            : orders.filter((o) => (o.status || "Pending") === filterVal);

    if (filtered.length === 0) {
        tbody.innerHTML = "";
        emptyMsg.style.display = "block";
        return;
    }

    emptyMsg.style.display = "none";
    const statuses = ["Pending", "Shipped", "Delivered", "Cancelled"];

    tbody.innerHTML = filtered
        .slice()
        .reverse()
        .map((order) => {
            const id = order.orderId || order.id || "ORD-000";
            const safeId = escapeHtml(id);
            const customerName = escapeHtml(
                order.customer?.fullName || order.customerName || "Guest Customer"
            );
            const items = Array.isArray(order.items) ? order.items : [];
            const itemsSummary = escapeHtml(
                items.map((i) => `${i.name} (${i.quantity || 1})`).join(", ") || "Cart Items"
            );
            const total = order.total ?? order.summary?.total ?? 0;
            const currentStatus = order.status || "Pending";

            const optionsHtml = statuses
                .map(
                    (st) =>
                        `<option value="${st}" ${st === currentStatus ? "selected" : ""}>${st}</option>`
                )
                .join("");

            return `
                <tr data-id="${safeId}">
                    <td><strong>#${safeId}</strong></td>
                    <td>${customerName}</td>
                    <td>${itemsSummary}</td>
                    <td><strong>${formatEgp(total)}</strong></td>
                    <td>
                        <select class="status-select" data-status-id="${safeId}">
                            ${optionsHtml}
                        </select>
                    </td>
                    <td>
                        <button type="button" class="delete-order-btn" data-delete-id="${safeId}">Delete</button>
                    </td>
                </tr>
            `;
        })
        .join("");
}

function renderCatalogTable() {
    const tbody = document.getElementById("adminProductsBody");
    if (!tbody) return;

    tbody.innerHTML = CATALOG_SNAPSHOT.map(
        (p) => `
            <tr>
                <td><strong>${escapeHtml(p.name)}</strong></td>
                <td>${escapeHtml(p.category)}</td>
                <td>${formatEgp(p.price)}</td>
                <td><span class="stock-pill ${escapeHtml(p.cls)}">${escapeHtml(p.badge)}</span></td>
            </tr>
        `
    ).join("");
}

function initAdminPage() {
    if (!isAdminSession()) {
        alert("Admin access only. Please sign in with an admin account.");
        window.location.replace("login.html?redirect=admin.html");
        return;
    }

    document.getElementById("adminStatusFilter")?.addEventListener("change", renderOrdersTable);

    document.getElementById("adminOrdersBody")?.addEventListener("change", (event) => {
        const select = event.target.closest("[data-status-id]");
        if (!select) return;

        const orderId = select.dataset.statusId;
        const nextStatus = select.value;
        const { key, orders } = readAdminOrders();

        const updated = orders.map((o) => {
            const id = o.orderId || o.id;
            return id === orderId ? { ...o, status: nextStatus } : o;
        });

        writeAdminOrders(key, updated);
        renderOrdersTable();
    });

    document.getElementById("adminOrdersBody")?.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-delete-id]");
        if (!btn) return;

        const orderId = btn.dataset.deleteId;
        const { key, orders } = readAdminOrders();
        const updated = orders.filter((o) => (o.orderId || o.id) !== orderId);

        writeAdminOrders(key, updated);
        renderOrdersTable();
    });

    document.getElementById("seedDemoOrderBtn")?.addEventListener("click", () => {
        const { key, orders } = readAdminOrders();
        const demoOrder = {
            orderId: "LUME-" + Math.floor(1000 + Math.random() * 9000),
            createdAt: new Date().toLocaleString("en-EG"),
            status: "Pending",
            customer: { fullName: "Demo Customer", address: "Benha, Qalyubia" },
            items: [{ name: "Hydra Serum", quantity: 1, price: 340 }],
            total: 340
        };
        orders.push(demoOrder);
        writeAdminOrders(key, orders);
        renderOrdersTable();
    });

    renderCatalogTable();
    renderOrdersTable();
    if (window.syncCartCount) window.syncCartCount();
}

document.addEventListener("DOMContentLoaded", initAdminPage);