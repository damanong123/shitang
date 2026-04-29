let seatsData = [];
let selectedSeat = null;

document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAuth()) return;
    
    const cartItems = Cart.getItems();
    if (cartItems.length === 0) {
        showMessage('购物车为空，请先添加商品', 'error');
        setTimeout(() => {
            window.location.href = 'menu.html';
        }, 1500);
        return;
    }

    renderOrderItems();
    await loadSeats();
    setupOrderTypeSwitch();
    loadUserAddress();
    setupSubmitOrder();
});

function renderOrderItems() {
    const cartItems = Cart.getItems();
    const orderItemsEl = document.getElementById('orderItems');
    
    orderItemsEl.innerHTML = cartItems.map(item => `
        <div class="order-item">
            <div class="order-item-info">
                <span class="order-item-name">${item.name}</span>
                <span class="order-item-qty">x${item.quantity}</span>
            </div>
            <span class="order-item-price">¥${item.subtotal}</span>
        </div>
    `).join('');

    const total = Cart.getTotal();
    document.getElementById('subtotal').textContent = `¥${total}`;
    document.getElementById('totalPrice').textContent = `¥${total}`;
}

async function loadSeats() {
    try {
        const result = await api.seats.getAll();
        seatsData = result.data;
        document.getElementById('availableSeats').textContent = result.availableCount;
        renderSeats();
    } catch (error) {
        showMessage('加载座位信息失败', 'error');
    }
}

function renderSeats() {
    const seatListEl = document.getElementById('seatList');
    
    seatListEl.innerHTML = seatsData.map(seat => {
        const isSelected = selectedSeat && selectedSeat.id === seat.id;
        return `
            <button class="seat-btn ${seat.status} ${isSelected ? 'selected' : ''}" 
                    data-id="${seat.id}" 
                    data-number="${seat.number}"
                    ${seat.status === 'occupied' ? 'disabled' : ''}>
                ${seat.number}
            </button>
        `;
    }).join('');

    const seatBtns = document.querySelectorAll('.seat-btn.available');
    seatBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            selectSeat({
                id: this.dataset.id,
                number: parseInt(this.dataset.number)
            });
        });
    });
}

function selectSeat(seat) {
    selectedSeat = seat;
    renderSeats();
    
    const selectedSeatInfo = document.getElementById('selectedSeatInfo');
    const selectedSeatNumber = document.getElementById('selectedSeatNumber');
    
    selectedSeatInfo.style.display = 'block';
    selectedSeatNumber.textContent = seat.number;
}

function setupOrderTypeSwitch() {
    const orderTypeRadios = document.querySelectorAll('input[name="orderType"]');
    const seatSection = document.getElementById('seatSection');
    const addressSection = document.getElementById('addressSection');

    orderTypeRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            if (this.value === 'dine-in') {
                seatSection.style.display = 'block';
                addressSection.style.display = 'none';
            } else {
                seatSection.style.display = 'none';
                addressSection.style.display = 'block';
            }
        });
    });
}

function loadUserAddress() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    if (currentUser.address) {
        const savedAddressEl = document.getElementById('savedAddress');
        const defaultAddressText = document.getElementById('defaultAddressText');
        
        savedAddressEl.style.display = 'block';
        defaultAddressText.textContent = currentUser.address;

        const useDefaultCheckbox = document.getElementById('useDefaultAddress');
        useDefaultCheckbox.addEventListener('change', function() {
            const addressInput = document.getElementById('address');
            if (this.checked) {
                addressInput.value = currentUser.address;
                addressInput.disabled = true;
            } else {
                addressInput.disabled = false;
            }
        });
    }
}

function setupSubmitOrder() {
    const submitBtn = document.getElementById('submitOrderBtn');
    submitBtn.addEventListener('click', async function() {
        const currentUser = getCurrentUser();
        const orderType = document.querySelector('input[name="orderType"]:checked').value;
        const cartItems = Cart.getItems();

        let orderData = {
            userId: currentUser.id,
            items: cartItems.map(item => ({
                menuId: item.menuId,
                quantity: item.quantity
            })),
            orderType: orderType
        };

        if (orderType === 'dine-in') {
            if (!selectedSeat) {
                showMessage('请先选择一个座位', 'error');
                return;
            }
            orderData.seatId = selectedSeat.id;
            orderData.seatNumber = selectedSeat.number;
        } else {
            const addressInput = document.getElementById('address');
            if (!addressInput.value.trim()) {
                showMessage('请输入配送地址', 'error');
                return;
            }
            orderData.address = addressInput.value.trim();
        }

        submitBtn.disabled = true;
        submitBtn.textContent = '提交中...';

        try {
            if (orderType === 'dine-in' && selectedSeat) {
                await api.seats.occupy(selectedSeat.id);
            }

            const result = await api.orders.create(orderData);
            Cart.clear();
            selectedSeat = null;
            
            showMessage('下单成功！');
            setTimeout(() => {
                window.location.href = 'orders.html';
            }, 1000);
        } catch (error) {
            showMessage(error.message || '下单失败，请重试', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = '确认下单';
        }
    });
}
