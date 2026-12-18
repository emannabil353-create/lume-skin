const CART_KEY = "lumeCart";
const params = new URLSearchParams(window.location.search);
const productName = params.get("name") || "Rose Gel Cleanser";

const products = {
    "Rose Gel Cleanser": { skin: "All Skin Types", description: "A gentle rose gel cleanser that removes dirt and impurities." },
    "Hydra Serum": { skin: "Dry & Combination", description: "A hydrating serum that helps improve skin moisture." },
    "SPF 50 Fluid": { skin: "All Skin Types", description: "A lightweight sunscreen fluid that protects against UV rays." },
    "Moisture Cream": { skin: "Dry & Sensitive", description: "A nourishing moisturizer for dry and sensitive skin." },
    "Balancing Toner": { skin: "Oily & Combination", description: "A refreshing toner that balances excess oil." },
    "Acne Care Serum": { skin: "Oily Skin", description: "A lightweight serum for oily and blemish-prone skin." },
    "Soothing Cream": { skin: "Sensitive Skin", description: "A gentle soothing cream for sensitive skin." },
    "Clay Mask": { skin: "Oily & Combination", description: "A purifying clay mask that absorbs excess oil." },
    "Facial Oil": { skin: "Dry Skin", description: "A nourishing facial oil that locks in hydration." }
};

const addToCartButton = document.getElementById("addToCartButton");
const quantityInput = document.getElementById("quantity");
const cartMessage = document.getElementById("cartMessage");

function getCart() {
    try {
        const parsed = JSON.parse(localStorage.getItem(CART_KEY));
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function addProductToCart(product) {
    const cart = getCart();
    const existingIndex = cart.findIndex((item) => item.name === product.name);

    if (existingIndex > -1) {
        cart[existingIndex].quantity = (Number(cart[existingIndex].quantity) || 0) + product.quantity;
    } else {
        cart.push(product);
    }

    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    if (window.syncCartCount) window.syncCartCount();
}

const paramPrice = params.get("price");
const paramImage = params.get("image");
const paramSkin = params.get("skin") || products[productName]?.skin || "All Skin Types";
const description = products[productName]?.description || "A gentle daily skincare essential.";

if (document.getElementById("productName")) document.getElementById("productName").textContent = productName;
if (paramPrice && document.getElementById("productPrice")) document.getElementById("productPrice").textContent = `${paramPrice} EGP`;
if (paramImage && document.getElementById("productImage")) document.getElementById("productImage").setAttribute("src", paramImage);
if (document.getElementById("productSkin")) document.getElementById("productSkin").textContent = paramSkin;
if (document.getElementById("productDescription")) document.getElementById("productDescription").textContent = description;

addToCartButton?.addEventListener("click", () => {
    const qty = Math.max(1, Number(quantityInput?.value) || 1);
    const product = {
        name: document.getElementById("productName")?.textContent.trim() || "Product",
        price: Number(document.getElementById("productPrice")?.textContent.replace(/[^\d.]/g, "")) || 0,
        image: document.getElementById("productImage")?.getAttribute("src") || "",
        quantity: qty
    };

    addProductToCart(product);
    if (cartMessage) cartMessage.textContent = "Added to cart!";
});

document.addEventListener("DOMContentLoaded", () => {
    if (window.syncCartCount) window.syncCartCount();
});