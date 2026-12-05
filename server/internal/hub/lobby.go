package hub

import (
	"fmt"
	"sort"
	"strings"
	"time"
	"unicode"

	"touhou-h4-server/internal/protocol"
)

const (
	maxLobbyRoomsReturned = 50
	maxLobbyChatHistory   = 20
	maxRoomNameRunes      = 24
	maxChatTextRunes      = 100
)

// matchQueueEntry 一键快速匹配队列中的单名等候棋手
type matchQueueEntry struct {
	sender        ClientSender
	nickname      string
	faction       protocol.FactionID
	lineup        protocol.LineupVariant
	balancePreset protocol.BalancePreset
	enqueuedAt    time.Time
}

// sanitizeLineText 清洗单行用户文本（过滤换行与不可见控制字符、合并多余空白并限制最大字符数）
func sanitizeLineText(raw, fallback string, maxRunes int) string {
	var b strings.Builder
	b.Grow(len(raw))
	lastSpace := false
	for _, r := range strings.TrimSpace(raw) {
		if r == '\r' || r == '\n' || r == '\t' {
			r = ' '
		}
		if unicode.IsControl(r) {
			continue
		}
		if unicode.IsSpace(r) {
			if lastSpace {
				continue
			}
			lastSpace = true
			b.WriteRune(' ')
			continue
		}
		lastSpace = false
		b.WriteRune(r)
	}
	cleaned := strings.TrimSpace(b.String())
	if cleaned == "" {
		return fallback
	}
	runes := []rune(cleaned)
	if len(runes) > maxRunes {
		runes = runes[:maxRunes]
	}
	return string(runes)
}

func sanitizeRoomName(raw, hostNickname string) string {
	return sanitizeLineText(raw, hostNickname+"的对弈间", maxRoomNameRunes)
}

// onlineCountLocked 统计当前真实在线客户端总数
func (h *Hub) onlineCountLocked() int {
	n := len(h.allSenders)
	fallback := len(h.lobbySubscribers) + len(h.senderToPlayer)
	if fallback > n {
		return fallback
	}
	return n
}

// buildLobbySnapshotLocked 生成当前全服大厅状态快照（可选附带最近公屏聊天记录）
func (h *Hub) buildLobbySnapshotLocked(includeChat bool) protocol.LobbySnapshot {
	rooms := make([]protocol.LobbyRoomSummary, 0, len(h.rooms))
	for _, r := range h.rooms {
		if !r.isPublic {
			continue
		}
		// 若房间内全员已掉线则不在公开大厅展示，防止误入僵尸房
		if !r.hasConnectedPlayer() {
			continue
		}
		rooms = append(rooms, r.toLobbySummary())
	}

	// 排序策略：有空位的等待中房间排最前，其次为对局中房间，同类按创建时间新到旧排序
	sort.Slice(rooms, func(i, j int) bool {
		aOpen := rooms[i].Status == protocol.RoomStatusLobby && rooms[i].PlayerCount < rooms[i].MaxPlayers
		bOpen := rooms[j].Status == protocol.RoomStatusLobby && rooms[j].PlayerCount < rooms[j].MaxPlayers
		if aOpen != bOpen {
			return aOpen
		}
		if rooms[i].CreatedAtMs != rooms[j].CreatedAtMs {
			return rooms[i].CreatedAtMs > rooms[j].CreatedAtMs
		}
		return rooms[i].RoomCode < rooms[j].RoomCode
	})
	if len(rooms) > maxLobbyRoomsReturned {
		rooms = rooms[:maxLobbyRoomsReturned]
	}

	snap := protocol.LobbySnapshot{
		OnlineCount: h.onlineCountLocked(),
		QueueCount:  len(h.matchQueue),
		Rooms:       rooms,
	}
	if includeChat && len(h.chatHistory) > 0 {
		chatCopy := make([]protocol.LobbyChatMessage, len(h.chatHistory))
		copy(chatCopy, h.chatHistory)
		snap.RecentChat = chatCopy
	}
	return snap
}

// collectLobbyBroadcastLocked 收集发往全部大厅订阅者的实时状态更新
func (h *Hub) collectLobbyBroadcastLocked() []delivery {
	if len(h.lobbySubscribers) == 0 {
		return nil
	}
	snap := h.buildLobbySnapshotLocked(false)
	msg := protocol.LobbySnapshotMsg{
		Type:  "lobby_snapshot",
		Lobby: snap,
	}
	out := make([]delivery, 0, len(h.lobbySubscribers))
	for sub := range h.lobbySubscribers {
		out = append(out, delivery{sender: sub, msg: msg})
	}
	return out
}

// removeFromMatchQueueLocked 将指定连接从快速匹配队列安全移除
func (h *Hub) removeFromMatchQueueLocked(sender ClientSender) bool {
	for idx, entry := range h.matchQueue {
		if entry.sender == sender {
			h.matchQueue = append(h.matchQueue[:idx], h.matchQueue[idx+1:]...)
			return true
		}
	}
	return false
}

// handleSubscribeLobbyLocked 订阅官方联机大厅（立即推送房间列表 + 最近公屏聊天）
func (h *Hub) handleSubscribeLobbyLocked(sender ClientSender, env *protocol.ClientEnvelope) []delivery {
	if env.ProtocolVersion != 0 && env.ProtocolVersion != protocol.ProtocolVersion {
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:    "error",
			Code:    "PROTOCOL_MISMATCH",
			Message: "客户端协议版本与服务端不一致",
		}}}
	}
	h.allSenders[sender] = struct{}{}
	_, existed := h.lobbySubscribers[sender]
	h.lobbySubscribers[sender] = struct{}{}

	out := make([]delivery, 0, len(h.lobbySubscribers)+1)
	// 新订阅者收到含最近公屏记录的完整快照
	out = append(out, delivery{
		sender: sender,
		msg: protocol.LobbySnapshotMsg{
			Type:  "lobby_snapshot",
			Lobby: h.buildLobbySnapshotLocked(true),
		},
	})
	// 若人数发生变化，通知其他大厅订阅者刷新在线数
	if !existed && len(h.lobbySubscribers) > 1 {
		snap := h.buildLobbySnapshotLocked(false)
		msg := protocol.LobbySnapshotMsg{Type: "lobby_snapshot", Lobby: snap}
		for sub := range h.lobbySubscribers {
			if sub == sender {
				continue
			}
			out = append(out, delivery{sender: sub, msg: msg})
		}
	}
	return out
}

// handleUnsubscribeLobbyLocked 退订大厅并退出快速匹配队列
func (h *Hub) handleUnsubscribeLobbyLocked(sender ClientSender) []delivery {
	delete(h.lobbySubscribers, sender)
	removed := h.removeFromMatchQueueLocked(sender)
	if removed {
		return h.collectLobbyBroadcastLocked()
	}
	return nil
}

// handleJoinMatchmakingLocked 一键快速匹配：按规则集撮合两名在线玩家并自动建房入座
func (h *Hub) handleJoinMatchmakingLocked(sender ClientSender, env *protocol.ClientEnvelope, now time.Time) []delivery {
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
	if _, inRoom := h.senderToPlayer[sender]; inRoom {
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:    "error",
			Code:    "ALREADY_IN_ROOM",
			Message: "当前已在联机房间内，请先离开房间再发起快速匹配",
		}}}
	}

	h.allSenders[sender] = struct{}{}
	h.lobbySubscribers[sender] = struct{}{}
	// 若重复点击匹配，先移除旧排队项以刷新阵营与规则集
	h.removeFromMatchQueueLocked(sender)

	entry := &matchQueueEntry{
		sender:        sender,
		nickname:      sanitizeNickname(env.Nickname, "幻想乡棋手"),
		faction:       env.Faction,
		lineup:        env.Lineup,
		balancePreset: balance,
		enqueuedAt:    now,
	}

	// 查找同规则集且仍在连接的匹配对手
	peerIdx := -1
	for idx, cand := range h.matchQueue {
		if cand.sender == sender {
			continue
		}
		if _, inRoom := h.senderToPlayer[cand.sender]; inRoom {
			continue
		}
		if cand.balancePreset == balance {
			peerIdx = idx
			break
		}
	}

	// 暂无同规则集对手：加入队列等待
	if peerIdx < 0 {
		h.matchQueue = append(h.matchQueue, entry)
		out := []delivery{{
			sender: sender,
			msg: protocol.MatchmakingStatusMsg{
				Type:          "matchmaking_status",
				Queued:        true,
				BalancePreset: balance,
				QueueCount:    len(h.matchQueue),
			},
		}}
		out = append(out, h.collectLobbyBroadcastLocked()...)
		return out
	}

	// 撮合成功：移除匹配对手并自动建房入座
	if len(h.rooms) >= h.maxRooms {
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:    "error",
			Code:    "SERVER_BUSY",
			Message: "当前服务器房间数已达上限，请稍后再试",
		}}}
	}
	peer := h.matchQueue[peerIdx]
	h.matchQueue = append(h.matchQueue[:peerIdx], h.matchQueue[peerIdx+1:]...)

	roomCode, err := h.generateRoomCodeLocked()
	if err != nil {
		// 回滚对手回队列
		h.matchQueue = append(h.matchQueue, peer)
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:    "error",
			Code:    "SERVER_BUSY",
			Message: "分配匹配房间号失败，请重试",
		}}}
	}

	playerLeftID := h.nextSequentialID("p")
	tokenLeft := generateSecureToken()
	slotLeft := &protocol.OnlinePlayerSlot{
		Side:      protocol.SideLeft,
		PlayerID:  playerLeftID,
		Nickname:  peer.nickname,
		Faction:   peer.faction,
		Lineup:    peer.lineup,
		Ready:     false,
		Connected: true,
	}
	playerRightID := h.nextSequentialID("p")
	tokenRight := generateSecureToken()
	slotRight := &protocol.OnlinePlayerSlot{
		Side:      protocol.SideRight,
		PlayerID:  playerRightID,
		Nickname:  entry.nickname,
		Faction:   entry.faction,
		Lineup:    entry.lineup,
		Ready:     false,
		Connected: true,
	}

	room := newRoomState(roomCode, "快速匹配对弈间", false, balance, slotLeft, now)
	room.slots[protocol.SideRight] = slotRight
	room.touch(now)

	recLeft := &playerRecord{
		playerID:    playerLeftID,
		resumeToken: tokenLeft,
		roomCode:    roomCode,
		side:        protocol.SideLeft,
		sender:      peer.sender,
	}
	recRight := &playerRecord{
		playerID:    playerRightID,
		resumeToken: tokenRight,
		roomCode:    roomCode,
		side:        protocol.SideRight,
		sender:      entry.sender,
	}

	h.rooms[roomCode] = room
	h.playersByID[playerLeftID] = recLeft
	h.playersByID[playerRightID] = recRight
	h.senderToPlayer[peer.sender] = recLeft
	h.senderToPlayer[entry.sender] = recRight
	delete(h.lobbySubscribers, peer.sender)
	delete(h.lobbySubscribers, entry.sender)

	h.logf("快速匹配成功：房间 %s（阵营A=%s vs 阵营B=%s 规则=%s）",
		roomCode, slotLeft.Nickname, slotRight.Nickname, balance)

	snap := room.snapshot()
	queueLeft := len(h.matchQueue)
	out := []delivery{
		{
			sender: peer.sender,
			msg: protocol.MatchmakingStatusMsg{
				Type:            "matchmaking_status",
				Queued:          false,
				BalancePreset:   balance,
				QueueCount:      queueLeft,
				MatchedRoomCode: roomCode,
			},
		},
		{
			sender: entry.sender,
			msg: protocol.MatchmakingStatusMsg{
				Type:            "matchmaking_status",
				Queued:          false,
				BalancePreset:   balance,
				QueueCount:      queueLeft,
				MatchedRoomCode: roomCode,
			},
		},
		{
			sender: peer.sender,
			msg: protocol.RoomJoinedMsg{
				Type:        "room_joined",
				PlayerID:    playerLeftID,
				Side:        protocol.SideLeft,
				ResumeToken: tokenLeft,
				Room:        snap,
			},
		},
		{
			sender: entry.sender,
			msg: protocol.RoomJoinedMsg{
				Type:        "room_joined",
				PlayerID:    playerRightID,
				Side:        protocol.SideRight,
				ResumeToken: tokenRight,
				Room:        snap,
			},
		},
	}
	out = append(out, h.collectLobbyBroadcastLocked()...)
	return out
}

// handleCancelMatchmakingLocked 取消快速匹配排队
func (h *Hub) handleCancelMatchmakingLocked(sender ClientSender) []delivery {
	h.removeFromMatchQueueLocked(sender)
	out := []delivery{{
		sender: sender,
		msg: protocol.MatchmakingStatusMsg{
			Type:       "matchmaking_status",
			Queued:     false,
			QueueCount: len(h.matchQueue),
		},
	}}
	out = append(out, h.collectLobbyBroadcastLocked()...)
	return out
}

// handleLobbyChatLocked 处理大厅公屏约战发言（含冷却限流与文本清洗）
func (h *Hub) handleLobbyChatLocked(sender ClientSender, env *protocol.ClientEnvelope, now time.Time) []delivery {
	if h.chatCooldown > 0 {
		if last, ok := h.lastChatAt[sender]; ok && now.Sub(last) < h.chatCooldown {
			waitSec := int((h.chatCooldown - now.Sub(last) + time.Second - 1) / time.Second)
			if waitSec < 1 {
				waitSec = 1
			}
			return []delivery{{sender: sender, msg: protocol.ErrorMsg{
				Type:    "error",
				Code:    "RATE_LIMITED",
				Message: fmt.Sprintf("公屏发言过快，请 %d 秒后再试", waitSec),
			}}}
		}
	}

	text := sanitizeLineText(env.Text, "", maxChatTextRunes)
	if text == "" {
		return []delivery{{sender: sender, msg: protocol.ErrorMsg{
			Type:    "error",
			Code:    "EMPTY_CHAT",
			Message: "发言内容不能为空",
		}}}
	}

	h.allSenders[sender] = struct{}{}
	h.lobbySubscribers[sender] = struct{}{}
	h.lastChatAt[sender] = now

	msg := protocol.LobbyChatMessage{
		ID:       h.nextSequentialID("chat"),
		Nickname: sanitizeNickname(env.Nickname, "幻想乡棋手"),
		Text:     text,
		Ts:       now.UnixMilli(),
	}
	h.chatHistory = append(h.chatHistory, msg)
	if len(h.chatHistory) > maxLobbyChatHistory {
		h.chatHistory = h.chatHistory[len(h.chatHistory)-maxLobbyChatHistory:]
	}

	wire := protocol.LobbyChatMessageMsg{
		Type:    "lobby_chat_message",
		Message: msg,
	}
	out := make([]delivery, 0, len(h.lobbySubscribers))
	for sub := range h.lobbySubscribers {
		out = append(out, delivery{sender: sub, msg: wire})
	}
	return out
}
