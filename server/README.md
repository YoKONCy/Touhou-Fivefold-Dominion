# 《Touhou-H4》Go WebSocket 联机服务端

轻量、零数据库依赖、高并发的实时联机对战服务端，与前端 `src/net/protocol.ts`（JSON v1 协议）严格 1:1 对齐。

## 核心能力

- **房间管理**：6 位加密随机房号创建/加入、阵营/路线/规则集同步、房主顺延与主动退房。
- **暗摆位战术布阵**：双方准备后进入 `deploying` 阶段，服务端对多格站位（`1×1 / 1×2 / 2×1 / 2×2`）、对称布阵区边界、障碍地形与英雄配点执行权威校验，双方全部锁定前绝不向对手泄露摆位或配点，锁齐后统一注入权威随机种子 `seed` 同时亮阵开战。
- **确定性定序广播**：递增序号 `seq` 严格定序、错序自动驳回、在途请求 ACK 去重，每步校验双端状态哈希并触发双向不同步告警。
- **断线重连与内存守护**：`resumeToken` 常量时间校验、布阵期与对局期断线秒级重连补发全量历史、自动回收失联与闲置房间。
- **可选前后端一体托管**：支持传入 `-static ../dist` 直接托管前端静态构建产物，单二进制上线即可同时提供网页访问与 `/ws` 联机。

## 本地快速启动

```bash
# 方式 1：在 server 目录直接运行（默认监听 :8787，前端默认直连 ws://127.0.0.1:8787/ws）
cd server
go run ./cmd/server

# 方式 2：项目根目录使用 pnpm 快捷脚本
pnpm server:dev
```

启动后可访问健康检查：`http://127.0.0.1:8787/healthz`

## 启动参数与环境变量

| 命令行参数 | 环境变量 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `-addr` | `ADDR` | `:8787` | 监听地址与端口 |
| `-origins` | `ALLOWED_ORIGINS` | 空（允许全部） | 跨域 `Origin` 白名单（英文逗号分隔） |
| `-static` | `STATIC_DIR` | 空（不托管） | 前端构建目录（如 `../dist`），配置后自动托管网页 |
| `-max-rooms` | `MAX_ROOMS` | `2000` | 最大并发活跃房间上限 |
| `-idle-ttl` | `IDLE_ROOM_TTL` | `60m` | 房间无交互自动清理超时 |
| `-disconnect-ttl` | `DISCONNECT_TTL` | `15m` | 双端全部掉线后的重连凭据保留时长 |

## 服务器部署方式

### 1. 交叉编译为 Linux 单二进制（推荐，最省心）

在 Windows PowerShell 中编译 Linux x86_64 可执行文件：

```powershell
cd server
$env:CGO_ENABLED="0"; $env:GOOS="linux"; $env:GOARCH="amd64"
go build -trimpath -ldflags="-s -w" -o touhou-h4-server-linux-amd64 ./cmd/server
```

上传二进制（若一体部署则一并上传前端 `dist/` 目录）至服务器后执行：

```bash
chmod +x ./touhou-h4-server-linux-amd64
./touhou-h4-server-linux-amd64 -addr :8787 -static ./dist
```

### 2. Nginx 反向代理（HTTPS + WSS 示例）

```nginx
location /ws {
    proxy_pass http://127.0.0.1:8787/ws;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 120s;
}

location /healthz {
    proxy_pass http://127.0.0.1:8787/healthz;
}
```

### 3. Docker 部署

```bash
cd server
docker build -t touhou-h4-server .
docker run -d --name touhou-h4-server -p 8787:8787 --restart unless-stopped touhou-h4-server
```

## 运行测试

```bash
cd server
go test -v -race ./...
```
