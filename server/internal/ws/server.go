// Package ws 提供基于 Gorilla WebSocket 的实时联机传输层、心跳保活、健康检查与可选静态前端托管。
package ws

import (
	"encoding/json"
	"errors"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"

	"touhou-h4-server/internal/hub"
	"touhou-h4-server/internal/protocol"
)

const (
	defaultWriteWait       = 10 * time.Second
	defaultPongWait        = 70 * time.Second
	defaultPingPeriod      = 25 * time.Second
	defaultMaxMessageBytes = 64 * 1024 // 单条 JSON 报文上限 64KB
	defaultSendQueueSize   = 64
	defaultMaxConnsPerIP   = 8 // 单公网 IP 最大并发 WebSocket 连接数
)

// ServerConfig WebSocket 与 HTTP 网关配置
type ServerConfig struct {
	// AllowedOrigins 允许跨域接入的 Origin 白名单；为空或包含 "*" 时允许任意来源
	AllowedOrigins []string
	// StaticDir 可选：前端构建产物目录（如 ../dist），非空时自动托管前端静态页面与 SPA 回退
	StaticDir string
	// WriteWait 单帧写超时
	WriteWait time.Duration
	// PongWait 读活跃超时（超时无数据且无 Pong 回应则判定死连接）
	PongWait time.Duration
	// PingPeriod WebSocket 底层控制帧 Ping 保活间隔（必须小于 PongWait）
	PingPeriod time.Duration
	// MaxMessageBytes 单条客户端上行报文最大字节数
	MaxMessageBytes int64
	// MaxConnsPerIP 单客户端 IP 最大同时 WebSocket 连接数（默认 8，负值表示不限）
	MaxConnsPerIP int
	// Logger 日志记录器
	Logger *log.Logger
}

// Server 封装 HTTP 路由与 WebSocket 升级处理器
type Server struct {
	hub             *hub.Hub
	cfg             ServerConfig
	upgrader        websocket.Upgrader
	startedAt       time.Time
	allowedOrigins  map[string]struct{}
	allowAllOrigins bool
	ipMu            sync.Mutex
	ipConns         map[string]int
}

// NewServer 创建联机 HTTP / WebSocket 服务实例
func NewServer(h *hub.Hub, cfg ServerConfig) *Server {
	if cfg.WriteWait <= 0 {
		cfg.WriteWait = defaultWriteWait
	}
	if cfg.PongWait <= 0 {
		cfg.PongWait = defaultPongWait
	}
	if cfg.PingPeriod <= 0 || cfg.PingPeriod >= cfg.PongWait {
		cfg.PingPeriod = defaultPingPeriod
		if cfg.PingPeriod >= cfg.PongWait {
			cfg.PingPeriod = cfg.PongWait / 2
		}
	}
	if cfg.MaxMessageBytes <= 0 {
		cfg.MaxMessageBytes = defaultMaxMessageBytes
	}
	if cfg.MaxConnsPerIP == 0 {
		cfg.MaxConnsPerIP = defaultMaxConnsPerIP
	}

	s := &Server{
		hub:            h,
		cfg:            cfg,
		startedAt:      time.Now(),
		allowedOrigins: make(map[string]struct{}),
		ipConns:        make(map[string]int, 64),
	}

	if len(cfg.AllowedOrigins) == 0 {
		s.allowAllOrigins = true
	} else {
		for _, raw := range cfg.AllowedOrigins {
			o := strings.TrimSpace(raw)
			if o == "" {
				continue
			}
			if o == "*" {
				s.allowAllOrigins = true
				break
			}
			s.allowedOrigins[strings.ToLower(o)] = struct{}{}
		}
		if len(s.allowedOrigins) == 0 {
			s.allowAllOrigins = true
		}
	}

	s.upgrader = websocket.Upgrader{
		ReadBufferSize:  4096,
		WriteBufferSize: 4096,
		CheckOrigin:     s.checkOrigin,
	}

	return s
}

func (s *Server) checkOrigin(r *http.Request) bool {
	if s.allowAllOrigins {
		return true
	}
	origin := strings.TrimSpace(r.Header.Get("Origin"))
	if origin == "" {
		return true
	}
	_, ok := s.allowedOrigins[strings.ToLower(origin)]
	return ok
}

// Handler 构建完整的 HTTP 路由（/ws、/healthz 及可选静态前端托管 /）
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/ws", s.handleWebSocket)
	mux.HandleFunc("/healthz", s.handleHealth)

	if dir := strings.TrimSpace(s.cfg.StaticDir); dir != "" {
		mux.Handle("/", s.newStaticHandler(dir))
	} else {
		mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path != "/" {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			_ = json.NewEncoder(w).Encode(map[string]any{
				"service":         "touhou-h4-online-server",
				"protocolVersion": protocol.ProtocolVersion,
				"wsEndpoint":      "/ws",
				"healthEndpoint":  "/healthz",
			})
		})
	}
	return mux
}

func (s *Server) handleHealth(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	payload := map[string]any{
		"status":          "ok",
		"protocolVersion": protocol.ProtocolVersion,
		"uptimeSeconds":   int64(time.Since(s.startedAt).Seconds()),
		"stats":           s.hub.Stats(),
	}
	_ = json.NewEncoder(w).Encode(payload)
}

func (s *Server) newStaticHandler(dir string) http.Handler {
	absDir, err := filepath.Abs(dir)
	if err != nil {
		absDir = dir
	}
	fileServer := http.FileServer(http.Dir(absDir))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cleanPath := filepath.Clean(r.URL.Path)
		target := filepath.Join(absDir, cleanPath)
		if info, statErr := os.Stat(target); statErr == nil && !info.IsDir() {
			fileServer.ServeHTTP(w, r)
			return
		}
		if cleanPath == "/" {
			fileServer.ServeHTTP(w, r)
			return
		}
		// 对非静态资源路径执行 SPA index.html 回退
		indexPath := filepath.Join(absDir, "index.html")
		if _, idxErr := os.Stat(indexPath); idxErr == nil {
			http.ServeFile(w, r, indexPath)
			return
		}
		http.NotFound(w, r)
	})
}

// extractClientIP 解析客户端真实 IP（兼容 Caddy / Nginx 反代头 X-Forwarded-For / X-Real-IP）
func extractClientIP(r *http.Request) string {
	if xff := strings.TrimSpace(r.Header.Get("X-Forwarded-For")); xff != "" {
		first := strings.TrimSpace(strings.Split(xff, ",")[0])
		if first != "" {
			return first
		}
	}
	if xri := strings.TrimSpace(r.Header.Get("X-Real-IP")); xri != "" {
		return xri
	}
	host, _, err := net.SplitHostPort(strings.TrimSpace(r.RemoteAddr))
	if err == nil && host != "" {
		return host
	}
	return r.RemoteAddr
}

func (s *Server) acquireIPSlot(ip string) bool {
	if s.cfg.MaxConnsPerIP <= 0 {
		return true
	}
	s.ipMu.Lock()
	defer s.ipMu.Unlock()
	if s.ipConns[ip] >= s.cfg.MaxConnsPerIP {
		return false
	}
	s.ipConns[ip]++
	return true
}

func (s *Server) releaseIPSlot(ip string) {
	if s.cfg.MaxConnsPerIP <= 0 {
		return
	}
	s.ipMu.Lock()
	defer s.ipMu.Unlock()
	if cur := s.ipConns[ip]; cur <= 1 {
		delete(s.ipConns, ip)
	} else {
		s.ipConns[ip] = cur - 1
	}
}

func (s *Server) handleWebSocket(w http.ResponseWriter, r *http.Request) {
	clientIP := extractClientIP(r)
	if !s.acquireIPSlot(clientIP) {
		if s.cfg.Logger != nil {
			s.cfg.Logger.Printf("拦截超限连接（IP=%s 已达单 IP 并发上限 %d）", clientIP, s.cfg.MaxConnsPerIP)
		}
		http.Error(w, "当前 IP 连接数已达上限，请关闭多余标签页后重试", http.StatusTooManyRequests)
		return
	}

	rawConn, err := s.upgrader.Upgrade(w, r, nil)
	if err != nil {
		s.releaseIPSlot(clientIP)
		if s.cfg.Logger != nil {
			s.cfg.Logger.Printf("WebSocket 握手升级失败（来源=%s）：%v", clientIP, err)
		}
		return
	}

	c := &wsClient{
		server:   s,
		conn:     rawConn,
		send:     make(chan []byte, defaultSendQueueSize),
		clientIP: clientIP,
	}
	s.hub.RegisterConnection(c)

	go c.writePump()
	c.readPump()
}

// wsClient 单条 WebSocket 连接封装（实现 hub.ClientSender 接口，读写协程隔离）
type wsClient struct {
	server    *Server
	conn      *websocket.Conn
	send      chan []byte
	clientIP  string
	closeOnce sync.Once
	mu        sync.Mutex
	closed    bool
}

// SendJSON 将消息序列化并无阻塞投递到连接发送队列；队列满则主动关闭慢连接
func (c *wsClient) SendJSON(msg any) error {
	payload, err := json.Marshal(msg)
	if err != nil {
		return err
	}
	c.mu.Lock()
	if c.closed {
		c.mu.Unlock()
		return errors.New("连接已关闭")
	}
	select {
	case c.send <- payload:
		c.mu.Unlock()
		return nil
	default:
		c.mu.Unlock()
		// 慢客户端发送缓冲溢出，断开以防拖慢房间广播
		c.Close()
		return errors.New("发送队列已满，已断开慢连接")
	}
}

// Close 幂等关闭连接与发送队列
func (c *wsClient) Close() {
	c.closeOnce.Do(func() {
		c.mu.Lock()
		c.closed = true
		close(c.send)
		c.mu.Unlock()
		_ = c.conn.Close()
	})
}

func (c *wsClient) readPump() {
	defer func() {
		c.server.hub.HandleDisconnect(c)
		c.server.releaseIPSlot(c.clientIP)
		c.Close()
	}()

	c.conn.SetReadLimit(c.server.cfg.MaxMessageBytes)
	_ = c.conn.SetReadDeadline(time.Now().Add(c.server.cfg.PongWait))
	c.conn.SetPongHandler(func(string) error {
		return c.conn.SetReadDeadline(time.Now().Add(c.server.cfg.PongWait))
	})

	for {
		msgType, data, err := c.conn.ReadMessage()
		if err != nil {
			break
		}
		// 收到任意合法消息同样续期读超时（兼容仅发应用层 JSON ping 的客户端）
		_ = c.conn.SetReadDeadline(time.Now().Add(c.server.cfg.PongWait))
		if msgType != websocket.TextMessage {
			continue
		}
		c.server.hub.HandleMessage(c, data)
	}
}

func (c *wsClient) writePump() {
	ticker := time.NewTicker(c.server.cfg.PingPeriod)
	defer func() {
		ticker.Stop()
		c.Close()
	}()

	for {
		select {
		case payload, ok := <-c.send:
			_ = c.conn.SetWriteDeadline(time.Now().Add(c.server.cfg.WriteWait))
			if !ok {
				_ = c.conn.WriteMessage(websocket.CloseMessage, websocket.FormatCloseMessage(websocket.CloseNormalClosure, "连接关闭"))
				return
			}
			if err := c.conn.WriteMessage(websocket.TextMessage, payload); err != nil {
				return
			}
		case <-ticker.C:
			_ = c.conn.SetWriteDeadline(time.Now().Add(c.server.cfg.WriteWait))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
