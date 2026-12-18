function viewProduct(name, price, image, skin) {
    const url = new URL("pages/product-details.html", window.location.href);
    url.searchParams.set("name", name);
    url.searchParams.set("price", price);
    url.searchParams.set("image", "../images/" + image);
    url.searchParams.set("skin", skin);
    window.location.href = url.href;
}
