const API_BASE_URL = 'http://localhost:3000/api';

const api = {
    async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
        };
        
        const config = { ...defaultOptions, ...options };
        if (config.body) {
            config.body = JSON.stringify(config.body);
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || '请求失败');
            }
            
            return data;
        } catch (error) {
            console.error('API请求错误:', error);
            throw error;
        }
    },

    async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },

    async post(endpoint, body) {
        return this.request(endpoint, { method: 'POST', body });
    },

    async put(endpoint, body) {
        return this.request(endpoint, { method: 'PUT', body });
    },

    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    },

    auth: {
        async login(username, password) {
            return api.post('/login', { username, password });
        },

        async register(username, password, address) {
            return api.post('/register', { username, password, address });
        },

        async getUser(userId) {
            return api.get(`/users/${userId}`);
        },

        async updateAddress(userId, address) {
            return api.put(`/users/${userId}/address`, { address });
        }
    },

    menu: {
        async getAll() {
            return api.get('/menu');
        },

        async getById(id) {
            return api.get(`/menu/${id}`);
        }
    },

    seats: {
        async getAll() {
            return api.get('/seats');
        },

        async occupy(seatId) {
            return api.put(`/seats/${seatId}/occupy`);
        },

        async release(seatId) {
            return api.put(`/seats/${seatId}/release`);
        }
    },

    orders: {
        async create(orderData) {
            return api.post('/orders', orderData);
        },

        async getByUser(userId) {
            return api.get(`/orders/user/${userId}`);
        },

        async getById(orderId) {
            return api.get(`/orders/${orderId}`);
        },

        async updateStatus(orderId, status) {
            return api.put(`/orders/${orderId}/status`, { status });
        },

        async returnTrays(orderId) {
            return api.put(`/orders/${orderId}/return-trays`);
        }
    }
};

const storage = {
    get(key) {
        const value = localStorage.getItem(key);
        try {
            return JSON.parse(value);
        } catch {
            return value;
        }
    },

    set(key, value) {
        localStorage.setItem(key, typeof value === 'object' ? JSON.stringify(value) : value);
    },

    remove(key) {
        localStorage.removeItem(key);
    },

    clear() {
        localStorage.clear();
    }
};

function showMessage(message, type = 'success') {
    const messageEl = document.getElementById('message');
    if (!messageEl) return;

    messageEl.textContent = message;
    messageEl.className = `toast ${type}`;
    messageEl.style.display = 'block';

    setTimeout(() => {
        messageEl.style.display = 'none';
    }, 3000);
}

function getCurrentUser() {
    return storage.get('currentUser');
}

function setCurrentUser(user) {
    storage.set('currentUser', user);
}

function logout() {
    storage.remove('currentUser');
    storage.remove('cart');
    storage.remove('selectedSeat');
    window.location.href = 'index.html';
}

function requireAuth() {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}
