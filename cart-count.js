(function () {
    const STORAGE_KEYS = ["lumeCart", "cart"];

    function readCart() {
        for (const key of STORAGE_KEYS) {
            try {
                const raw = localStorage.getItem(key);
                if (!raw) continue;
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed;
            } catch {
                // تجاهل أي قيمة تالفة
            }
        }
        return [];
    }

    function syncCartCount() {
        const cart = readCart();
        const total = cart.reduce((sum, item) => {
            const qty = Number(item?.quantity ?? item?.qty ?? 1);
            return sum + (Number.isFinite(qty) && qty > 0 ? qty : 0);
        }, 0);

        document.querySelectorAll("#cartCount, [data-cart-count], .cart-count").forEach((el) => {
            el.textContent = total;
        });
    }

    window.syncCartCount = syncCartCount;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", syncCartCount);
    } else {
        syncCartCount();
    }

    window.addEventListener("pageshow", syncCartCount);
    window.addEventListener("focus", syncCartCount);
    window.addEventListener("storage", syncCartCount);
})();