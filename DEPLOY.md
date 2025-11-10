# Hướng dẫn Deploy API lên Server

## Yêu cầu
- Server Linux (Ubuntu/CentOS)
- Node.js đã được cài đặt (phiên bản 14+)
- Quyền truy cập SSH vào server

## Các bước deploy

### 1. Upload code lên server

**Cách 1: Sử dụng SCP**
```bash
scp -r . root@207.148.69.229:/var/www/my-node-api
```

**Cách 2: Sử dụng Git**
```bash
# Trên server
cd /var/www
git clone <your-repo-url> my-node-api
cd my-node-api
```

**Cách 3: Sử dụng SFTP client** (FileZilla, WinSCP)

### 2. Cài đặt dependencies trên server

SSH vào server:
```bash
ssh root@207.148.69.229
cd /var/www/my-node-api
npm install
```

### 3. Cài đặt PM2 (Process Manager - khuyến nghị)

PM2 giúp quản lý process, tự động restart khi crash, và chạy background:

```bash
npm install -g pm2
```

### 4. Chạy ứng dụng với PM2

```bash
# Chạy ứng dụng
pm2 start index.js --name my-api

# Hoặc với cấu hình port cụ thể
PORT=3000 pm2 start index.js --name my-api

# Lưu cấu hình để tự động start khi server reboot
pm2 save
pm2 startup
```

### 5. Cấu hình Firewall

Mở port 3000 (hoặc port bạn muốn sử dụng):

```bash
# Ubuntu/Debian
sudo ufw allow 3000/tcp
sudo ufw reload

# CentOS/RHEL
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload
```

### 6. Cấu hình Nginx (Reverse Proxy - khuyến nghị)

Cài đặt Nginx:
```bash
sudo apt update
sudo apt install nginx
```

Tạo file cấu hình:
```bash
sudo nano /etc/nginx/sites-available/my-api
```

Nội dung:
```nginx
server {
    listen 80;
    server_name 207.148.69.229;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Kích hoạt:
```bash
sudo ln -s /etc/nginx/sites-available/my-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Kiểm tra

Sau khi deploy, kiểm tra API:

```bash
# Health check
curl http://207.148.69.229/

# Test POST
curl -X POST http://207.148.69.229/users \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"123456"}'

# Test GET random
curl http://207.148.69.229/users/random
```

## Quản lý với PM2

```bash
# Xem danh sách processes
pm2 list

# Xem logs
pm2 logs my-api

# Restart
pm2 restart my-api

# Stop
pm2 stop my-api

# Xóa
pm2 delete my-api

# Monitor
pm2 monit
```

## Cấu hình Environment Variables

Tạo file `.env` (nếu cần):
```bash
PORT=3000
HOST=0.0.0.0
```

Hoặc set trực tiếp khi chạy PM2:
```bash
pm2 start index.js --name my-api --env PORT=3000
```

## Lưu ý bảo mật

1. **Không expose port trực tiếp**: Sử dụng Nginx reverse proxy
2. **Thêm SSL/HTTPS**: Cài đặt Let's Encrypt cho domain
3. **Firewall**: Chỉ mở các port cần thiết
4. **Mã hóa password**: Nên sử dụng bcrypt (đã có trong dependencies nhưng chưa dùng)

## Troubleshooting

### Kiểm tra port có đang được sử dụng
```bash
sudo netstat -tulpn | grep 3000
# hoặc
sudo lsof -i :3000
```

### Kiểm tra logs
```bash
pm2 logs my-api
# hoặc
tail -f /var/log/nginx/error.log
```

### Kiểm tra Node.js version
```bash
node -v
npm -v
```

