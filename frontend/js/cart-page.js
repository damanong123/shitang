document.addEventListener('DOMContentLoaded', function() {
    if (!requireAuth()) return;
    
    renderCart();
    
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function() {
            window.location.href = 'checkout.html';
        });
    }
});

function renderCart() {
    const cartItems = Cart.getItems();
    const cartItemsEl = document.getElementById('cartItems');
    const emptyCartEl = document.getElementById('emptyCart');
    const cartSummaryEl = document.getElementById('cartSummary');

    if (cartItems.length === 0) {
        cartItemsEl.style.display = 'none';
        emptyCartEl.style.display = 'flex';
        cartSummaryEl.style.display = 'none';
        return;
    }

    cartItemsEl.style.display = 'block';
    emptyCartEl.style.display = 'none';
    cartSummaryEl.style.display = 'block';

    cartItemsEl.innerHTML = cartItems.map(item => `
        <div class="cart-item" data-id="${item.menuId}">
            <div class="cart-item-image">
                <img src="${item.image || 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23ddd%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23999%22 font-size=%2212%22>暂无图片</text></svg>'}" 
                     alt="${item.name}">
            </div>
            <div class="cart-item-info">
                <h4 class="cart-item-name">${item.name}</h4>
                <span class="cart-item-price">¥${item.price}</span>
            </div>
            <div class="cart-item-actions">
                <div class="quantity-control">
                    <button class="qty-btn qty-minus" data-id="${item.menuId}">-</button>
                    <span class="qty-value">${item.quantity}</span>
                    <button class="qty-btn qty-plus" data-id="${item.menuId}">+</button>
                </div>
                <div class="cart-item-subtotal">
                    <span>小计: ¥${item.subtotal}</span>
                </div>
                <button class="btn btn-remove" data-id="${item.menuId}">删除</button>
            </div>
        </div>
    `).join('');

    const total = Cart.getTotal();
    document.getElementById('subtotal').textContent = `¥${total}`;
    document.getElementById('totalPrice').textContent = `¥${total}`;

    setupCartEvents();
}

function setupCartEvents() {
    const qtyMinusBtns = document.querySelectorAll('.qty-minus');
    qtyMinusBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const itemId = this.dataset.id;
            const cartItem = Cart.getItems().find(c => c.menuId === itemId);
            if (cartItem) {
                Cart.updateQuantity(itemId, cartItem.quantity - 1);
                renderCart();
            }
        });
    });

    const qtyPlusBtns = document.querySelectorAll('.qty-plus');
    qtyPlusBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const itemId = this.dataset.id;
            const menuItem = { 
                id: itemId, 
                name: document.querySelector(`.cart-item[data-id="${itemId}"] .cart-item-name`).textContent,
                price: parseFloat(document.querySelector(`.cart-item[data-id="${itemId}"] .cart-item-price`).textContent.replace('¥', ''))
            };
            Cart.addItem(menuItem, 1);
            renderCart();
        });
    });

    const removeBtns = document.querySelectorAll('.btn-remove');
    removeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const itemId = this.dataset.id;
            Cart.removeItem(itemId);
            renderCart();
            showMessage('已从购物车移除');
        });
    });
}
