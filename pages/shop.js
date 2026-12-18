const CART_KEY = "lumeCart";

const searchInput = document.getElementById("searchInput");
const skinFilters = document.querySelectorAll(".skin-filter");
const sortSelect = document.getElementById("sortSelect");
const productsGrid = document.getElementById("productsGrid");
const productsCount = document.getElementById("productsCount");
const noProducts = document.getElementById("noProducts");
const clearButton = document.getElementById("clearButton");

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
    refreshCardButtons();
}

function refreshCardButtons() {
    if (!productsGrid) return;
    const cart = readCart();

    productsGrid.querySelectorAll(".product-card").forEach((card) => {
        const name = card.dataset.name;
        const found = cart.find((item) => item.name === name);
        const qty = found ? Number(found.quantity) || 0 : 0;

        let controls = card.querySelector(".card-cart-controls");
        if (!controls) {
            const oldBtn = card.querySelector(".add-to-cart-btn");
            controls = document.createElement("div");
            controls.className = "card-cart-controls";
            if (oldBtn) {
                oldBtn.replaceWith(controls);
            } else {
                card.appendChild(controls);
            }
        }

        if (qty > 0) {
            controls.innerHTML = `
                <button type="button" class="qty-step-btn" data-action="dec" aria-label="Decrease">−</button>
                <span class="in-cart-badge">In Cart: ${qty}</span>
                <button type="button" class="qty-step-btn" data-action="inc" aria-label="Increase">+</button>
            `;
        } else {
            controls.innerHTML = `<button type="button" class="add-to-cart-btn">Add to Cart</button>`;
        }
    });
}

function filterProducts() {
    if (!productsGrid) return;

    const searchValue = (searchInput?.value || "").toLowerCase().trim();
    const selectedSkins = Array.from(skinFilters)
        .filter((filter) => filter.checked)
        .map((filter) => filter.value);

    const products = Array.from(productsGrid.querySelectorAll(".product-card"));

    const visibleProducts = products.filter((product) => {
        const name = (product.dataset.name || "").toLowerCase();
        const skin = product.dataset.skin || "";
        const matchesSearch = name.includes(searchValue);
        const matchesSkin =
            selectedSkins.length === 0 ||
            skin === "All" ||
            selectedSkins.some((type) => skin.includes(type));
        return matchesSearch && matchesSkin;
    });

    const sortValue = sortSelect?.value || "default";
    if (sortValue === "low") {
        visibleProducts.sort((a, b) => Number(a.dataset.price) - Number(b.dataset.price));
    } else if (sortValue === "high") {
        visibleProducts.sort((a, b) => Number(b.dataset.price) - Number(a.dataset.price));
    } else if (sortValue === "name") {
        visibleProducts.sort((a, b) => (a.dataset.name || "").localeCompare(b.dataset.name || ""));
    }

    products.forEach((product) => {
        product.style.display = "none";
    });

    visibleProducts.forEach((product) => {
        product.style.display = "block";
        productsGrid.appendChild(product);
    });

    if (productsCount) productsCount.textContent = visibleProducts.length + " Products";
    if (noProducts) noProducts.style.display = visibleProducts.length === 0 ? "block" : "none";
}

if (productsGrid) {
    productsGrid.addEventListener("click", (event) => {
        const productCard = event.target.closest(".product-card");
        if (!productCard) return;

        const name = productCard.dataset.name;
        const price = Number(productCard.dataset.price) || 0;
        const image = productCard.querySelector("img")?.getAttribute("src") || "";

        const addBtn = event.target.closest(".add-to-cart-btn");
        const stepBtn = event.target.closest(".qty-step-btn");

        if (addBtn || stepBtn) {
            event.preventDefault();
            event.stopPropagation();

            const cart = readCart();
            const idx = cart.findIndex((item) => item.name === name);
            const delta = addBtn ? 1 : stepBtn.dataset.action === "inc" ? 1 : -1;

            if (idx > -1) {
                const nextQty = (Number(cart[idx].quantity) || 0) + delta;
                if (nextQty <= 0) {
                    cart.splice(idx, 1);
                } else {
                    cart[idx].quantity = nextQty;
                }
            } else if (delta > 0) {
                cart.push({ name, price, image, quantity: 1 });
            }

            writeCart(cart);
            return;
        }

        const clickedImageOrTitle = event.target.closest("img, h3, .details-btn");
        if (!clickedImageOrTitle) return;

        const url = new URL("product-details.html", window.location.href);
        url.searchParams.set("name", productCard.dataset.name);
        url.searchParams.set("price", productCard.dataset.price);
        url.searchParams.set("skin", productCard.dataset.skin);
        url.searchParams.set("image", productCard.querySelector("img").getAttribute("src"));
        window.location.href = url.href;
    });
}

searchInput?.addEventListener("input", filterProducts);
skinFilters.forEach((filter) => filter.addEventListener("change", filterProducts));
sortSelect?.addEventListener("change", filterProducts);

clearButton?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    if (sortSelect) sortSelect.value = "default";
    skinFilters.forEach((filter) => {
        filter.checked = false;
    });
    filterProducts();
});

document.addEventListener("DOMContentLoaded", () => {
    filterProducts();
    refreshCardButtons();
    if (window.syncCartCount) window.syncCartCount();
});

window.addEventListener("pageshow", () => {
    refreshCardButtons();
    if (window.syncCartCount) window.syncCartCount();
});

