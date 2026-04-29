let allMenuItems = [];
let currentCategory = 'all';

document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAuth()) return;
    
    await loadMenu();
    setupCategoryFilters();
});

async function loadMenu() {
    try {
        const result = await api.menu.getAll();
        allMenuItems = result.data;
        renderMenu(allMenuItems);
    } catch (error) {
        showMessage('加载菜单失败，请刷新重试', 'error');
    }
}

function renderMenu(items) {
    const menuList = document.getElementById('menuList');
    if (!menuList) return;

    if (items.length === 0) {
        menuList.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <div class="empty-icon">🍽️</div>
                <h3>暂无菜品</h3>
            </div>
        `;
        return;
    }

    menuList.innerHTML = items.map(item => {
        const cartItem = Cart.getItems().find(c => c.menuId === item.id);
        const quantity = cartItem ? cartItem.quantity : 0;

        return `
            <div class="menu-item" data-id="${item.id}">
                <div class="menu-item-image">
                    <img src="${item.image}" alt="${item.name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23ddd%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23999%22 font-size=%2214%22>暂无图片</text></svg>'">
                </div>
                <div class="menu-item-info">
                    <div class="menu-item-header">
                        <h3 class="menu-item-name">${item.name}</h3>
                        <span class="menu-item-category">${item.category}</span>
                    </div>
                    <p class="menu-item-desc">${item.description}</p>
                    <div class="menu-item-footer">
                        <span class="menu-item-price">¥${item.price}</span>
                        <div class="menu-item-actions">
                            ${quantity > 0 ? `
                                <div class="quantity-control">
                                    <button class="qty-btn qty-minus" data-id="${item.id}">-</button>
                                    <span class="qty-value">${quantity}</span>
                                    <button class="qty-btn qty-plus" data-id="${item.id}">+</button>
                                </div>
                            ` : `
                                <button class="btn btn-outline btn-sm add-to-cart" data-id="${item.id}">加入购物车</button>
                            `}
                            <button class="btn btn-primary btn-sm buy-now" data-id="${item.id}">
                                🚀 立即购买
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    setupMenuItemEvents();
}

function setupCategoryFilters() {
    const categoryBtns = document.querySelectorAll('.category-btn');
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            categoryBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            currentCategory = this.dataset.category;
            filterMenu();
        });
    });
}

function filterMenu() {
    let filteredItems = allMenuItems;
    
    if (currentCategory !== 'all') {
        filteredItems = allMenuItems.filter(item => item.category === currentCategory);
    }
    
    renderMenu(filteredItems);
}

function setupMenuItemEvents() {
    const addToCartBtns = document.querySelectorAll('.add-to-cart');
    addToCartBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const itemId = this.dataset.id;
            const menuItem = allMenuItems.find(item => item.id === itemId);
            if (menuItem) {
                Cart.addItem(menuItem, 1);
                showMessage(`${menuItem.name} 已加入购物车`);
                filterMenu();
            }
        });
    });

    const qtyMinusBtns = document.querySelectorAll('.qty-minus');
    qtyMinusBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const itemId = this.dataset.id;
            const cartItem = Cart.getItems().find(c => c.menuId === itemId);
            if (cartItem) {
                Cart.updateQuantity(itemId, cartItem.quantity - 1);
                filterMenu();
            }
        });
    });

    const qtyPlusBtns = document.querySelectorAll('.qty-plus');
    qtyPlusBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const itemId = this.dataset.id;
            const menuItem = allMenuItems.find(item => item.id === itemId);
            const cartItem = Cart.getItems().find(c => c.menuId === itemId);
            if (menuItem) {
                const newQuantity = cartItem ? cartItem.quantity + 1 : 1;
                Cart.addItem(menuItem, 1);
                filterMenu();
            }
        });
    });

    const buyNowBtns = document.querySelectorAll('.buy-now');
    buyNowBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const itemId = this.dataset.id;
            const menuItem = allMenuItems.find(item => item.id === itemId);
            
            if (menuItem) {
                Cart.clear();
                Cart.addItem(menuItem, 1);
                showMessage(`${menuItem.name} 已准备好，正在进入结算...`);
                setTimeout(() => {
                    window.location.href = 'checkout.html';
                }, 500);
            }
        });
    });
}
