const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.json());

const DATA_FILE = path.join(__dirname, 'data.json');

// Biến khóa để tránh race condition
let lock = false;

// Hàm safe write với cơ chế lock
async function safeWrite(callback) {
  while (lock) {
    await new Promise(resolve => setTimeout(resolve, 5)); // chờ 5ms
  }
  lock = true;
  try {
    const result = await callback();
    return result;
  } finally {
    lock = false;
  }
}

// Tạo file nếu chưa tồn tại
(async () => {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
  }
})();

// Hàm đọc danh sách user
async function readUsers() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

// POST /users — thêm user mới
app.post('/users', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: 'Email và password là bắt buộc' });

  const result = await safeWrite(async () => {
    const users = await readUsers();
    if (users.find(u => u.email === email)) return { error: 'exists' };

    const newUser = { id: users.length + 1, email, password };
    users.push(newUser);
    await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2), 'utf8');
    return { newUser };
  });

  if (result.error === 'exists') {
    return res.status(409).json({ error: 'Email đã tồn tại' });
  }

  res.status(201).json({ message: 'Đã thêm user', id: result.newUser.id });
});

// GET /users/random — lấy ngẫu nhiên 1 bản ghi và xóa khỏi file
app.get('/users/random', async (req, res) => {
  const selectedUser = await safeWrite(async () => {
    const users = await readUsers();
    if (users.length === 0) return null;

    const randomIndex = Math.floor(Math.random() * users.length);
    const user = users[randomIndex];
    users.splice(randomIndex, 1); // xóa bản ghi
    await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2), 'utf8');
    return user;
  });

  if (!selectedUser) {
    return res.status(404).json({ error: 'Không còn bản ghi nào trong file' });
  }

  res.setHeader('Content-Type', 'text/plain');
  res.send(`${selectedUser.email}|${selectedUser.password}`);
});

// GET / — kiểm tra server
app.get('/', (req, res) => res.send('✅ Server đang chạy'));

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`🚀 Server chạy tại http://${HOST}:${PORT}`);
});
