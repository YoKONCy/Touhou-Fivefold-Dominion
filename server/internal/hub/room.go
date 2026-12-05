// Package hub 实现联机房间管理、暗摆位布阵、权威定序广播与断线重连核心引擎。
package hub

import (
	"encoding/json"
	"time"

	"touhou-h4-server/internal/protocol"
)

// ClientSender 抽象单条客户端下行发送通道，解耦核心房间逻辑与底层 WebSocket 传输
type ClientSender interface {
	SendJSON(msg any) error
	Close()
}

// delivery 表示一次待投递的单播消息，在释放房间锁后执行网络写入以杜绝回调死锁
type delivery struct {
	sender ClientSender
	msg    any
}

// playerRecord 服务端登记的玩家身份与断线重连凭据
type playerRecord struct {
	playerID    string
	resumeToken string
	roomCode    string
	side        protocol.SideID
	sender      ClientSender
}

// deploymentSubmission 单侧在布阵阶段秘密提交的站位与英雄配点（开战前绝不向对手广播）
type deploymentSubmission struct {
	placements []protocol.DeploymentPlacement
	heroBuild  *protocol.HeroBuildSnapshot
}

// roomState 单个联机房间的完整内存权威状态
type roomState struct {
	roomCode              string
	roomName              string
	isPublic              bool
	status                protocol.RoomStatus
	balancePreset         protocol.BalancePreset
	hostPlayerID          string
	slots                 map[protocol.SideID]*protocol.OnlinePlayerSlot
	deploymentDraft       *protocol.OnlineDeploymentDraft
	deploymentSubmissions map[protocol.SideID]*deploymentSubmission
	matchConfig           *protocol.OnlineMatchConfig
	history               []protocol.SequencedCommand
	hashesBySeq           map[int]map[protocol.SideID]string
	rematchVotes          map[protocol.SideID]bool
	createdAt             time.Time
	lastActiveAt          time.Time
	allDisconnectedSince  *time.Time
}

func newRoomState(
	roomCode string,
	roomName string,
	isPublic bool,
	balance protocol.BalancePreset,
	host *protocol.OnlinePlayerSlot,
	now time.Time,
) *roomState {
	return &roomState{
		roomCode:      roomCode,
		roomName:      roomName,
		isPublic:      isPublic,
		status:        protocol.RoomStatusLobby,
		balancePreset: balance,
		hostPlayerID:  host.PlayerID,
		slots: map[protocol.SideID]*protocol.OnlinePlayerSlot{
			protocol.SideLeft:  host,
			protocol.SideRight: nil,
		},
		deploymentSubmissions: make(map[protocol.SideID]*deploymentSubmission, 2),
		history:               make([]protocol.SequencedCommand, 0, 64),
		hashesBySeq:           make(map[int]map[protocol.SideID]string),
		rematchVotes:          make(map[protocol.SideID]bool, 2),
		createdAt:             now,
		lastActiveAt:          now,
	}
}

// cloneSlot 深拷贝单个席位快照，避免并发 JSON 序列化期间发生读写竞争
func cloneSlot(s *protocol.OnlinePlayerSlot) *protocol.OnlinePlayerSlot {
	if s == nil {
		return nil
	}
	cp := *s
	cp.HeroBuild = s.HeroBuild.Clone()
	return &cp
}

// cloneDraft 深拷贝布阵草稿快照
func cloneDraft(d *protocol.OnlineDeploymentDraft) *protocol.OnlineDeploymentDraft {
	if d == nil {
		return nil
	}
	cp := *d
	return &cp
}

// clonePlacements 深拷贝自定义布阵坐标切片
func clonePlacements(src []protocol.DeploymentPlacement) []protocol.DeploymentPlacement {
	if len(src) == 0 {
		return nil
	}
	out := make([]protocol.DeploymentPlacement, len(src))
	copy(out, src)
	return out
}

// cloneMatchConfig 深拷贝权威开局配置
func cloneMatchConfig(cfg *protocol.OnlineMatchConfig) *protocol.OnlineMatchConfig {
	if cfg == nil {
		return nil
	}
	cp := *cfg
	cp.Left.Placements = clonePlacements(cfg.Left.Placements)
	cp.Left.HeroBuild = cfg.Left.HeroBuild.Clone()
	cp.Right.Placements = clonePlacements(cfg.Right.Placements)
	cp.Right.HeroBuild = cfg.Right.HeroBuild.Clone()
	return &cp
}

// cloneHistory 深拷贝历史指令列表（保证空历史序列化为 JSON [] 而非 null）
func cloneHistory(src []protocol.SequencedCommand) []protocol.SequencedCommand {
	out := make([]protocol.SequencedCommand, len(src))
	for i, entry := range src {
		raw := make(json.RawMessage, len(entry.Command))
		copy(raw, entry.Command)
		out[i] = protocol.SequencedCommand{
			Seq:     entry.Seq,
			Side:    entry.Side,
			Command: raw,
		}
	}
	return out
}

// snapshot 生成当前房间的只读深拷贝快照（用于下发 room_joined / room_updated 等消息）
func (r *roomState) snapshot() protocol.OnlineRoomSnapshot {
	return protocol.OnlineRoomSnapshot{
		RoomCode:        r.roomCode,
		RoomName:        r.roomName,
		IsPublic:        r.isPublic,
		Status:          r.status,
		BalancePreset:   r.balancePreset,
		HostPlayerID:    r.hostPlayerID,
		Slots:           protocol.RoomSlots{Left: cloneSlot(r.slots[protocol.SideLeft]), Right: cloneSlot(r.slots[protocol.SideRight])},
		DeploymentDraft: cloneDraft(r.deploymentDraft),
		MatchConfig:     cloneMatchConfig(r.matchConfig),
		LastSeq:         len(r.history),
	}
}

// toLobbySummary 生成展示在联机大厅列表中的精简公开房间摘要
func (r *roomState) toLobbySummary() protocol.LobbyRoomSummary {
	playerCount := 0
	var hostSlot *protocol.OnlinePlayerSlot
	for _, side := range []protocol.SideID{protocol.SideLeft, protocol.SideRight} {
		slot := r.slots[side]
		if slot == nil {
			continue
		}
		playerCount++
		if slot.PlayerID == r.hostPlayerID || hostSlot == nil {
			hostSlot = slot
		}
	}
	hostName := "未知棋手"
	hostFaction := protocol.FactionLife
	hostLineup := protocol.LineupA
	if hostSlot != nil {
		hostName = hostSlot.Nickname
		hostFaction = hostSlot.Faction
		hostLineup = hostSlot.Lineup
	}
	roomName := r.roomName
	if roomName == "" {
		roomName = hostName + "的对弈间"
	}
	return protocol.LobbyRoomSummary{
		RoomCode:      r.roomCode,
		RoomName:      roomName,
		Status:        r.status,
		BalancePreset: r.balancePreset,
		HostNickname:  hostName,
		HostFaction:   hostFaction,
		HostLineup:    hostLineup,
		PlayerCount:   playerCount,
		MaxPlayers:    2,
		CreatedAtMs:   r.createdAt.UnixMilli(),
	}
}

// hasConnectedPlayer 判断房间内是否仍有至少一名在线玩家
func (r *roomState) hasConnectedPlayer() bool {
	for _, side := range []protocol.SideID{protocol.SideLeft, protocol.SideRight} {
		if slot := r.slots[side]; slot != nil && slot.Connected {
			return true
		}
	}
	return false
}

// touch 刷新房间最后活跃时间并同步全掉线计时器
func (r *roomState) touch(now time.Time) {
	r.lastActiveAt = now
	if r.hasConnectedPlayer() {
		r.allDisconnectedSince = nil
	} else if r.allDisconnectedSince == nil {
		t := now
		r.allDisconnectedSince = &t
	}
}

// validateCommandPayload 校验客户端上报的战斗指令基础结构（非空 JSON 对象且含 type 与 unitId；投降指令必须与发包者阵营一致）
func validateCommandPayload(raw json.RawMessage, senderSide protocol.SideID) bool {
	if len(raw) == 0 {
		return false
	}
	var head struct {
		Type   string          `json:"type"`
		UnitID string          `json:"unitId"`
		Side   protocol.SideID `json:"side"`
	}
	if err := json.Unmarshal(raw, &head); err != nil {
		return false
	}
	if head.Type == "" || head.UnitID == "" {
		return false
	}
	if head.Type == "SURRENDER" && head.Side != senderSide {
		return false
	}
	return true
}
