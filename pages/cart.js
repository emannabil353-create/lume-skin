const CART_KEY = "lumeCart";

const cartItemsEl = document.getElementById("cartItems");
const emptyCartEl = document.getElementById("emptyCart");
const cartSummaryEl = document.getElementById("cartSummary");
const subtotalEl = document.getElementById("cartSubtotal");
const totalEl = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutButton");
const clearCartBtn = document.getElementById("clearCartButton");

function readCart() {
    try {
        const parsed = JSON.parse(localStorage.getItem(CART_KEY));
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    if (window.syncCartCount) window.syncCartCount();
    renderCart();
}

function formatPrice(value) {
    return (Number(value) || 0).toLocaleString("en-US") + " EGP";
}

function renderCart() {
    if (!cartItemsEl) return;

    const cart = readCart();

    if (cart.length === 0) {
        cartItemsEl.innerHTML = "";
        if (emptyCartEl) emptyCartEl.style.display = "block";
        if (cartSummaryEl) cartSummaryEl.style.display = "none";
        return;
    }

    if (emptyCartEl) emptyCartEl.style.display = "none";
    if (cartSummaryEl) cartSummaryEl.style.display = "block";

    let subtotal = 0;

    cartItemsEl.innerHTML = cart
        .map((item, index) => {
            const price = Number(item.price) || 0;
            const qty = Math.max(1, Number(item.quantity) || 1);
            subtotal += price * qty;

            return `
                <div class="cart-item" data-index="${index}">
                    <img src="${item.image || "../images/rose-gel-cleanser.jpg"}" alt="${item.name || "Product"}">
                    <div class="cart-item-details">
                        <h3>${item.name || "Product"}</h3>
                        <p class="cart-item-price">${formatPrice(price)}</p>
                        <div class="cart-item-actions">
                            <div class="qty-controls">
                                <button type="button" class="qty-btn" data-action="dec" aria-label="Decrease quantity">−</button>
                                <span class="qty-value">${qty}</span>
                                <button type="button" class="qty-btn" data-action="inc" aria-label="Increase quantity">+</button>
                            </div>
                            <button type="button" class="remove-btn" data-action="remove">Remove</button>
                        </div>
                    </div>
                </div>
            `;
        })
        .join("");

    if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
    if (totalEl) totalEl.textContent = formatPrice(subtotal);
}

cartItemsEl?.addEventListener("click", (event) => {
    const itemEl = event.target.closest(".cart-item");
    if (!itemEl) return;

    const index = Number(itemEl.dataset.index);
    const cart = readCart();
    if (!cart[index]) return;

    const actionBtn = event.target.closest("[data-action]");
    if (!actionBtn) return;

    const action = actionBtn.dataset.action;

    if (action === "inc") {
        cart[index].quantity = (Number(cart[index].quantity) || 1) + 1;
    } else if (action === "dec") {
        const nextQty = (Number(cart[index].quantity) || 1) - 1;
        if (nextQty <= 0) {
            cart.splice(index, 1);
        } else {
            cart[index].quantity = nextQty;
        }
    } else if (action === "remove") {
        cart.splice(index, 1);
    }

    writeCart(cart);
});

checkoutBtn?.addEventListener("click", () => {
    window.location.href = "checkout.html";
});

clearCartBtn?.addEventListener("click", () => {
    writeCart([]);
});

document.addEventListener("DOMContentLoaded", () => {
    renderCart();
    if (window.syncCartCount) window.syncCartCount();
});