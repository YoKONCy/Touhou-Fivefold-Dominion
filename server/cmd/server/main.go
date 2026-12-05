// 《Touhou-H4》官方轻量级 Go WebSocket 联机服务端入口
package main

import (
	"context"
	"errors"
	"flag"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"syscall"
	"time"

	"touhou-h4-server/internal/hub"
	"touhou-h4-server/internal/protocol"
	"touhou-h4-server/internal/ws"
)

func envString(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func envInt(key string, fallback int) int {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		if parsed, err := strconv.Atoi(v); err == nil && parsed > 0 {
			return parsed
		}
	}
	return fallback
}

func envDuration(key string, fallback time.Duration) time.Duration {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		if parsed, err := time.ParseDuration(v); err == nil && parsed > 0 {
			return parsed
		}
	}
	return fallback
}

func main() {
	addrFlag := flag.String("addr", envString("ADDR", ":8787"), "服务端监听地址（例如 :8787 或 0.0.0.0:8787）")
	originsFlag := flag.String("origins", envString("ALLOWED_ORIGINS", ""), "允许的跨域 Origin 白名单（英文逗号分隔；留空表示允许全部来源）")
	staticFlag := flag.String("static", envString("STATIC_DIR", ""), "可选：前端静态产物目录（例如 ../dist），配置后启用一体托管")
	maxRoomsFlag := flag.Int("max-rooms", envInt("MAX_ROOMS", 2000), "同时允许的最大活跃房间数量")
	maxConnsPerIPFlag := flag.Int("max-conns-per-ip", envInt("MAX_CONNS_PER_IP", 8), "单个客户端 IP 最大并发 WebSocket 连接数（防刷连接保护）")
	idleTTLFlag := flag.Duration("idle-ttl", envDuration("IDLE_ROOM_TTL", 60*time.Minute), "房间无活动自动回收超时")
	disconnectTTLFlag := flag.Duration("disconnect-ttl", envDuration("DISCONNECT_TTL", 15*time.Minute), "双端全部掉线后的重连凭据保留时长")
	flag.Parse()

	logger := log.New(os.Stdout, "[Touhou-H4 联机服] ", log.LstdFlags)

	var origins []string
	if raw := strings.TrimSpace(*originsFlag); raw != "" {
		for _, item := range strings.Split(raw, ",") {
			if trimmed := strings.TrimSpace(item); trimmed != "" {
				origins = append(origins, trimmed)
			}
		}
	}

	roomHub := hub.NewHub(hub.Config{
		MaxRooms:           *maxRoomsFlag,
		IdleRoomTTL:        *idleTTLFlag,
		AllDisconnectedTTL: *disconnectTTLFlag,
		Logger:             logger,
	})

	wsServer := ws.NewServer(roomHub, ws.ServerConfig{
		AllowedOrigins: origins,
		StaticDir:      *staticFlag,
		MaxConnsPerIP:  *maxConnsPerIPFlag,
		Logger:         logger,
	})

	httpServer := &http.Server{
		Addr:              *addrFlag,
		Handler:           wsServer.Handler(),
		ReadHeaderTimeout: 10 * time.Second,
	}

	// 启动后台空闲房间定时清理协程
	stopCleanup := make(chan struct{})
	go func() {
		ticker := time.NewTicker(1 * time.Minute)
		defer ticker.Stop()
		for {
			select {
			case <-ticker.C:
				if cleaned := roomHub.CleanupExpiredRooms(); cleaned > 0 {
					logger.Printf("定时巡检完成：本次回收 %d 个过期房间", cleaned)
				}
			case <-stopCleanup:
				return
			}
		}
	}()

	// 监听系统退出信号实现优雅停机
	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)

	go func() {
		logger.Printf("联机服务端启动中：监听 %s（协议 v%d，WS 入口 /ws，健康检查 /healthz）",
			*addrFlag, protocol.ProtocolVersion)
		if *staticFlag != "" {
			logger.Printf("已启用静态前端托管目录：%s", *staticFlag)
		}
		if err := httpServer.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Fatalf("HTTP 服务监听失败：%v", err)
		}
	}()

	sig := <-sigCh
	logger.Printf("收到退出信号（%v），正在优雅关闭联机服务端…", sig)
	close(stopCleanup)

	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	if err := httpServer.Shutdown(ctx); err != nil {
		logger.Printf("优雅关闭超时：%v", err)
	}
	logger.Printf("联机服务端已安全退出")
}
