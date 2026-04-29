const Cart = {
    getItems() {
        const cart = storage.get('cart') || [];
        return cart;
    },

    saveItems(items) {
        storage.set('cart', items);
    },

    addItem(menuItem, quantity = 1) {
        const cart = this.getItems();
        const existingIndex = cart.findIndex(item => item.menuId === menuItem.id);

        if (existingIndex > -1) {
            cart[existingIndex].quantity += quantity;
            cart[existingIndex].subtotal = cart[existingIndex].price * cart[existingIndex].quantity;
        } else {
            cart.push({
                menuId: menuItem.id,
                name: menuItem.name,
                price: menuItem.price,
                image: menuItem.image,
                quantity: quantity,
                subtotal: menuItem.price * quantity
            });
        }

        this.saveItems(cart);
        this.updateCartCount();
    },

    removeItem(menuId) {
        const cart = this.getItems();
        const filteredCart = cart.filter(item => item.menuId !== menuId);
        this.saveItems(filteredCart);
        this.updateCartCount();
    },

    updateQuantity(menuId, quantity) {
        const cart = this.getItems();
        const itemIndex = cart.findIndex(item => item.menuId === menuId);

        if (itemIndex > -1) {
            if (quantity <= 0) {
                this.removeItem(menuId);
            } else {
                cart[itemIndex].quantity = quantity;
                cart[itemIndex].subtotal = cart[itemIndex].price * quantity;
                this.saveItems(cart);
            }
            this.updateCartCount();
        }
    },

    clear() {
        storage.remove('cart');
        this.updateCartCount();
    },

    getTotal() {
        const cart = this.getItems();
        return cart.reduce((total, item) => total + item.subtotal, 0);
    },

    getItemCount() {
        const cart = this.getItems();
        return cart.reduce((count, item) => count + item.quantity, 0);
    },

    updateCartCount() {
        const countElement = document.getElementById('cartCount');
        if (countElement) {
            const count = this.getItemCount();
            countElement.textContent = count;
            countElement.style.display = count > 0 ? 'inline' : 'none';
        }
    }
};

document.addEventListener('DOMContentLoaded', function() {
    Cart.updateCartCount();

    const cartBtn = document.getElementById('cartBtn');
    if (cartBtn) {
        cartBtn.addEventListener('click', function() {
            window.location.href = 'cart.html';
        });
    }

    const backBtn = document.getElementById('backBtn');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            window.history.back();
        });
    }
});
