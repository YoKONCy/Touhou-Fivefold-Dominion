package hub

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"strings"
	"sync"
	"time"

	"touhou-h4-server/internal/mapdata"
	"touhou-h4-server/internal/protocol"
)

// Config 联机房间中心运行参数配置
type Config struct {
	// MaxRooms 同时允许存在的最大活跃房间数（默认 2000）
	MaxRooms int
	// IdleRoomTTL 房间长时间无任何交互后的自动清理时限（默认 60 分钟）
	IdleRoomTTL time.Duration
	// AllDisconnectedTTL 双方均掉线后保留断线重连凭据的最长时限（默认 15 分钟）
	AllDisconnectedTTL time.Duration
	// ChatCooldown 单连接大厅公屏发言最小间隔（默认 2 秒，负值可关闭）
	ChatCooldown time.Duration
	// CreateRoomCooldown 单连接连续建房最小间隔（默认 3 秒，负值可关闭）
	CreateRoomCooldown time.Duration
	// FixedSeed 可选：测试模式下固定初始随机种子，生产环境传 nil 使用加密随机源
	FixedSeed *uint32
	// Logger 可选：中文运维日志输出器
	Logger *log.Logger
}

// Stats 供健康检查接口 /healthz 返回的实时运行统计
type Stats struct {
	RoomsTotal        int `json:"roomsTotal"`
	RoomsLobby        int `json:"roomsLobby"`
	RoomsDeploying    int `json:"roomsDeploying"`
	RoomsPlaying      int `json:"roomsPlaying"`
	OnlineConnections int `json:"onlineConnections"`
	LobbySubscribers  int `json:"lobbySubscribers"`
	MatchmakingQueued int `json:"matchmakingQueued"`
	ConnectedPlayers  int `json:"connectedPlayers"`
	RegisteredPlayers int `json:"registeredPlayers"`
}

// Hub 线程安全的联机房间调度中心（与前端 v1 协议及 LocalLoopbackRoomHub 行为严格一致）
type Hub struct {
	mu                 sync.Mutex
	rooms              map[string]*roomState
	playersByID        map[string]*playerRecord
	senderToPlayer     map[ClientSender]*playerRecord
	allSenders         map[ClientSender]struct{}
	lobbySubscribers   map[ClientSender]struct{}
	matchQueue         []*matchQueueEntry
	chatHistory        []protocol.LobbyChatMessage
	lastChatAt         map[ClientSender]time.Time
	lastCreateAt       map[ClientSender]time.Time
	maxRooms           int
	idleRoomTTL        time.Duration
	allDisconnectedTTL time.Duration
	chatCooldown       time.Duration
	createCooldown     time.Duration
	fixedSeed          *uint32
	idCounter          uint64
	logger             *log.Logger
	nowFunc            func() time.Time
}

// NewHub 创建联机房间调度中心实例
func NewHub(cfg Config) *Hub {
	if cfg.MaxRooms <= 0 {
		cfg.MaxRooms = 2000
	}
	if cfg.IdleRoomTTL <= 0 {
		cfg.IdleRoomTTL = 60 * time.Minute
	}
	if cfg.AllDisconnectedTTL <= 0 {
		cfg.AllDisconnectedTTL = 15 * time.Minute
	}
	chatCD := cfg.ChatCooldown
	if chatCD == 0 {
		chatCD = 2 * time.Second
	} else if chatCD < 0 {
		chatCD = 0
	}
	createCD := cfg.CreateRoomCooldown
	if createCD == 0 {
		createCD = 3 * time.Second
	} else if createCD < 0 {
		createCD = 0
	}
	var seedCopy *uint32
	if cfg.FixedSeed != nil {
		v := *cfg.FixedSeed
		seedCopy = &v
	}
	return &Hub{
		rooms:              make(map[string]*roomState, 64),
		playersByID:        make(map[string]*playerRecord, 128),
		senderToPlayer:     make(map[ClientSender]*playerRecord, 128),
		allSenders:         make(map[ClientSender]struct{}, 256),
		lobbySubscribers:   make(map[ClientSender]struct{}, 128),
		matchQueue:         make([]*matchQueueEntry, 0, 16),
		chatHistory:        make([]protocol.LobbyChatMessage, 0, maxLobbyChatHistory),
		lastChatAt:         make(map[ClientSender]time.Time, 128),
		lastCreateAt:       make(map[ClientSender]time.Time, 128),
		maxRooms:           cfg.MaxRooms,
		idleRoomTTL:        cfg.IdleRoomTTL,
		allDisconnectedTTL: cfg.AllDisconnectedTTL,
		chatCooldown:       chatCD,
		createCooldown:     createCD,
		fixedSeed:          seedCopy,
		logger:             cfg.Logger,
		nowFunc:            time.Now,
	}
}

func (h *Hub) logf(format string, args ...any) {
	if h.logger != nil {
		h.logger.Printf(format, args...)
	}
}

// RegisterConnection 登记新建立的客户端连接，用于精确统计全服实时在线人数
func (h *Hub) RegisterConnection(sender ClientSender) {
	if sender == nil {
		return
	}
	h.mu.Lock()
	h.allSenders[sender] = struct{}{}
	out := h.collectLobbyBroadcastLocked()
	h.mu.Unlock()
	dispatchDeliveries(out)
}

// Stats 返回当前活跃房间与在线玩家统计快照
func (h *Hub) Stats() Stats {
	h.mu.Lock()
	defer h.mu.Unlock()
	st := Stats{
		RoomsTotal:        len(h.rooms),
		OnlineConnections: h.onlineCountLocked(),
		LobbySubscribers:  len(h.lobbySubscribers),
		MatchmakingQueued: len(h.matchQueue),
		ConnectedPlayers:  len(h.senderToPlayer),
		RegisteredPlayers: len(h.playersByID),
	}
	for _, r := range h.rooms {
		switch r.status {
		case protocol.RoomStatusLobby:
			st.RoomsLobby++
		case protocol.RoomStatusDeploying:
			st.RoomsDeploying++
		case protocol.RoomStatusPlaying:
			st.RoomsPlaying++
		}
	}
	return st
}

// dispatchDeliveries 在无锁状态下向各目标连接发送排队消息
func dispatchDeliveries(list []delivery) {
	for _, d := range list {
		if d.sender == nil {
			continue
		}
		_ = d.sender.SendJSON(d.msg)
	}
}

func (h *Hub) nextSequentialID(prefix string) string {
	h.idCounter++
	var rnd [4]byte
	_, _ = rand.Read(rnd[:])
	return fmt.Sprintf("%s_%d_%s", prefix, h.idCounter, hex.EncodeToString(rnd[:]))
}

func generateSecureToken() string {
	var buf [16]byte
	if _, err := rand.Read(buf[:]); err != nil {
		return fmt.Sprintf("tok_%d", time.Now().UnixNano())
	}
	return "tok_" + hex.EncodeToString(buf[:])
}

func (h *Hub) generateRoomCodeLocked() (string, error) {
	for i := 0; i < 64; i++ {
		var buf [4]byte
		if _, err := rand.Read(buf[:]); err != nil {
			return "", err
		}
		n := binary.BigEndian.Uint32(buf[:])%900000 + 100000
		code := fmt.Sprintf("%06d", n)
		if _, exists := h.rooms[code]; !exists {
			return code, nil
		}
	}
	return "", fmt.Errorf("无法分配空闲 6 位房间号")
}

func (h *Hub) nextMatchSeedLocked() uint32 {
	if h.fixedSeed != nil {
		s := *h.fixedSeed
		*h.fixedSeed = s + 17
		return s
	}
	var buf [4]byte
	if _, err := rand.Read(buf[:]); err != nil {
		return uint32(h.nowFunc().UnixNano())
	}
	return binary.BigEndian.Uint32(buf[:])
}

func sanitizeNickname(raw, fallback string) string {
	return sanitizeLineText(raw, fallback, 16)
}

func (h *Hub) collectRoomBroadcastLocked(room *roomState, msg any) []delivery {
	out := make([]delivery, 0, 2)
	for _, side := range []protocol.SideID{protocol.SideLeft, protocol.SideRight} {
		slot := room.slots[side]
		if slot == nil {
			continue
		}
		if rec := h.playersByID[slot.PlayerID]; rec != nil && rec.sender != nil {
			out = append(out, delivery{sender: rec.sender, msg: msg})
		}
	}
	return out
}

func (h *Hub) startDeploymentLocked(room *roomState, now time.Time) []delivery {
	left := room.slots[protocol.SideLeft]
	right := room.slots[protocol.SideRight]
	if left == nil || right == nil {
		return nil
	}
	left.DeploymentLocked = false
	right.DeploymentLocked = false
	draft := &protocol.OnlineDeploymentDraft{
		RoomCode:      room.roomCode,
		BalancePreset: room.balancePreset,
		Left: protocol.DeploymentDraftSide{
			Faction:  left.Faction,
			Lineup:   left.Lineup,
			Nickname: left.Nickname,
		},
		Right: protocol.DeploymentDraftSide{
			Faction:  right.Faction,
			Lineup:   right.Lineup,
			Nickname: right.Nickname,
		},
	}
	room.status = protocol.RoomStatusDeploying
	room.deploymentDraft = draft
	room.deploymentSubmissions = make(map[protocol.SideID]*deploymentSubmission, 2)
	room.matchConfig = nil
	room.history = room.history[:0]
	room.hashesBySeq = make(map[int]map[protocol.SideID]string)
	room.rematchVotes = make(map[protocol.SideID]bool, 2)
	room.touch(now)

	h.logf("房间 %s 进入战前战术布阵阶段（阵营A=%s/%s vs 阵营B=%s/%s）",
		room.roomCode, left.Faction, left.Lineup, right.Faction, right.Lineup)

	out := h.collectRoomBroadcastLocked(room, protocol.DeploymentStartedMsg{
		Type:  "deployment_started",
		Room:  room.snapshot(),
		Draft: *cloneDraft(draft),
	})
	if room.isPublic {
		out = append(out, h.collectLobbyBroadcastLocked()...)
	}
	return out
}

func (h *Hub) startMatchLocked(room *roomState, now time.Time) []delivery {
	left := room.slots[protocol.SideLeft]
	right := room.slots[protocol.SideRight]
	if left == nil || right == nil {
		return nil
	}
	leftSub := room.deploymentSubmissions[protocol.SideLeft]
	rightSub := room.deploymentSubmissions[protocol.SideRight]

	leftHero := left.HeroBuild.Clone()
	if leftSub != nil && leftSub.heroBuild != nil {
		leftHero = leftSub.heroBuild.Clone()
	}
	rightHero := right.HeroBuild.Clone()
	if rightSub != nil && rightSub.heroBuild != nil {
		rightHero = rightSub.heroBuild.Clone()
	}

	var leftPlacements, rightPlacements []protocol.DeploymentPlacement
	if leftSub != nil {
		leftPlacements = clonePlacements(leftSub.placements)
	}
	if rightSub != nil {
		rightPlacements = clonePlacements(rightSub.placements)
	}

	cfg := &protocol.OnlineMatchConfig{
		RoomCode:      room.roomCode,
		MatchID:       h.nextSequentialID("match"),
		Seed:          h.nextMatchSeedLocked(),
		BalancePreset: room.balancePreset,
		Left: protocol.MatchSideConfig{
			Faction:    left.Faction,
			Lineup:     left.Lineup,
			Placements: leftPlacements,
			HeroBuild:  leftHero,
		},
		Right: protocol.MatchSideConfig{
			Faction:    right.Faction,
			Lineup:     right.Lineup,
			Placements: rightPlacements,
			HeroBuild:  rightHero,
		},
	}

	left.DeploymentLocked = false
	right.DeploymentLocked = false
	room.status = protocol.RoomStatusPlaying
	room.deploymentDraft = nil
	room.deploymentSubmissions = make(map[protocol.SideID]*deploymentSubmission, 2)
	room.matchConfig = cfg
	room.history = make([]protocol.SequencedCommand, 0, 64)
	room.hashesBySeq = make(map[int]map[protocol.SideID]string)
	room.rematchVotes = make(map[protocol.SideID]bool, 2)
	room.touch(now)

	h.logf("房间 %s 双方布阵锁定完毕，正式开战（matchId=%s seed=%d）", room.roomCode, cfg.MatchID, cfg.Seed)

	out := h.collectRoomBroadcastLocked(room, protocol.MatchStartedMsg{
		Type:        "match_started",
		Room:        room.snapshot(),
		MatchConfig: *cloneMatchConfig(cfg),
	})
	if room.isPublic {
		out = append(out, h.collectLobbyBroadcastLocked()...)
	}
	return out
}

// detachPlayerFromCurrentRoomLocked 将连接当前所在的旧房间席位安全剥离（用于切换建房/主动退房）
func (h *Hub) detachPlayerFromCurrentRoomLocked(sender ClientSender, now time.Time) []delivery {
	rec, ok := h.senderToPlayer[sender]
	if !ok {
		return nil
	}
	delete(h.senderToPlayer, sender)
	delete(h.playersByID, rec.playerID)

	room, exists := h.rooms[rec.roomCode]
	if !exists {
		return nil
	}
	if slot := room.slots[rec.side]; slot != nil && slot.PlayerID == rec.playerID {
		room.slots[rec.side] = nil
	}

	left := room.slots[protocol.SideLeft]
	right := room.slots[protocol.SideRight]
	if left == nil && right == nil {
		isPub := room.isPublic
		delete(h.rooms, room.roomCode)
		h.logf("房间 %s 已清空并销毁", room.roomCode)
		if isPub {
			return h.collectLobbyBroadcastLocked()
		}
		return nil
	}

	remaining := left
	if remaining == nil {
		remaining = right
	}
	if remaining != nil && room.hostPlayerID == rec.playerID {
		room.hostPlayerID = remaining.PlayerID
	}
	if (room.status == protocol.RoomStatusLobby || room.status == protocol.RoomStatusDeploying) && remaining != nil {
		room.status = protocol.RoomStatusLobby
		room.deploymentDraft = nil
		room.deploymentSubmissions = make(map[protocol.SideID]*deploymentSubmission, 2)
		remaining.Ready = false
		remaining.DeploymentLocked = false
	}
	room.touch(now)

	out := h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
		Type: "room_updated",
		Room: room.snapshot(),
	})
	if room.isPublic {
		out = append(out, h.collectLobbyBroadcastLocked()...)
	}
	return out
}

// HandleDisconnect 处理客户端网络意外断开（注销大厅/队列状态，保留房间席位与重连凭据并通知对手）
func (h *Hub) HandleDisconnect(sender ClientSender) {
	h.mu.Lock()
	now := h.nowFunc()
	_, wasTracked := h.allSenders[sender]
	delete(h.allSenders, sender)
	delete(h.lobbySubscribers, sender)
	delete(h.lastChatAt, sender)
	delete(h.lastCreateAt, sender)
	removedFromQueue := h.removeFromMatchQueueLocked(sender)

	var out []delivery
	needLobbyBroadcast := wasTracked || removedFromQueue

	if rec, ok := h.senderToPlayer[sender]; ok {
		delete(h.senderToPlayer, sender)
		if rec.sender == sender {
			rec.sender = nil
		}
		if room, exists := h.rooms[rec.roomCode]; exists {
			if slot := room.slots[rec.side]; slot != nil && slot.PlayerID == rec.playerID {
				slot.Connected = false
				room.touch(now)
				out = append(out, h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
					Type: "room_updated",
					Room: room.snapshot(),
				})...)
				if room.isPublic {
					needLobbyBroadcast = true
				}
				h.logf("房间 %s 玩家 %s（%s）连接中断，已保留重连席位", room.roomCode, slot.Nickname, rec.side)
			}
		}
	}
	if needLobbyBroadcast {
		out = append(out, h.collectLobbyBroadcastLocked()...)
	}
	h.mu.Unlock()
	dispatchDeliveries(out)
}

// HandleMessage 处理单条来自客户端的原始 JSON 报文
func (h *Hub) HandleMessage(sender ClientSender, raw []byte) {
	var env protocol.ClientEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		_ = sender.SendJSON(protocol.ErrorMsg{
			Type:    "error",
			Code:    "BAD_JSON",
			Message: "报文 JSON 解析失败",
		})
		return
	}

	if env.Type == "ping" {
		_ = sender.SendJSON(protocol.PongMsg{
			Type:     "pong",
			Ts:       env.Ts,
			ServerTs: h.nowFunc().UnixMilli(),
		})
		return
	}

	h.mu.Lock()
	var toClose ClientSender
	out := h.handleEnvelopeLocked(sender, &env, &toClose)
	h.mu.Unlock()
	if toClose != nil {
		toClose.Close()
	}
	dispatchDeliveries(out)
}

func (h *Hub) handleEnvelopeLocked(sender ClientSender, env *protocol.ClientEnvelope, toClose *ClientSender) []delivery {
	now := h.nowFunc()

	switch env.Type {
	case "subscribe_lobby":
		return h.handleSubscribeLobbyLocked(sender, env)

	case "unsubscribe_lobby":
		return h.handleUnsubscribeLobbyLocked(sender)

	case "join_matchmaking":
		return h.handleJoinMatchmakingLocked(sender, env, now)

	case "cancel_matchmaking":
		return h.handleCancelMatchmakingLocked(sender)

	case "lobby_chat":
		return h.handleLobbyChatLocked(sender, env, now)

	case "create_room":
		if env.ProtocolVersion != protocol.ProtocolVersion {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "PROTOCOL_MISMATCH",
				Message: "客户端协议版本与服务端不一致",
			}}}
		}
		if !env.Faction.IsValid() || !env.Lineup.IsValid() {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "INVALID_SETUP",
				Message: "非法的阵营或兵营路线参数",
			}}}
		}
		balance := env.BalancePreset
		if balance == "" {
			balance = protocol.BalanceEquilibrisTuned
		}
		if !balance.IsValid() {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "INVALID_SETUP",
				Message: "非法的对局规则集参数",
			}}}
		}
		if len(h.rooms) >= h.maxRooms {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "SERVER_BUSY",
				Message: "当前服务器房间数已达上限，请稍后再试",
			}}}
		}
		if h.createCooldown > 0 {
			if last, ok := h.lastCreateAt[sender]; ok && now.Sub(last) < h.createCooldown {
				waitSec := int((h.createCooldown - now.Sub(last) + time.Second - 1) / time.Second)
				if waitSec < 1 {
					waitSec = 1
				}
				return []delivery{{sender: sender, msg: protocol.ErrorMsg{
					Type:    "error",
					Code:    "RATE_LIMITED",
					Message: fmt.Sprintf("创建房间过于频繁，请 %d 秒后再试", waitSec),
				}}}
			}
		}

		// 若该连接此前已在其他房间或匹配队列中，先安全清理旧状态
		h.allSenders[sender] = struct{}{}
		h.removeFromMatchQueueLocked(sender)
		delete(h.lobbySubscribers, sender)
		out := h.detachPlayerFromCurrentRoomLocked(sender, now)

		roomCode, err := h.generateRoomCodeLocked()
		if err != nil {
			out = append(out, delivery{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "SERVER_BUSY",
				Message: "创建房间号失败，请重试",
			}})
			return out
		}
		playerID := h.nextSequentialID("p")
		resumeToken := generateSecureToken()
		nickname := sanitizeNickname(env.Nickname, "阵营A玩家")
		isPublic := true
		if env.IsPublic != nil {
			isPublic = *env.IsPublic
		}
		roomName := sanitizeRoomName(env.RoomName, nickname)
		slot := &protocol.OnlinePlayerSlot{
			Side:      protocol.SideLeft,
			PlayerID:  playerID,
			Nickname:  nickname,
			Faction:   env.Faction,
			Lineup:    env.Lineup,
			Ready:     false,
			Connected: true,
		}
		room := newRoomState(roomCode, roomName, isPublic, balance, slot, now)
		rec := &playerRecord{
			playerID:    playerID,
			resumeToken: resumeToken,
			roomCode:    roomCode,
			side:        protocol.SideLeft,
			sender:      sender,
		}
		h.rooms[roomCode] = room
		h.playersByID[playerID] = rec
		h.senderToPlayer[sender] = rec
		h.lastCreateAt[sender] = now

		h.logf("创建联机房间 %s（房名=%q 公开=%v 房主=%s %s/%s 规则=%s）",
			roomCode, roomName, isPublic, slot.Nickname, slot.Faction, slot.Lineup, balance)

		out = append(out, delivery{sender: sender, msg: protocol.RoomJoinedMsg{
			Type:        "room_joined",
			PlayerID:    playerID,
			Side:        protocol.SideLeft,
			ResumeToken: resumeToken,
			Room:        room.snapshot(),
		}})
		if isPublic {
			out = append(out, h.collectLobbyBroadcastLocked()...)
		}
		return out

	case "join_room":
		if env.ProtocolVersion != protocol.ProtocolVersion {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "PROTOCOL_MISMATCH",
				Message: "客户端协议版本与服务端不一致",
			}}}
		}
		if !env.Faction.IsValid() || !env.Lineup.IsValid() {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "INVALID_SETUP",
				Message: "非法的阵营或兵营路线参数",
			}}}
		}
		code := strings.TrimSpace(env.RoomCode)
		room, exists := h.rooms[code]
		if !exists {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "ROOM_NOT_FOUND",
				Message: "未找到对应房间号，请检查后重试",
			}}}
		}
		var freeSide protocol.SideID
		if room.slots[protocol.SideLeft] == nil {
			freeSide = protocol.SideLeft
		} else if room.slots[protocol.SideRight] == nil {
			freeSide = protocol.SideRight
		}
		if freeSide == "" || room.status != protocol.RoomStatusLobby {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "ROOM_FULL",
				Message: "该房间已满员或对局已经开始",
			}}}
		}

		h.allSenders[sender] = struct{}{}
		h.removeFromMatchQueueLocked(sender)
		delete(h.lobbySubscribers, sender)
		out := h.detachPlayerFromCurrentRoomLocked(sender, now)

		fallbackName := "阵营B玩家"
		if freeSide == protocol.SideLeft {
			fallbackName = "阵营A玩家"
		}
		playerID := h.nextSequentialID("p")
		resumeToken := generateSecureToken()
		slot := &protocol.OnlinePlayerSlot{
			Side:      freeSide,
			PlayerID:  playerID,
			Nickname:  sanitizeNickname(env.Nickname, fallbackName),
			Faction:   env.Faction,
			Lineup:    env.Lineup,
			Ready:     false,
			Connected: true,
		}
		room.slots[freeSide] = slot
		room.touch(now)

		rec := &playerRecord{
			playerID:    playerID,
			resumeToken: resumeToken,
			roomCode:    room.roomCode,
			side:        freeSide,
			sender:      sender,
		}
		h.playersByID[playerID] = rec
		h.senderToPlayer[sender] = rec

		h.logf("玩家 %s 加入房间 %s（席位=%s %s/%s）", slot.Nickname, room.roomCode, freeSide, slot.Faction, slot.Lineup)

		snap := room.snapshot()
		out = append(out, delivery{sender: sender, msg: protocol.RoomJoinedMsg{
			Type:        "room_joined",
			PlayerID:    playerID,
			Side:        freeSide,
			ResumeToken: resumeToken,
			Room:        snap,
		}})
		out = append(out, h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
			Type: "room_updated",
			Room: snap,
		})...)
		if room.isPublic {
			out = append(out, h.collectLobbyBroadcastLocked()...)
		}
		return out

	case "reconnect_room":
		if env.ProtocolVersion != protocol.ProtocolVersion {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "PROTOCOL_MISMATCH",
				Message: "客户端协议版本与服务端不一致",
			}}}
		}
		code := strings.TrimSpace(env.RoomCode)
		room, roomOK := h.rooms[code]
		rec, recOK := h.playersByID[env.PlayerID]
		if !roomOK || !recOK || rec.roomCode != room.roomCode ||
			subtle.ConstantTimeCompare([]byte(rec.resumeToken), []byte(env.ResumeToken)) != 1 {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "RESUME_FAILED",
				Message: "断线重连凭据已失效或房间已关闭",
			}}}
		}

		// 若同一连接此前绑定了别的身份，先解绑
		if prev, exists := h.senderToPlayer[sender]; exists && prev != rec {
			delete(h.senderToPlayer, sender)
			if prev.sender == sender {
				prev.sender = nil
			}
		}
		// 若该玩家仍有旧连接句柄，将其解绑替换并在锁外主动关闭以防泄漏
		if rec.sender != nil && rec.sender != sender {
			*toClose = rec.sender
			delete(h.senderToPlayer, rec.sender)
		}
		rec.sender = sender
		h.senderToPlayer[sender] = rec

		if slot := room.slots[rec.side]; slot != nil {
			slot.Connected = true
		}
		room.touch(now)

		h.logf("玩家 %s（%s）成功断线重连至房间 %s（状态=%s 历史步数=%d）",
			rec.playerID, rec.side, room.roomCode, room.status, len(room.history))

		snap := room.snapshot()
		out := make([]delivery, 0, 4)
		out = append(out, delivery{sender: sender, msg: protocol.RoomJoinedMsg{
			Type:        "room_joined",
			PlayerID:    rec.playerID,
			Side:        rec.side,
			ResumeToken: rec.resumeToken,
			Room:        snap,
		}})
		if room.status == protocol.RoomStatusDeploying && room.deploymentDraft != nil {
			out = append(out, delivery{sender: sender, msg: protocol.DeploymentStartedMsg{
				Type:  "deployment_started",
				Room:  snap,
				Draft: *cloneDraft(room.deploymentDraft),
			}})
		} else if room.matchConfig != nil {
			out = append(out, delivery{sender: sender, msg: protocol.SyncSnapshotMsg{
				Type:        "sync_snapshot",
				Room:        snap,
				MatchConfig: *cloneMatchConfig(room.matchConfig),
				History:     cloneHistory(room.history),
			}})
		}
		out = append(out, h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
			Type: "room_updated",
			Room: snap,
		})...)
		return out
	}

	// 以下消息均要求当前连接已加入房间
	rec, ok := h.senderToPlayer[sender]
	if !ok {
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:        "error",
			Code:        "NOT_IN_ROOM",
			Message:     "尚未加入任何联机房间",
			ClientReqID: env.ClientReqID,
		}}}
	}
	room, exists := h.rooms[rec.roomCode]
	if !exists {
		delete(h.senderToPlayer, sender)
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:        "error",
			Code:        "ROOM_NOT_FOUND",
			Message:     "房间已不存在",
			ClientReqID: env.ClientReqID,
		}}}
	}

	switch env.Type {
	case "leave_room":
		return h.detachPlayerFromCurrentRoomLocked(sender, now)

	case "update_setup":
		if room.status != protocol.RoomStatusLobby && room.status != protocol.RoomStatusDeploying {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "INVALID_PHASE",
				Message: "正式开战后无法修改阵容配置",
			}}}
		}
		slot := room.slots[rec.side]
		if slot == nil {
			return nil
		}
		if env.Faction != "" {
			if !env.Faction.IsValid() {
				return []delivery{{sender: sender, msg: protocol.ErrorMsg{
					Type:    "error",
					Code:    "INVALID_SETUP",
					Message: "非法的阵营参数",
				}}}
			}
			slot.Faction = env.Faction
		}
		if env.Lineup != "" {
			if !env.Lineup.IsValid() {
				return []delivery{{sender: sender, msg: protocol.ErrorMsg{
					Type:    "error",
					Code:    "INVALID_SETUP",
					Message: "非法的兵营路线参数",
				}}}
			}
			slot.Lineup = env.Lineup
		}
		if env.HeroBuild != nil {
			if err := mapdata.ValidateHeroBuild(env.HeroBuild); err != nil {
				return []delivery{{sender: sender, msg: protocol.ErrorMsg{
					Type:    "error",
					Code:    "INVALID_SETUP",
					Message: fmt.Sprintf("英雄配点参数非法：%v", err),
				}}}
			}
			slot.HeroBuild = env.HeroBuild.Clone()
		}
		if env.BalancePreset != "" && room.hostPlayerID == rec.playerID {
			if !env.BalancePreset.IsValid() {
				return []delivery{{sender: sender, msg: protocol.ErrorMsg{
					Type:    "error",
					Code:    "INVALID_SETUP",
					Message: "非法的对局规则集参数",
				}}}
			}
			room.balancePreset = env.BalancePreset
		}

		if room.status == protocol.RoomStatusLobby {
			// 大厅内任意配置变动后重置该方准备态，确保对手看清配置再进入布阵
			slot.Ready = false
		} else if room.status == protocol.RoomStatusDeploying {
			// 战术布阵期开战前允许临时更换阵容：实时更新明牌草稿并解除双方锁定以防偷换阵容直接开战
			if room.deploymentDraft != nil {
				room.deploymentDraft.BalancePreset = room.balancePreset
				if left := room.slots[protocol.SideLeft]; left != nil {
					room.deploymentDraft.Left = protocol.DeploymentDraftSide{
						Faction:  left.Faction,
						Lineup:   left.Lineup,
						Nickname: left.Nickname,
					}
				}
				if right := room.slots[protocol.SideRight]; right != nil {
					room.deploymentDraft.Right = protocol.DeploymentDraftSide{
						Faction:  right.Faction,
						Lineup:   right.Lineup,
						Nickname: right.Nickname,
					}
				}
			}
			room.deploymentSubmissions = make(map[protocol.SideID]*deploymentSubmission, 2)
			for _, side := range []protocol.SideID{protocol.SideLeft, protocol.SideRight} {
				if s := room.slots[side]; s != nil {
					s.DeploymentLocked = false
				}
			}
			h.logf("房间 %s 布阵阶段玩家 %s（%s）更换阵容为 %s/%s（规则=%s），已解除双方锁阵",
				room.roomCode, slot.Nickname, rec.side, slot.Faction, slot.Lineup, room.balancePreset)
		}
		room.touch(now)
		out := h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
			Type: "room_updated",
			Room: room.snapshot(),
		})
		if room.isPublic {
			out = append(out, h.collectLobbyBroadcastLocked()...)
		}
		return out

	case "set_ready":
		if room.status != protocol.RoomStatusLobby || env.Ready == nil {
			return nil
		}
		slot := room.slots[rec.side]
		if slot == nil {
			return nil
		}
		slot.Ready = *env.Ready
		room.touch(now)
		out := h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
			Type: "room_updated",
			Room: room.snapshot(),
		})
		left := room.slots[protocol.SideLeft]
		right := room.slots[protocol.SideRight]
		if left != nil && right != nil && left.Ready && right.Ready {
			out = append(out, h.startDeploymentLocked(room, now)...)
		}
		return out

	case "submit_deployment":
		if room.status != protocol.RoomStatusDeploying || room.deploymentDraft == nil {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "INVALID_PHASE",
				Message: "当前房间未处于战术布阵阶段",
			}}}
		}
		slot := room.slots[rec.side]
		if slot == nil {
			return nil
		}
		if err := mapdata.ValidateDeployment(slot.Faction, slot.Lineup, rec.side, env.Placements); err != nil {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "INVALID_DEPLOYMENT",
				Message: fmt.Sprintf("布阵方案未通过校验：%v", err),
			}}}
		}
		if err := mapdata.ValidateHeroBuild(env.HeroBuild); err != nil {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "INVALID_DEPLOYMENT",
				Message: fmt.Sprintf("英雄配点未通过校验：%v", err),
			}}}
		}
		room.deploymentSubmissions[rec.side] = &deploymentSubmission{
			placements: clonePlacements(env.Placements),
			heroBuild:  env.HeroBuild.Clone(),
		}
		slot.DeploymentLocked = true
		room.touch(now)

		out := h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
			Type: "room_updated",
			Room: room.snapshot(),
		})
		if room.deploymentSubmissions[protocol.SideLeft] != nil && room.deploymentSubmissions[protocol.SideRight] != nil {
			out = append(out, h.startMatchLocked(room, now)...)
		}
		return out

	case "unlock_deployment":
		if room.status != protocol.RoomStatusDeploying {
			return nil
		}
		slot := room.slots[rec.side]
		if slot == nil {
			return nil
		}
		delete(room.deploymentSubmissions, rec.side)
		slot.DeploymentLocked = false
		room.touch(now)
		out := h.collectRoomBroadcastLocked(room, protocol.RoomUpdatedMsg{
			Type: "room_updated",
			Room: room.snapshot(),
		})
		if room.isPublic {
			out = append(out, h.collectLobbyBroadcastLocked()...)
		}
		return out

	case "submit_command":
		if room.status != protocol.RoomStatusPlaying || room.matchConfig == nil {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:        "error",
				Code:        "NOT_PLAYING",
				Message:     "当前房间未在对局中",
				ClientReqID: env.ClientReqID,
			}}}
		}
		nextSeq := len(room.history) + 1
		if env.ExpectedSeq != nextSeq {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:        "error",
				Code:        "SEQ_MISMATCH",
				Message:     fmt.Sprintf("指令序号不匹配（期望 #%d，收到 #%d），请同步最新战局", nextSeq, env.ExpectedSeq),
				ClientReqID: env.ClientReqID,
			}}}
		}
		if !validateCommandPayload(env.Command, rec.side) {
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:        "error",
				Code:        "INVALID_COMMAND",
				Message:     "战斗指令载荷格式或阵营归属无效",
				ClientReqID: env.ClientReqID,
			}}}
		}

		cmdCopy := make(json.RawMessage, len(env.Command))
		copy(cmdCopy, env.Command)
		entry := protocol.SequencedCommand{
			Seq:     nextSeq,
			Side:    rec.side,
			Command: cmdCopy,
		}
		room.history = append(room.history, entry)
		room.touch(now)

		out := make([]delivery, 0, 2)
		for _, side := range []protocol.SideID{protocol.SideLeft, protocol.SideRight} {
			slot := room.slots[side]
			if slot == nil {
				continue
			}
			target := h.playersByID[slot.PlayerID]
			if target == nil || target.sender == nil {
				continue
			}
			ackID := ""
			if side == rec.side {
				ackID = env.ClientReqID
			}
			entryCopy := protocol.SequencedCommand{
				Seq:     entry.Seq,
				Side:    entry.Side,
				Command: append(json.RawMessage(nil), entry.Command...),
			}
			out = append(out, delivery{
				sender: target.sender,
				msg: protocol.CommandBroadcastMsg{
					Type:        "command_broadcast",
					Entry:       entryCopy,
					ClientReqID: ackID,
				},
			})
		}
		return out

	case "sync_hash":
		if env.Seq < 0 || strings.TrimSpace(env.StateHash) == "" {
			return nil
		}
		bucket, ok := room.hashesBySeq[env.Seq]
		if !ok {
			bucket = make(map[protocol.SideID]string, 2)
			room.hashesBySeq[env.Seq] = bucket
		}
		bucket[rec.side] = env.StateHash
		room.touch(now)

		leftHash := bucket[protocol.SideLeft]
		rightHash := bucket[protocol.SideRight]
		if leftHash != "" && rightHash != "" && leftHash != rightHash {
			h.logf("警告：房间 %s 第 #%d 步检测到双端战局指纹不一致（阵营A=%s ≠ 阵营B=%s）",
				room.roomCode, env.Seq, leftHash, rightHash)
			out := make([]delivery, 0, 2)
			for _, side := range []protocol.SideID{protocol.SideLeft, protocol.SideRight} {
				slot := room.slots[side]
				if slot == nil {
					continue
				}
				target := h.playersByID[slot.PlayerID]
				if target == nil || target.sender == nil {
					continue
				}
				localH, peerH := leftHash, rightHash
				if side == protocol.SideRight {
					localH, peerH = rightHash, leftHash
				}
				out = append(out, delivery{
					sender: target.sender,
					msg: protocol.DesyncDetectedMsg{
						Type:      "desync_detected",
						Seq:       env.Seq,
						LocalHash: localH,
						PeerHash:  peerH,
					},
				})
			}
			return out
		}
		return nil

	case "request_sync":
		room.touch(now)
		snap := room.snapshot()
		if room.status == protocol.RoomStatusDeploying && room.deploymentDraft != nil {
			return []delivery{{sender: sender, msg: protocol.DeploymentStartedMsg{
				Type:  "deployment_started",
				Room:  snap,
				Draft: *cloneDraft(room.deploymentDraft),
			}}}
		}
		if room.matchConfig == nil {
			return []delivery{{sender: sender, msg: protocol.RoomUpdatedMsg{
				Type: "room_updated",
				Room: snap,
			}}}
		}
		return []delivery{{sender: sender, msg: protocol.SyncSnapshotMsg{
			Type:        "sync_snapshot",
			Room:        snap,
			MatchConfig: *cloneMatchConfig(room.matchConfig),
			History:     cloneHistory(room.history),
		}}}

	case "request_rematch":
		if room.slots[protocol.SideLeft] == nil || room.slots[protocol.SideRight] == nil {
			return nil
		}
		room.rematchVotes[rec.side] = true
		room.touch(now)
		out := h.collectRoomBroadcastLocked(room, protocol.RematchRequestedMsg{
			Type:   "rematch_requested",
			BySide: rec.side,
		})
		if room.rematchVotes[protocol.SideLeft] && room.rematchVotes[protocol.SideRight] {
			out = append(out, h.startDeploymentLocked(room, now)...)
		}
		return out

	default:
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:    "error",
			Code:    "UNKNOWN_MESSAGE",
			Message: fmt.Sprintf("不支持的消息类型：%s", env.Type),
		}}}
	}
}

// CleanupExpiredRooms 定时清理全掉线超时或长期闲置的废弃房间，防止内存持续增长
func (h *Hub) CleanupExpiredRooms() int {
	h.mu.Lock()
	now := h.nowFunc()
	removed := 0
	var toClose []ClientSender

	for code, room := range h.rooms {
		expiredDisconnected := room.allDisconnectedSince != nil && now.Sub(*room.allDisconnectedSince) >= h.allDisconnectedTTL
		expiredIdle := now.Sub(room.lastActiveAt) >= h.idleRoomTTL
		if !expiredDisconnected && !expiredIdle {
			continue
		}
		for _, side := range []protocol.SideID{protocol.SideLeft, protocol.SideRight} {
			slot := room.slots[side]
			if slot == nil {
				continue
			}
			if rec, ok := h.playersByID[slot.PlayerID]; ok {
				if rec.sender != nil {
					delete(h.senderToPlayer, rec.sender)
					toClose = append(toClose, rec.sender)
				}
				delete(h.playersByID, slot.PlayerID)
			}
		}
		delete(h.rooms, code)
		removed++
		h.logf("自动回收闲置/失联房间 %s", code)
	}
	var lobbyBroadcast []delivery
	if removed > 0 {
		lobbyBroadcast = h.collectLobbyBroadcastLocked()
	}
	h.mu.Unlock()

	for _, s := range toClose {
		s.Close()
	}
	dispatchDeliveries(lobbyBroadcast)
	return removed
}
