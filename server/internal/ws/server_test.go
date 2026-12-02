package ws

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"

	"touhou-h4-server/internal/hub"
	"touhou-h4-server/internal/protocol"
)

func dialWS(t *testing.T, baseURL string) *websocket.Conn {
	t.Helper()
	wsURL := "ws" + strings.TrimPrefix(baseURL, "http") + "/ws"
	conn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("WebSocket 建连失败: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })
	return conn
}

func sendJSON(t *testing.T, conn *websocket.Conn, v any) {
	t.Helper()
	if err := conn.WriteJSON(v); err != nil {
		t.Fatalf("发送 JSON 消息失败: %v", err)
	}
}

func readMsgOfType(t *testing.T, conn *websocket.Conn, wantType string) map[string]any {
	t.Helper()
	_ = conn.SetReadDeadline(time.Now().Add(3 * time.Second))
	for i := 0; i < 12; i++ {
		_, data, err := conn.ReadMessage()
		if err != nil {
			t.Fatalf("等待消息 %q 时读取失败: %v", wantType, err)
		}
		var m map[string]any
		if err := json.Unmarshal(data, &m); err != nil {
			t.Fatalf("解码服务端消息失败: %v", err)
		}
		if m["type"] == wantType {
			return m
		}
	}
	t.Fatalf("在限定消息数内未收到目标类型 %q", wantType)
	return nil
}

func TestWebSocketEndToEndMatchAndReconnect(t *testing.T) {
	seed := uint32(777888)
	roomHub := hub.NewHub(hub.Config{FixedSeed: &seed})
	srv := NewServer(roomHub, ServerConfig{})
	httpSrv := httptest.NewServer(srv.Handler())
	defer httpSrv.Close()

	// 1. 验证健康检查端点 /healthz
	resp, err := http.Get(httpSrv.URL + "/healthz")
	if err != nil {
		t.Fatalf("请求 /healthz 失败: %v", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("/healthz 状态码异常: %d", resp.StatusCode)
	}
	var health map[string]any
	if err := json.NewDecoder(resp.Body).Decode(&health); err != nil {
		t.Fatalf("解析 /healthz JSON 失败: %v", err)
	}
	if health["status"] != "ok" || int(health["protocolVersion"].(float64)) != protocol.ProtocolVersion {
		t.Fatalf("/healthz 返回异常: %#v", health)
	}

	// 2. 双客户端真实 WebSocket 建连 + 应用层 Ping/Pong 延迟探测
	connA := dialWS(t, httpSrv.URL)
	connB := dialWS(t, httpSrv.URL)

	sendJSON(t, connA, map[string]any{"type": "ping", "ts": 123456})
	pong := readMsgOfType(t, connA, "pong")
	if int64(pong["ts"].(float64)) != 123456 {
		t.Fatalf("pong ts 不匹配: %#v", pong)
	}

	// 3. 建房 → 加房 → 双方准备进入战术布阵
	sendJSON(t, connA, map[string]any{
		"type":            "create_room",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "博丽灵梦",
		"faction":         "life",
		"lineup":          "A",
		"balancePreset":   "equilibris_tuned",
	})
	joinedA := readMsgOfType(t, connA, "room_joined")
	roomCode := joinedA["room"].(map[string]any)["roomCode"].(string)

	sendJSON(t, connB, map[string]any{
		"type":            "join_room",
		"protocolVersion": protocol.ProtocolVersion,
		"roomCode":        roomCode,
		"nickname":        "雾雨魔理沙",
		"faction":         "chaos",
		"lineup":          "B",
	})
	joinedB := readMsgOfType(t, connB, "room_joined")
	playerIDB := joinedB["playerId"].(string)
	tokenB := joinedB["resumeToken"].(string)

	sendJSON(t, connA, map[string]any{"type": "set_ready", "ready": true})
	sendJSON(t, connB, map[string]any{"type": "set_ready", "ready": true})
	readMsgOfType(t, connA, "deployment_started")
	readMsgOfType(t, connB, "deployment_started")

	// 4. 双方锁阵开战
	sendJSON(t, connA, map[string]any{
		"type":       "submit_deployment",
		"placements": []any{},
		"heroBuild": map[string]any{
			"skills":    map[string]int{"combat": 2},
			"subSkills": map[string]int{"melee": 1},
		},
	})
	sendJSON(t, connB, map[string]any{
		"type":       "submit_deployment",
		"placements": []any{},
	})
	matchA := readMsgOfType(t, connA, "match_started")
	matchB := readMsgOfType(t, connB, "match_started")
	if matchA["matchConfig"].(map[string]any)["seed"] != matchB["matchConfig"].(map[string]any)["seed"] {
		t.Fatalf("双端开局种子不一致")
	}

	// 5. 提交一条战斗指令，双端均收到定序广播
	sendJSON(t, connA, map[string]any{
		"type":        "submit_command",
		"clientReqId": "req_ws_1",
		"expectedSeq": 1,
		"command":     map[string]any{"type": "DEFEND", "unitId": "left_0_hero_reimu"},
	})
	bcA := readMsgOfType(t, connA, "command_broadcast")
	bcB := readMsgOfType(t, connB, "command_broadcast")
	if bcA["clientReqId"] != "req_ws_1" || bcB["clientReqId"] != nil {
		t.Fatalf("指令广播 ACK 字段不符合约定: A=%#v B=%#v", bcA, bcB)
	}

	// 6. 模拟阵营B 强制断开 WebSocket 并重连恢复全量历史
	_ = connB.Close()
	connB2 := dialWS(t, httpSrv.URL)
	sendJSON(t, connB2, map[string]any{
		"type":            "reconnect_room",
		"protocolVersion": protocol.ProtocolVersion,
		"roomCode":        roomCode,
		"playerId":        playerIDB,
		"resumeToken":     tokenB,
		"lastAppliedSeq":  0,
	})
	snap := readMsgOfType(t, connB2, "sync_snapshot")
	history := snap["history"].([]any)
	if len(history) != 1 {
		t.Fatalf("重连后期望收到 1 条历史指令，实际 %d", len(history))
	}
}
