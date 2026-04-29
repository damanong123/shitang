const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const dataDir = path.join(__dirname, 'data');
const usersFile = path.join(dataDir, 'users.json');
const menuFile = path.join(dataDir, 'menu.json');
const ordersFile = path.join(dataDir, 'orders.json');
const seatsFile = path.join(dataDir, 'seats.json');

function readData(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeData(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/api/menu', (req, res) => {
  const menu = readData(menuFile);
  res.json({ success: true, data: menu });
});

app.get('/api/menu/:id', (req, res) => {
  const menu = readData(menuFile);
  const item = menu.find(m => m.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: '菜品不存在' });
  }
  res.json({ success: true, data: item });
});

app.post('/api/register', (req, res) => {
  const { username, password, address } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ success: false, message: '用户名和密码不能为空' });
  }

  const users = readData(usersFile);
  const existingUser = users.find(u => u.username === username);
  
  if (existingUser) {
    return res.status(400).json({ success: false, message: '用户名已存在' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  const newUser = {
    id: uuidv4(),
    username,
    password: hashedPassword,
    address: address || '',
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  writeData(usersFile, users);

  const { password: _, ...userWithoutPassword } = newUser;
  res.json({ success: true, message: '注册成功', data: userWithoutPassword });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ success: false, message: '用户名和密码不能为空' });
  }

  const users = readData(usersFile);
  const user = users.find(u => u.username === username);
  
  if (!user) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }

  if (!bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ success: true, message: '登录成功', data: userWithoutPassword });
});

app.get('/api/users/:id', (req, res) => {
  const users = readData(usersFile);
  const user = users.find(u => u.id === req.params.id);
  
  if (!user) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  const { password: _, ...userWithoutPassword } = user;
  res.json({ success: true, data: userWithoutPassword });
});

app.put('/api/users/:id/address', (req, res) => {
  const { address } = req.body;
  const users = readData(usersFile);
  const userIndex = users.findIndex(u => u.id === req.params.id);
  
  if (userIndex === -1) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  users[userIndex].address = address || '';
  writeData(usersFile, users);

  const { password: _, ...userWithoutPassword } = users[userIndex];
  res.json({ success: true, message: '地址更新成功', data: userWithoutPassword });
});

app.get('/api/seats', (req, res) => {
  const seats = readData(seatsFile);
  const availableCount = seats.filter(s => s.status === 'available').length;
  res.json({ 
    success: true, 
    data: seats,
    availableCount,
    totalCount: seats.length
  });
});

app.put('/api/seats/:id/occupy', (req, res) => {
  const seats = readData(seatsFile);
  const seatIndex = seats.findIndex(s => s.id === req.params.id);
  
  if (seatIndex === -1) {
    return res.status(404).json({ success: false, message: '座位不存在' });
  }

  if (seats[seatIndex].status === 'occupied') {
    return res.status(400).json({ success: false, message: '座位已被占用' });
  }

  seats[seatIndex].status = 'occupied';
  writeData(seatsFile, seats);

  res.json({ success: true, message: '座位已占用', data: seats[seatIndex] });
});

app.put('/api/seats/:id/release', (req, res) => {
  const seats = readData(seatsFile);
  const seatIndex = seats.findIndex(s => s.id === req.params.id);
  
  if (seatIndex === -1) {
    return res.status(404).json({ success: false, message: '座位不存在' });
  }

  seats[seatIndex].status = 'available';
  writeData(seatsFile, seats);

  res.json({ success: true, message: '座位已释放', data: seats[seatIndex] });
});

app.post('/api/orders', (req, res) => {
  const { userId, items, orderType, seatId, address } = req.body;
  
  if (!userId || !items || items.length === 0) {
    return res.status(400).json({ success: false, message: '用户ID和菜品不能为空' });
  }

  if (!orderType) {
    return res.status(400).json({ success: false, message: '请选择堂食或外卖' });
  }

  if (orderType === 'dine-in' && !seatId) {
    return res.status(400).json({ success: false, message: '堂食需要选择座位' });
  }

  if (orderType === 'delivery' && !address) {
    return res.status(400).json({ success: false, message: '外卖需要填写地址' });
  }

  const menu = readData(menuFile);
  let totalPrice = 0;
  const orderItems = items.map(item => {
    const menuItem = menu.find(m => m.id === item.menuId);
    if (!menuItem) {
      throw new Error(`菜品ID ${item.menuId} 不存在`);
    }
    const itemTotal = menuItem.price * item.quantity;
    totalPrice += itemTotal;
    return {
      menuId: item.menuId,
      name: menuItem.name,
      price: menuItem.price,
      quantity: item.quantity,
      subtotal: itemTotal
    };
  });

  const orders = readData(ordersFile);
  const newOrder = {
    id: uuidv4(),
    userId,
    items: orderItems,
    totalPrice,
    orderType,
    seatId: orderType === 'dine-in' ? seatId : null,
    seatNumber: orderType === 'dine-in' ? req.body.seatNumber : null,
    address: orderType === 'delivery' ? address : null,
    status: 'preparing',
    traysReturned: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  orders.push(newOrder);
  writeData(ordersFile, orders);

  res.json({ success: true, message: '订单创建成功', data: newOrder });
});

app.get('/api/orders/user/:userId', (req, res) => {
  const orders = readData(ordersFile);
  const userOrders = orders
    .filter(o => o.userId === req.params.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  res.json({ success: true, data: userOrders });
});

app.get('/api/orders/:id', (req, res) => {
  const orders = readData(ordersFile);
  const order = orders.find(o => o.id === req.params.id);
  
  if (!order) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  res.json({ success: true, data: order });
});

app.put('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['preparing', 'ready', 'completed'];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: '无效的订单状态' });
  }

  const orders = readData(ordersFile);
  const orderIndex = orders.findIndex(o => o.id === req.params.id);
  
  if (orderIndex === -1) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  orders[orderIndex].status = status;
  orders[orderIndex].updatedAt = new Date().toISOString();
  writeData(ordersFile, orders);

  res.json({ success: true, message: '订单状态已更新', data: orders[orderIndex] });
});

app.put('/api/orders/:id/return-trays', (req, res) => {
  const orders = readData(ordersFile);
  const orderIndex = orders.findIndex(o => o.id === req.params.id);
  
  if (orderIndex === -1) {
    return res.status(404).json({ success: false, message: '订单不存在' });
  }

  if (orders[orderIndex].orderType !== 'dine-in') {
    return res.status(400).json({ success: false, message: '只有堂食订单需要归还餐盘' });
  }

  orders[orderIndex].traysReturned = true;
  orders[orderIndex].updatedAt = new Date().toISOString();
  writeData(ordersFile, orders);

  if (orders[orderIndex].seatId) {
    const seats = readData(seatsFile);
    const seatIndex = seats.findIndex(s => s.id === orders[orderIndex].seatId);
    if (seatIndex !== -1) {
      seats[seatIndex].status = 'available';
      writeData(seatsFile, seats);
    }
  }

  res.json({ success: true, message: '餐盘已归还，座位已释放', data: orders[orderIndex] });
});

app.listen(PORT, () => {
  console.log(`食堂点单系统后端服务运行在 http://localhost:${PORT}`);
});
