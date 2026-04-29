document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;

            try {
                const result = await api.auth.login(username, password);
                setCurrentUser(result.data);
                showMessage('登录成功！');
                setTimeout(() => {
                    window.location.href = 'menu.html';
                }, 500);
            } catch (error) {
                showMessage(error.message || '登录失败，请重试', 'error');
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const address = document.getElementById('address').value.trim();

            if (password !== confirmPassword) {
                showMessage('两次输入的密码不一致', 'error');
                return;
            }

            if (password.length < 4) {
                showMessage('密码长度至少4位', 'error');
                return;
            }

            try {
                const result = await api.auth.register(username, password, address);
                showMessage('注册成功！正在登录...');
                setTimeout(() => {
                    setCurrentUser(result.data);
                    window.location.href = 'menu.html';
                }, 1000);
            } catch (error) {
                showMessage(error.message || '注册失败，请重试', 'error');
            }
        });
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            logout();
        });
    }

    const currentUser = getCurrentUser();
    if (currentUser) {
        const userInfo = document.getElementById('userInfo');
        if (userInfo) {
            userInfo.textContent = `👤 ${currentUser.username}`;
        }

        if (window.location.pathname.includes('index.html') || 
            window.location.pathname.includes('register.html')) {
            window.location.href = 'menu.html';
        }
    } else {
        if (window.location.pathname.includes('menu.html') ||
            window.location.pathname.includes('cart.html') ||
            window.location.pathname.includes('checkout.html') ||
            window.location.pathname.includes('orders.html') ||
            window.location.pathname.includes('seats.html')) {
            window.location.href = 'index.html';
        }
    }
});
