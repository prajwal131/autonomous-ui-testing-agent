const products = [
  { id: 1, name: "Product A", price: 1000 },
  { id: 2, name: "Product B", price: 500 },
  { id: 3, name: "Product C", price: 250 }
];

let cart = [];

const productsContainer = document.getElementById("products");
const cartContainer = document.getElementById("cart");
const subtotalElement = document.getElementById("subtotal");

function renderProducts() {
  productsContainer.innerHTML = "";

  products.forEach((product) => {
    const productElement = document.createElement("article");
    productElement.className = "product";
    productElement.setAttribute("aria-labelledby", `product-heading-${product.id}`);

    productElement.innerHTML = `
      <h3 id="product-heading-${product.id}">${product.name}</h3>
      <p>Price: ₹${product.price.toFixed(2)}</p>
      <button onclick="addToCart(${product.id})">Add to Cart</button>
    `;

    productsContainer.appendChild(productElement);
  });
}

function addToCart(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  const cartItem = cart.find((item) => item.id === productId);

  if (cartItem) {
    cartItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  renderCart();
}

function changeQuantity(productId, amount) {
  const cartItem = cart.find((item) => item.id === productId);
  if (!cartItem) return;

  cartItem.quantity = Math.max(1, cartItem.quantity + amount);
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== productId);
  renderCart();
}

function renderCart() {
  cartContainer.innerHTML = "";

  if (cart.length === 0) {
    cartContainer.innerHTML = '<p class="empty">Your cart is empty.</p>';
  }

  cart.forEach((item) => {
    const lineTotal = item.price * item.quantity;
    const cartItemElement = document.createElement("article");
    cartItemElement.className = "cart-item";
    cartItemElement.setAttribute("aria-labelledby", `cart-heading-${item.id}`);

    cartItemElement.innerHTML = `
      <h3 id="cart-heading-${item.id}">${item.name}</h3>
      <p>Unit price: ₹${item.price.toFixed(2)}</p>
      <p>Quantity: ${item.quantity}</p>
      <p>Line total: ₹${lineTotal.toFixed(2)}</p>
      <button onclick="changeQuantity(${item.id}, -1)">−</button>
      <button onclick="changeQuantity(${item.id}, 1)">+</button>
      <button onclick="removeFromCart(${item.id})">Remove</button>
    `;

    cartContainer.appendChild(cartItemElement);
  });

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  subtotalElement.textContent = `Subtotal: ₹${subtotal.toFixed(2)}`;
}

renderProducts();
renderCart();
