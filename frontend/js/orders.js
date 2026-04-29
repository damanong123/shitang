let allOrders = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAuth()) return;
    
    await loadOrders();
    setupOrderFilters();
});

async function loadOrders() {
    try {
        const currentUser = getCurrentUser();
        const result = await api.orders.getByUser(currentUser.id);
        allOrders = result.data;
        renderOrders();
    } catch (error) {
        showMessage('加载订单失败，请刷新重试', 'error');
    }
}

function renderOrders() {
    const ordersList = document.getElementById('ordersList');
    const emptyOrders = document.getElementById('emptyOrders');

    let filteredOrders = allOrders;
    if (currentFilter !== 'all') {
        filteredOrders = allOrders.filter(order => order.status === currentFilter);
    }

    if (filteredOrders.length === 0) {
        ordersList.style.display = 'none';
        emptyOrders.style.display = 'flex';
        return;
    }

    ordersList.style.display = 'block';
    emptyOrders.style.display = 'none';

    ordersList.innerHTML = filteredOrders.map(order => {
        const statusText = getStatusText(order.status);
        const statusClass = getStatusClass(order.status);
        const orderTypeText = order.orderType === 'dine-in' ? '堂食' : '外卖';
        
        return `
            <div class="order-card" data-id="${order.id}">
                <div class="order-card-header">
                    <span class="order-type">${orderTypeText}</span>
                    <span class="order-status ${statusClass}">${statusText}</span>
                </div>
                <div class="order-card-body">
                    <div class="order-items">
                        ${order.items.map(item => `
                            <div class="order-item-mini">
                                <span>${item.name}</span>
                                <span>x${item.quantity}</span>
                            </div>
                        `).join('')}
                    </div>
                    ${order.orderType === 'dine-in' ? `
                        <div class="order-info">
                            <span>座位号：${order.seatNumber}号桌</span>
                        </div>
                    ` : `
                        <div class="order-info">
                            <span>配送地址：${order.address}</span>
                        </div>
                    `}
                    <div class="order-price">
                        <span>订单金额</span>
                        <span class="price">¥${order.totalPrice}</span>
                    </div>
                    <div class="order-time">
                        <span>下单时间：${formatDateTime(order.createdAt)}</span>
                    </div>
                </div>
                <div class="order-card-footer">
                    <button class="btn btn-outline btn-sm view-detail" data-id="${order.id}">查看详情</button>
                    ${order.orderType === 'dine-in' ? (order.traysReturned ? `
                        <div class="tray-status returned" data-id="${order.id}">
                            <span class="tray-icon">✓</span>
                            <span>餐盘已归还</span>
                        </div>
                    ` : `
                        <button class="tray-status not-returned btn-return-trays" data-id="${order.id}">
                            <span class="tray-icon">⚠</span>
                            <span>归还餐盘</span>
                        </button>
                    `) : ''}
                </div>
            </div>
        `;
    }).join('');

    setupOrderEvents();
}

function setupOrderFilters() {
    const orderTabs = document.querySelectorAll('.order-tab');
    orderTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            orderTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            currentFilter = this.dataset.status;
            renderOrders();
        });
    });
}

function setupOrderEvents() {
    const viewDetailBtns = document.querySelectorAll('.view-detail');
    viewDetailBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const orderId = this.dataset.id;
            showOrderDetail(orderId);
        });
    });

    const returnTraysBtns = document.querySelectorAll('.btn-return-trays');
    returnTraysBtns.forEach(btn => {
        btn.addEventListener('click', async function() {
            const orderId = this.dataset.id;
            this.disabled = true;
            
            try {
                await api.orders.returnTrays(orderId);
                showMessage('餐盘已归还，座位已释放');
                await loadOrders();
            } catch (error) {
                showMessage(error.message || '操作失败，请重试', 'error');
                this.disabled = false;
            }
        });
    });
}

function showOrderDetail(orderId) {
    const order = allOrders.find(o => o.id === orderId);
    if (!order) return;

    const modal = document.getElementById('orderDetailModal');
    const content = document.getElementById('orderDetailContent');
    
    const statusText = getStatusText(order.status);
    const orderTypeText = order.orderType === 'dine-in' ? '堂食' : '外卖';
    
    content.innerHTML = `
        <div class="detail-section">
            <div class="detail-row">
                <span class="detail-label">订单编号</span>
                <span class="detail-value">${order.id.substring(0, 8)}...</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">订单类型</span>
                <span class="detail-value">${orderTypeText}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">订单状态</span>
                <span class="detail-value ${getStatusClass(order.status)}">${statusText}</span>
            </div>
            ${order.orderType === 'dine-in' ? `
                <div class="detail-row">
                    <span class="detail-label">座位号</span>
                    <span class="detail-value">${order.seatNumber}号桌</span>
                </div>
            ` : `
                <div class="detail-row">
                    <span class="detail-label">配送地址</span>
                    <span class="detail-value">${order.address}</span>
                </div>
            `}
        </div>
        
        <div class="detail-section">
            <h4>订单商品</h4>
            ${order.items.map(item => `
                <div class="detail-row">
                    <span class="detail-label">${item.name} x${item.quantity}</span>
                    <span class="detail-value">¥${item.subtotal}</span>
                </div>
            `).join('')}
            <div class="detail-row total">
                <span class="detail-label">订单总计</span>
                <span class="detail-value">¥${order.totalPrice}</span>
            </div>
        </div>
        
        <div class="detail-section">
            <div class="detail-row">
                <span class="detail-label">下单时间</span>
                <span class="detail-value">${formatDateTime(order.createdAt)}</span>
            </div>
            ${order.traysReturned ? `
                <div class="detail-row">
                    <span class="detail-label">餐盘状态</span>
                    <span class="detail-value success">已归还</span>
                </div>
            ` : ''}
        </div>
    `;

    modal.style.display = 'flex';

    const closeBtn = modal.querySelector('.modal-close');
    closeBtn.onclick = function() {
        modal.style.display = 'none';
    };

    modal.onclick = function(e) {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    };
}

function getStatusText(status) {
    const statusMap = {
        'preparing': '制作中',
        'ready': '已完成',
        'completed': '已结束'
    };
    return statusMap[status] || status;
}

function getStatusClass(status) {
    const classMap = {
        'preparing': 'preparing',
        'ready': 'ready',
        'completed': 'completed'
    };
    return classMap[status] || '';
}

function formatDateTime(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}
