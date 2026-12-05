// Package protocol 定义与前端 src/net/protocol.ts 严格 1:1 对齐的 WebSocket JSON v1 协议结构。
package protocol

import "encoding/json"

// ProtocolVersion 当前联机协议版本号（客户端与服务端握手校验用）
const ProtocolVersion = 1

// SideID 战场阵营侧标识（left=阵营A / right=阵营B）
type SideID string

const (
	SideLeft  SideID = "left"
	SideRight SideID = "right"
)

// IsValid 判断阵营侧标识是否合法
func (s SideID) IsValid() bool {
	return s == SideLeft || s == SideRight
}

// Opponent 返回对手阵营侧
func (s SideID) Opponent() SideID {
	if s == SideLeft {
		return SideRight
	}
	return SideLeft
}

// BalancePreset 对局平衡规则集类型
type BalancePreset string

const (
	BalanceClassicH4       BalancePreset = "classic_h4"
	BalanceEquilibrisTuned BalancePreset = "equilibris_tuned"
)

// IsValid 判断规则集是否合法
func (b BalancePreset) IsValid() bool {
	return b == BalanceClassicH4 || b == BalanceEquilibrisTuned
}

// FactionID 可游玩六大阵营标识
type FactionID string

const (
	FactionLife   FactionID = "life"
	FactionOrder  FactionID = "order"
	FactionChaos  FactionID = "chaos"
	FactionDeath  FactionID = "death"
	FactionMight  FactionID = "might"
	FactionNature FactionID = "nature"
)

// IsValid 判断阵营标识是否合法
func (f FactionID) IsValid() bool {
	switch f {
	case FactionLife, FactionOrder, FactionChaos, FactionDeath, FactionMight, FactionNature:
		return true
	default:
		return false
	}
}

// LineupVariant 兵营编队路线（A / B / C）
type LineupVariant string

const (
	LineupA LineupVariant = "A"
	LineupB LineupVariant = "B"
	LineupC LineupVariant = "C"
)

// IsValid 判断路线标识是否合法
func (l LineupVariant) IsValid() bool {
	return l == LineupA || l == LineupB || l == LineupC
}

// RoomStatus 房间生命周期状态
type RoomStatus string

const (
	RoomStatusLobby     RoomStatus = "lobby"
	RoomStatusDeploying RoomStatus = "deploying"
	RoomStatusPlaying   RoomStatus = "playing"
	RoomStatusFinished  RoomStatus = "finished"
)

// DeploymentPlacement 战前单个编队槽位的自定义轴坐标 (q, r)
type DeploymentPlacement struct {
	SlotIndex int `json:"slotIndex"`
	Q         int `json:"q"`
	R         int `json:"r"`
}

// HeroBuildSnapshot 战前可选英雄自定义技能树与进阶职业配置快照
type HeroBuildSnapshot struct {
	Skills                  map[string]int `json:"skills"`
	SubSkills               map[string]int `json:"subSkills"`
	SelectedAdvancedClassID *string        `json:"selectedAdvancedClassId,omitempty"`
}

// Clone 深拷贝英雄配点快照，防止房间内部状态与广播视图共享 map 引用
func (h *HeroBuildSnapshot) Clone() *HeroBuildSnapshot {
	if h == nil {
		return nil
	}
	out := &HeroBuildSnapshot{
		Skills:    make(map[string]int, len(h.Skills)),
		SubSkills: make(map[string]int, len(h.SubSkills)),
	}
	for k, v := range h.Skills {
		out.Skills[k] = v
	}
	for k, v := range h.SubSkills {
		out.SubSkills[k] = v
	}
	if h.SelectedAdvancedClassID != nil {
		v := *h.SelectedAdvancedClassID
		out.SelectedAdvancedClassID = &v
	}
	return out
}

// OnlinePlayerSlot 房间内单侧玩家席位信息
type OnlinePlayerSlot struct {
	Side             SideID             `json:"side"`
	PlayerID         string             `json:"playerId"`
	Nickname         string             `json:"nickname"`
	Faction          FactionID          `json:"faction"`
	Lineup           LineupVariant      `json:"lineup"`
	Ready            bool               `json:"ready"`
	Connected        bool               `json:"connected"`
	DeploymentLocked bool               `json:"deploymentLocked,omitempty"`
	HeroBuild        *HeroBuildSnapshot `json:"heroBuild,omitempty"`
}

// DeploymentDraftSide 布阵阶段单侧明牌阵容信息（绝不含摆位与英雄配点）
type DeploymentDraftSide struct {
	Faction  FactionID     `json:"faction"`
	Lineup   LineupVariant `json:"lineup"`
	Nickname string        `json:"nickname"`
}

// OnlineDeploymentDraft 进入战前暗摆位布阵阶段时，服务端下发的双侧明牌阵容草稿
type OnlineDeploymentDraft struct {
	RoomCode      string              `json:"roomCode"`
	BalancePreset BalancePreset       `json:"balancePreset"`
	Left          DeploymentDraftSide `json:"left"`
	Right         DeploymentDraftSide `json:"right"`
}

// MatchSideConfig 开局后单侧的权威阵营、站位与英雄配点配置
type MatchSideConfig struct {
	Faction    FactionID             `json:"faction"`
	Lineup     LineupVariant         `json:"lineup"`
	Placements []DeploymentPlacement `json:"placements,omitempty"`
	HeroBuild  *HeroBuildSnapshot    `json:"heroBuild,omitempty"`
}

// OnlineMatchConfig 双方完成战术布阵后由服务端锁定的权威开局配置
type OnlineMatchConfig struct {
	RoomCode      string          `json:"roomCode"`
	MatchID       string          `json:"matchId"`
	Seed          uint32          `json:"seed"`
	BalancePreset BalancePreset   `json:"balancePreset"`
	Left          MatchSideConfig `json:"left"`
	Right         MatchSideConfig `json:"right"`
}

// RoomSlots 左右双席位字典（JSON 字段严格固定为 left / right，空席位输出 null）
type RoomSlots struct {
	Left  *OnlinePlayerSlot `json:"left"`
	Right *OnlinePlayerSlot `json:"right"`
}

// OnlineRoomSnapshot 房间整体状态快照
type OnlineRoomSnapshot struct {
	RoomCode        string                 `json:"roomCode"`
	RoomName        string                 `json:"roomName,omitempty"`
	IsPublic        bool                   `json:"isPublic"`
	Status          RoomStatus             `json:"status"`
	BalancePreset   BalancePreset          `json:"balancePreset"`
	HostPlayerID    string                 `json:"hostPlayerId"`
	Slots           RoomSlots              `json:"slots"`
	DeploymentDraft *OnlineDeploymentDraft `json:"deploymentDraft,omitempty"`
	MatchConfig     *OnlineMatchConfig     `json:"matchConfig,omitempty"`
	LastSeq         int                    `json:"lastSeq"`
}

// LobbyRoomSummary 联机大厅内单条公开房间摘要
type LobbyRoomSummary struct {
	RoomCode      string        `json:"roomCode"`
	RoomName      string        `json:"roomName"`
	Status        RoomStatus    `json:"status"`
	BalancePreset BalancePreset `json:"balancePreset"`
	HostNickname  string        `json:"hostNickname"`
	HostFaction   FactionID     `json:"hostFaction"`
	HostLineup    LineupVariant `json:"hostLineup"`
	PlayerCount   int           `json:"playerCount"`
	MaxPlayers    int           `json:"maxPlayers"`
	CreatedAtMs   int64         `json:"createdAtMs"`
}

// LobbyChatMessage 联机大厅公屏单条约战聊天记录
type LobbyChatMessage struct {
	ID       string `json:"id"`
	Nickname string `json:"nickname"`
	Text     string `json:"text"`
	Ts       int64  `json:"ts"`
}

// LobbySnapshot 全服联机大厅实时快照
type LobbySnapshot struct {
	OnlineCount int                `json:"onlineCount"`
	QueueCount  int                `json:"queueCount"`
	Rooms       []LobbyRoomSummary `json:"rooms"`
	RecentChat  []LobbyChatMessage `json:"recentChat,omitempty"`
}

// SequencedCommand 经服务端定序并广播的单条确定性战斗指令
type SequencedCommand struct {
	Seq     int             `json:"seq"`
	Side    SideID          `json:"side"`
	Command json.RawMessage `json:"command"`
}

// ClientEnvelope 客户端上行消息通用反序列化信封（按 type 分发字段）
type ClientEnvelope struct {
	Type string `json:"type"`

	// 握手与建房/加房/重连
	ProtocolVersion int           `json:"protocolVersion,omitempty"`
	Nickname        string        `json:"nickname,omitempty"`
	Faction         FactionID     `json:"faction,omitempty"`
	Lineup          LineupVariant `json:"lineup,omitempty"`
	BalancePreset   BalancePreset `json:"balancePreset,omitempty"`
	RoomCode        string        `json:"roomCode,omitempty"`
	RoomName        string        `json:"roomName,omitempty"`
	IsPublic        *bool         `json:"isPublic,omitempty"`
	PlayerID        string        `json:"playerId,omitempty"`
	ResumeToken     string        `json:"resumeToken,omitempty"`
	LastAppliedSeq  int           `json:"lastAppliedSeq,omitempty"`

	// 大厅约战公屏发言
	Text string `json:"text,omitempty"`

	// 大厅整备与准备
	Ready     *bool              `json:"ready,omitempty"`
	HeroBuild *HeroBuildSnapshot `json:"heroBuild,omitempty"`

	// 战前战术布阵
	Placements []DeploymentPlacement `json:"placements,omitempty"`

	// 战斗定序与指纹校验
	ClientReqID string          `json:"clientReqId,omitempty"`
	ExpectedSeq int             `json:"expectedSeq,omitempty"`
	Command     json.RawMessage `json:"command,omitempty"`
	Seq         int             `json:"seq,omitempty"`
	StateHash   string          `json:"stateHash,omitempty"`

	// 应用层心跳
	Ts int64 `json:"ts,omitempty"`
}

// ========================= 服务端下行消息结构 =========================

// LobbySnapshotMsg 全服联机大厅实时快照广播
type LobbySnapshotMsg struct {
	Type  string        `json:"type"`
	Lobby LobbySnapshot `json:"lobby"`
}

// MatchmakingStatusMsg 一键快速匹配排队状态与匹配结果回执
type MatchmakingStatusMsg struct {
	Type            string        `json:"type"`
	Queued          bool          `json:"queued"`
	BalancePreset   BalancePreset `json:"balancePreset,omitempty"`
	QueueCount      int           `json:"queueCount"`
	MatchedRoomCode string        `json:"matchedRoomCode,omitempty"`
}

// LobbyChatMessageMsg 大厅公屏单条新聊天消息广播
type LobbyChatMessageMsg struct {
	Type    string           `json:"type"`
	Message LobbyChatMessage `json:"message"`
}

// RoomJoinedMsg 加入/创建/重连房间成功回执
type RoomJoinedMsg struct {
	Type        string             `json:"type"`
	PlayerID    string             `json:"playerId"`
	Side        SideID             `json:"side"`
	ResumeToken string             `json:"resumeToken"`
	Room        OnlineRoomSnapshot `json:"room"`
}

// RoomUpdatedMsg 房间状态变更广播
type RoomUpdatedMsg struct {
	Type string             `json:"type"`
	Room OnlineRoomSnapshot `json:"room"`
}

// DeploymentStartedMsg 进入战前暗摆位布阵阶段广播
type DeploymentStartedMsg struct {
	Type  string                `json:"type"`
	Room  OnlineRoomSnapshot    `json:"room"`
	Draft OnlineDeploymentDraft `json:"draft"`
}

// MatchStartedMsg 双方锁定布阵后同时亮阵开战广播
type MatchStartedMsg struct {
	Type        string             `json:"type"`
	Room        OnlineRoomSnapshot `json:"room"`
	MatchConfig OnlineMatchConfig  `json:"matchConfig"`
}

// CommandBroadcastMsg 权威定序指令广播
type CommandBroadcastMsg struct {
	Type        string           `json:"type"`
	Entry       SequencedCommand `json:"entry"`
	ClientReqID string           `json:"clientReqId,omitempty"`
}

// SyncSnapshotMsg 断线重连或主动校准时的权威全量历史快照
type SyncSnapshotMsg struct {
	Type        string             `json:"type"`
	Room        OnlineRoomSnapshot `json:"room"`
	MatchConfig OnlineMatchConfig  `json:"matchConfig"`
	History     []SequencedCommand `json:"history"`
}

// DesyncDetectedMsg 双端状态指纹不一致告警
type DesyncDetectedMsg struct {
	Type      string `json:"type"`
	Seq       int    `json:"seq"`
	LocalHash string `json:"localHash"`
	PeerHash  string `json:"peerHash"`
}

// RematchRequestedMsg 再来一局邀请广播
type RematchRequestedMsg struct {
	Type   string `json:"type"`
	BySide SideID `json:"bySide"`
}

// ErrorMsg 服务端错误回执
type ErrorMsg struct {
	Type        string `json:"type"`
	Code        string `json:"code"`
	Message     string `json:"message"`
	ClientReqID string `json:"clientReqId,omitempty"`
}

// PongMsg 应用层心跳延迟回执
type PongMsg struct {
	Type     string `json:"type"`
	Ts       int64  `json:"ts"`
	ServerTs int64  `json:"serverTs"`
}
