package hub

import (
	"encoding/json"
	"sync"
	"testing"
	"time"

	"touhou-h4-server/internal/mapdata"
	"touhou-h4-server/internal/protocol"
)

// mockSender 测试用内存发送器，记录服务端推给该连接的全部消息
type mockSender struct {
	mu     sync.Mutex
	msgs   []any
	closed bool
}

func (m *mockSender) SendJSON(msg any) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.msgs = append(m.msgs, msg)
	return nil
}

func (m *mockSender) Close() {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.closed = true
}

func (m *mockSender) drain() []any {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := m.msgs
	m.msgs = nil
	return out
}

func mustMarshal(t *testing.T, v any) []byte {
	t.Helper()
	b, err := json.Marshal(v)
	if err != nil {
		t.Fatalf("序列化测试消息失败: %v", err)
	}
	return b
}

func boolPtr(v bool) *bool { return &v }
func strPtr(v string) *string {
	return &v
}

func TestShrineMapDeploymentZoneMatchesFrontend(t *testing.T) {
	m := mapdata.DefaultShrineMap()
	// 与前端 SHRINE_FIELD_PROJECTION + [90..345] / [535..790] 实测值 100% 逐格一致：总 1065 格、左翼 361 格、右翼 339 格
	if got := len(m.Tiles); got != 1065 {
		t.Fatalf("总战场格数与前端不一致：期望 1065，实际 %d", got)
	}
	if got := len(m.LeftZone); got != 361 {
		t.Fatalf("左翼布阵区格数与前端不一致：期望 361，实际 %d", got)
	}
	if got := len(m.RightZone); got != 339 {
		t.Fatalf("右翼布阵区格数与前端不一致：期望 339，实际 %d", got)
	}
	// 确认岩石与水域绝不在可布阵区内
	for coord := range m.LeftZone {
		if m.Tiles[coord].BlocksGround {
			t.Fatalf("左翼布阵区误包含障碍格：%v", coord)
		}
	}
	for coord := range m.RightZone {
		if m.Tiles[coord].BlocksGround {
			t.Fatalf("右翼布阵区误包含障碍格：%v", coord)
		}
	}
}

func TestHubFullLifecycleDeploymentAndReconnect(t *testing.T) {
	seed := uint32(20261202)
	now := time.Date(2026, 12, 2, 23, 0, 0, 0, time.Local)
	h := NewHub(Config{
		FixedSeed:          &seed,
		IdleRoomTTL:        30 * time.Minute,
		AllDisconnectedTTL: 10 * time.Minute,
	})
	h.nowFunc = func() time.Time { return now }

	peerA := &mockSender{}
	peerB := &mockSender{}

	// 1. 阵营A 建房
	h.HandleMessage(peerA, mustMarshal(t, map[string]any{
		"type":            "create_room",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "灵梦指挥官",
		"faction":         "life",
		"lineup":          "C",
		"balancePreset":   "equilibris_tuned",
	}))
	msgsA := peerA.drain()
	if len(msgsA) != 1 {
		t.Fatalf("建房应返回 1 条消息，实际 %d", len(msgsA))
	}
	joinedA, ok := msgsA[0].(protocol.RoomJoinedMsg)
	if !ok || joinedA.Side != protocol.SideLeft || len(joinedA.Room.RoomCode) != 6 {
		t.Fatalf("建房回执异常: %#v", msgsA[0])
	}
	roomCode := joinedA.Room.RoomCode

	// 2. 阵营B 加入房间并切阵营
	h.HandleMessage(peerB, mustMarshal(t, map[string]any{
		"type":            "join_room",
		"protocolVersion": protocol.ProtocolVersion,
		"roomCode":        roomCode,
		"nickname":        "华扇指挥官",
		"faction":         "nature",
		"lineup":          "C",
	}))
	msgsB := peerB.drain()
	joinedB, ok := msgsB[0].(protocol.RoomJoinedMsg)
	if !ok || joinedB.Side != protocol.SideRight {
		t.Fatalf("加入房间回执异常: %#v", msgsB[0])
	}
	peerA.drain()

	// 3. 双方准备就绪 → 进入暗摆位战术布阵阶段
	h.HandleMessage(peerA, mustMarshal(t, protocol.ClientEnvelope{Type: "set_ready", Ready: boolPtr(true)}))
	peerA.drain()
	peerB.drain()

	h.HandleMessage(peerB, mustMarshal(t, protocol.ClientEnvelope{Type: "set_ready", Ready: boolPtr(true)}))
	msgsA = peerA.drain()
	msgsB = peerB.drain()

	var deployStartA *protocol.DeploymentStartedMsg
	for _, m := range msgsA {
		if dm, ok := m.(protocol.DeploymentStartedMsg); ok {
			deployStartA = &dm
		}
	}
	if deployStartA == nil || deployStartA.Room.Status != protocol.RoomStatusDeploying {
		t.Fatalf("双方就绪后应下发 deployment_started，实际收到: %#v", msgsA)
	}
	if deployStartA.Draft.Left.Faction != protocol.FactionLife || deployStartA.Draft.Right.Faction != protocol.FactionNature {
		t.Fatalf("布阵草稿明牌阵容不匹配: %#v", deployStartA.Draft)
	}

	// 4. 阵营A 提交一份故意越界到右半场的非法布阵，应被服务端权威驳回
	badPlacements := []protocol.DeploymentPlacement{
		{SlotIndex: 0, Q: 16, R: 13}, // 右半场坐标
		{SlotIndex: 1, Q: -6, R: 14},
		{SlotIndex: 2, Q: -2, R: 3},
		{SlotIndex: 3, Q: 1, R: 2},
		{SlotIndex: 4, Q: -1, R: 6},
		{SlotIndex: 5, Q: -7, R: 11},
		{SlotIndex: 6, Q: -5, R: 10},
	}
	h.HandleMessage(peerA, mustMarshal(t, protocol.ClientEnvelope{
		Type:       "submit_deployment",
		Placements: badPlacements,
	}))
	errMsgs := peerA.drain()
	if len(errMsgs) != 1 {
		t.Fatalf("非法布阵应返回 1 条错误，实际 %#v", errMsgs)
	}
	if errMsg, ok := errMsgs[0].(protocol.ErrorMsg); !ok || errMsg.Code != "INVALID_DEPLOYMENT" {
		t.Fatalf("非法布阵应返回 INVALID_DEPLOYMENT，实际 %#v", errMsgs[0])
	}

	// 5. 阵营A 提交合法布阵（使用合法 7 格坐标 + 英雄配点），验证不会向阵营B 泄露任何摆位或英雄配点！
	validLeft := []protocol.DeploymentPlacement{
		{SlotIndex: 0, Q: -5, R: 7},  // col=-2, row=7 (1x1)
		{SlotIndex: 1, Q: -6, R: 14}, // col=1, row=14 (1x1)
		{SlotIndex: 2, Q: -2, R: 3},  // col=-1, row=3 (1x1)
		{SlotIndex: 3, Q: 1, R: 2},   // col=2, row=2 (1x1)
		{SlotIndex: 4, Q: -1, R: 6},  // col=2, row=6 (2x2)
		{SlotIndex: 5, Q: -7, R: 11}, // col=-2, row=11 (1x1)
		{SlotIndex: 6, Q: -5, R: 10}, // col=0, row=10 (2x2)
	}
	h.HandleMessage(peerA, mustMarshal(t, protocol.ClientEnvelope{
		Type:       "submit_deployment",
		Placements: validLeft,
		HeroBuild: &protocol.HeroBuildSnapshot{
			Skills:                  map[string]int{"tactics": 3},
			SubSkills:               map[string]int{"offense": 1, "defense": 1},
			SelectedAdvancedClassID: strPtr("paladin"),
		},
	}))
	peerA.drain()
	msgsB = peerB.drain()
	roomUpdB, ok := msgsB[0].(protocol.RoomUpdatedMsg)
	if !ok || !roomUpdB.Room.Slots.Left.DeploymentLocked {
		t.Fatalf("对手应收到阵营A 已锁阵通知: %#v", msgsB)
	}
	if roomUpdB.Room.Slots.Left.HeroBuild != nil || roomUpdB.Room.MatchConfig != nil {
		t.Fatalf("布阵未全部锁定前不得向对手泄露英雄配点或开局配置！")
	}

	// 测试取消锁定后再重锁
	h.HandleMessage(peerA, mustMarshal(t, protocol.ClientEnvelope{Type: "unlock_deployment"}))
	if upd, ok := peerB.drain()[0].(protocol.RoomUpdatedMsg); !ok || upd.Room.Slots.Left.DeploymentLocked {
		t.Fatalf("取消锁定应即时同步给对手")
	}
	peerA.drain()

	h.HandleMessage(peerA, mustMarshal(t, protocol.ClientEnvelope{
		Type:       "submit_deployment",
		Placements: validLeft,
		HeroBuild: &protocol.HeroBuildSnapshot{
			Skills:                  map[string]int{"tactics": 3},
			SubSkills:               map[string]int{"offense": 1, "defense": 1},
			SelectedAdvancedClassID: strPtr("paladin"),
		},
	}))
	peerA.drain()
	peerB.drain()

	// 6. 阵营B 提交默认站位（空数组亦允许）→ 双方同时收到 match_started！
	h.HandleMessage(peerB, mustMarshal(t, protocol.ClientEnvelope{
		Type:       "submit_deployment",
		Placements: []protocol.DeploymentPlacement{},
	}))
	msgsA = peerA.drain()
	msgsB = peerB.drain()
	var startedA *protocol.MatchStartedMsg
	for _, m := range msgsA {
		if ms, ok := m.(protocol.MatchStartedMsg); ok {
			startedA = &ms
		}
	}
	if startedA == nil || startedA.MatchConfig.Seed != 20261202 {
		t.Fatalf("双方锁阵后应广播 match_started 与权威种子，实际: %#v", msgsA)
	}
	if len(startedA.MatchConfig.Left.Placements) != 7 || startedA.MatchConfig.Left.HeroBuild == nil ||
		startedA.MatchConfig.Left.HeroBuild.Skills["tactics"] != 3 {
		t.Fatalf("matchConfig 未携带阵营A 的布阵与英雄配点: %#v", startedA.MatchConfig.Left)
	}

	// 7. 定序广播 + 错序拦截 + 哈希不一致双向视角校验
	h.HandleMessage(peerA, mustMarshal(t, map[string]any{
		"type":        "submit_command",
		"clientReqId": "req_1",
		"expectedSeq": 1,
		"command":     map[string]any{"type": "WAIT", "unitId": "left_0_hero_reimu"},
	}))
	bcastA := peerA.drain()[0].(protocol.CommandBroadcastMsg)
	bcastB := peerB.drain()[0].(protocol.CommandBroadcastMsg)
	if bcastA.ClientReqID != "req_1" || bcastB.ClientReqID != "" || bcastA.Entry.Seq != 1 || bcastB.Entry.Side != protocol.SideLeft {
		t.Fatalf("指令广播回执异常: A=%#v B=%#v", bcastA, bcastB)
	}

	// 错序拦截必须回传 clientReqId 以便前端解锁 pendingReqId
	h.HandleMessage(peerB, mustMarshal(t, map[string]any{
		"type":        "submit_command",
		"clientReqId": "req_bad",
		"expectedSeq": 99,
		"command":     map[string]any{"type": "WAIT", "unitId": "right_0_hero_kasen"},
	}))
	seqErr := peerB.drain()[0].(protocol.ErrorMsg)
	if seqErr.Code != "SEQ_MISMATCH" || seqErr.ClientReqID != "req_bad" {
		t.Fatalf("错序错误回执异常: %#v", seqErr)
	}

	// 指纹不一致双端视角校验
	h.HandleMessage(peerA, mustMarshal(t, map[string]any{"type": "sync_hash", "seq": 1, "stateHash": "aaaa1111"}))
	h.HandleMessage(peerB, mustMarshal(t, map[string]any{"type": "sync_hash", "seq": 1, "stateHash": "bbbb2222"}))
	desyncA := peerA.drain()[0].(protocol.DesyncDetectedMsg)
	desyncB := peerB.drain()[0].(protocol.DesyncDetectedMsg)
	if desyncA.LocalHash != "aaaa1111" || desyncA.PeerHash != "bbbb2222" ||
		desyncB.LocalHash != "bbbb2222" || desyncB.PeerHash != "aaaa1111" {
		t.Fatalf("不同步告警视角错误: A=%#v B=%#v", desyncA, desyncB)
	}

	// 8. 阵营B 意外掉线并使用新连接凭 resumeToken 重连恢复全量历史
	h.HandleDisconnect(peerB)
	peerA.drain()
	peerB2 := &mockSender{}
	h.HandleMessage(peerB2, mustMarshal(t, map[string]any{
		"type":            "reconnect_room",
		"protocolVersion": protocol.ProtocolVersion,
		"roomCode":        roomCode,
		"playerId":        joinedB.PlayerID,
		"resumeToken":     joinedB.ResumeToken,
		"lastAppliedSeq":  0,
	}))
	msgsB2 := peerB2.drain()
	var syncSnap *protocol.SyncSnapshotMsg
	for _, m := range msgsB2 {
		if ss, ok := m.(protocol.SyncSnapshotMsg); ok {
			syncSnap = &ss
		}
	}
	if syncSnap == nil || len(syncSnap.History) != 1 || syncSnap.History[0].Seq != 1 {
		t.Fatalf("断线重连应补发完整 sync_snapshot，实际: %#v", msgsB2)
	}
	peerA.drain()

	// 9. 双方同意再来一局 → 自动回到 deploying 阶段，且在开战前允许直接切换阵营与兵营路线！
	h.HandleMessage(peerA, mustMarshal(t, map[string]any{"type": "request_rematch"}))
	h.HandleMessage(peerB2, mustMarshal(t, map[string]any{"type": "request_rematch"}))
	var rematchDeploy bool
	for _, m := range peerA.drain() {
		if dm, ok := m.(protocol.DeploymentStartedMsg); ok && dm.Room.Status == protocol.RoomStatusDeploying {
			rematchDeploy = true
		}
	}
	peerB2.drain()
	if !rematchDeploy {
		t.Fatalf("双方重赛应重新进入战术布阵阶段")
	}

	// 阵营A 先锁定后，阵营B 在布阵阶段临时更换为死亡系 B 阵，应自动解除双方锁阵并更新 deploymentDraft
	h.HandleMessage(peerA, mustMarshal(t, protocol.ClientEnvelope{
		Type:       "submit_deployment",
		Placements: []protocol.DeploymentPlacement{},
	}))
	peerA.drain()
	peerB2.drain()

	h.HandleMessage(peerB2, mustMarshal(t, protocol.ClientEnvelope{
		Type:    "update_setup",
		Faction: protocol.FactionDeath,
		Lineup:  protocol.LineupB,
	}))
	updAfterSwap := peerA.drain()[0].(protocol.RoomUpdatedMsg)
	peerB2.drain()
	if updAfterSwap.Room.Status != protocol.RoomStatusDeploying ||
		updAfterSwap.Room.Slots.Right.Faction != protocol.FactionDeath ||
		updAfterSwap.Room.Slots.Right.Lineup != protocol.LineupB ||
		updAfterSwap.Room.DeploymentDraft == nil ||
		updAfterSwap.Room.DeploymentDraft.Right.Faction != protocol.FactionDeath ||
		updAfterSwap.Room.Slots.Left.DeploymentLocked ||
		updAfterSwap.Room.Slots.Right.DeploymentLocked {
		t.Fatalf("布阵期换阵后应同步更新草稿并解除双方锁阵: %#v", updAfterSwap.Room)
	}

	// 双方用新阵容锁阵开战，验证 matchConfig 正确落盘为新阵营
	h.HandleMessage(peerA, mustMarshal(t, protocol.ClientEnvelope{Type: "submit_deployment"}))
	h.HandleMessage(peerB2, mustMarshal(t, protocol.ClientEnvelope{Type: "submit_deployment"}))
	var rematchStarted *protocol.MatchStartedMsg
	for _, m := range peerA.drain() {
		if ms, ok := m.(protocol.MatchStartedMsg); ok {
			rematchStarted = &ms
		}
	}
	peerB2.drain()
	if rematchStarted == nil || rematchStarted.MatchConfig.Right.Faction != protocol.FactionDeath ||
		rematchStarted.MatchConfig.Right.Lineup != protocol.LineupB {
		t.Fatalf("布阵期换阵后正式开战应采用新阵容: %#v", rematchStarted)
	}

	// 9.5 校验投降指令防伪造（阵营B 不得伪造阵营A 投降）与合法投降定序广播
	h.HandleMessage(peerB2, mustMarshal(t, map[string]any{
		"type":        "submit_command",
		"clientReqId": "req_fake_surrender",
		"expectedSeq": 1,
		"command":     map[string]any{"type": "SURRENDER", "unitId": "left_0_hero_reimu", "side": "left"},
	}))
	fakeSurrenderErr := peerB2.drain()[0].(protocol.ErrorMsg)
	if fakeSurrenderErr.Code != "INVALID_COMMAND" || fakeSurrenderErr.ClientReqID != "req_fake_surrender" {
		t.Fatalf("伪造对手投降应被驳回 INVALID_COMMAND，实际: %#v", fakeSurrenderErr)
	}

	h.HandleMessage(peerB2, mustMarshal(t, map[string]any{
		"type":        "submit_command",
		"clientReqId": "req_real_surrender",
		"expectedSeq": 1,
		"command":     map[string]any{"type": "SURRENDER", "unitId": "right_0_hero_remilia", "side": "right"},
	}))
	surrenderBcastA := peerA.drain()[0].(protocol.CommandBroadcastMsg)
	surrenderBcastB := peerB2.drain()[0].(protocol.CommandBroadcastMsg)
	if surrenderBcastA.Entry.Seq != 1 || surrenderBcastA.Entry.Side != protocol.SideRight ||
		surrenderBcastB.ClientReqID != "req_real_surrender" {
		t.Fatalf("合法投降指令定序广播异常: A=%#v B=%#v", surrenderBcastA, surrenderBcastB)
	}

	// 10. 双方全部掉线超过 AllDisconnectedTTL 后，定时清理自动回收房间
	h.HandleDisconnect(peerA)
	h.HandleDisconnect(peerB2)
	now = now.Add(11 * time.Minute)
	if cleaned := h.CleanupExpiredRooms(); cleaned != 1 {
		t.Fatalf("期望回收 1 个失联超时房间，实际回收 %d", cleaned)
	}
	if st := h.Stats(); st.RoomsTotal != 0 || st.RegisteredPlayers != 0 {
		t.Fatalf("回收后统计应归零，实际 %#v", st)
	}
}

func TestHubLobbyMatchmakingChatAndRateLimits(t *testing.T) {
	now := time.Date(2026, 12, 5, 19, 0, 0, 0, time.Local)
	h := NewHub(Config{
		ChatCooldown:       2 * time.Second,
		CreateRoomCooldown: 3 * time.Second,
	})
	h.nowFunc = func() time.Time { return now }

	watcher := &mockSender{}
	hostPub := &mockSender{}
	hostPriv := &mockSender{}
	q1 := &mockSender{}
	q2 := &mockSender{}
	qOtherPreset := &mockSender{}

	for _, c := range []*mockSender{watcher, hostPub, hostPriv, q1, q2, qOtherPreset} {
		h.RegisterConnection(c)
	}

	// 1. 订阅大厅应立刻收到实时快照，且在线人数为 6
	h.HandleMessage(watcher, mustMarshal(t, map[string]any{
		"type":            "subscribe_lobby",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "大厅观察者",
	}))
	watchMsgs := watcher.drain()
	if len(watchMsgs) != 1 {
		t.Fatalf("订阅大厅应返回 1 条 lobby_snapshot，实际 %#v", watchMsgs)
	}
	initSnap, ok := watchMsgs[0].(protocol.LobbySnapshotMsg)
	if !ok || initSnap.Lobby.OnlineCount != 6 || len(initSnap.Lobby.Rooms) != 0 {
		t.Fatalf("初始大厅快照异常: %#v", watchMsgs[0])
	}

	// 2. 创建 1 个公开房与 1 个私密房：公开列表仅展示公开房，隐藏私密房
	h.HandleMessage(hostPub, mustMarshal(t, map[string]any{
		"type":            "create_room",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "博丽灵梦",
		"faction":         "life",
		"lineup":          "A",
		"balancePreset":   "equilibris_tuned",
		"roomName":        "神社友谊赛",
		"isPublic":        true,
	}))
	pubJoined := hostPub.drain()[0].(protocol.RoomJoinedMsg)
	if pubJoined.Room.RoomName != "神社友谊赛" || !pubJoined.Room.IsPublic {
		t.Fatalf("公开房元数据异常: %#v", pubJoined.Room)
	}

	h.HandleMessage(hostPriv, mustMarshal(t, map[string]any{
		"type":            "create_room",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "帕秋莉",
		"faction":         "order",
		"lineup":          "B",
		"balancePreset":   "equilibris_tuned",
		"roomName":        "图书馆密室",
		"isPublic":        false,
	}))
	privJoined := hostPriv.drain()[0].(protocol.RoomJoinedMsg)
	if privJoined.Room.IsPublic {
		t.Fatalf("私密房 isPublic 应为 false: %#v", privJoined.Room)
	}

	var latestSnap *protocol.LobbySnapshotMsg
	for _, m := range watcher.drain() {
		if snap, ok := m.(protocol.LobbySnapshotMsg); ok {
			latestSnap = &snap
		}
	}
	if latestSnap == nil || len(latestSnap.Lobby.Rooms) != 1 || latestSnap.Lobby.Rooms[0].RoomCode != pubJoined.Room.RoomCode {
		t.Fatalf("大厅公开房列表应仅包含公开房，实际: %#v", latestSnap)
	}

	// 3. 建房冷却限流验证：hostPub 退房后立即再建房应被拦截，3 秒后恢复
	h.HandleMessage(hostPub, mustMarshal(t, map[string]any{"type": "leave_room"}))
	hostPub.drain()
	watcher.drain()

	h.HandleMessage(hostPub, mustMarshal(t, map[string]any{
		"type":            "create_room",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "博丽灵梦",
		"faction":         "life",
		"lineup":          "A",
		"balancePreset":   "equilibris_tuned",
	}))
	if errMsg, ok := hostPub.drain()[0].(protocol.ErrorMsg); !ok || errMsg.Code != "RATE_LIMITED" {
		t.Fatalf("冷却期内连续建房应返回 RATE_LIMITED，实际: %#v", errMsg)
	}

	now = now.Add(4 * time.Second)
	h.HandleMessage(hostPub, mustMarshal(t, map[string]any{
		"type":            "create_room",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "博丽灵梦",
		"faction":         "life",
		"lineup":          "A",
		"balancePreset":   "equilibris_tuned",
		"roomName":        "二号公开房",
		"isPublic":        true,
	}))
	if _, ok := hostPub.drain()[0].(protocol.RoomJoinedMsg); !ok {
		t.Fatalf("建房冷却结束后应允许再次建房")
	}
	watcher.drain()

	// 4. 大厅公屏聊天：广播、2 秒防刷冷却、新订阅者拉取近期历史
	h.HandleMessage(watcher, mustMarshal(t, map[string]any{
		"type":     "lobby_chat",
		"nickname": "大厅观察者",
		"text":     "有人来打一局吗？\n带换行符",
	}))
	chatMsgs := watcher.drain()
	if len(chatMsgs) != 1 {
		t.Fatalf("发送公屏消息应广播给订阅者，实际 %#v", chatMsgs)
	}
	chatItem, ok := chatMsgs[0].(protocol.LobbyChatMessageMsg)
	if !ok || chatItem.Message.Text != "有人来打一局吗？ 带换行符" {
		t.Fatalf("公屏消息清洗或广播异常: %#v", chatMsgs[0])
	}

	// 立刻连发第二条应触发 RATE_LIMITED
	h.HandleMessage(watcher, mustMarshal(t, map[string]any{
		"type":     "lobby_chat",
		"nickname": "大厅观察者",
		"text":     "刷屏测试",
	}))
	if errMsg, ok := watcher.drain()[0].(protocol.ErrorMsg); !ok || errMsg.Code != "RATE_LIMITED" {
		t.Fatalf("2 秒冷却内连发公屏应返回 RATE_LIMITED")
	}

	// 推进 3 秒后再发成功，新订阅者应立即收到 2 条历史记录
	now = now.Add(3 * time.Second)
	h.HandleMessage(watcher, mustMarshal(t, map[string]any{
		"type":     "lobby_chat",
		"nickname": "大厅观察者",
		"text":     "欢迎切磋！",
	}))
	watcher.drain()

	lateWatcher := &mockSender{}
	h.RegisterConnection(lateWatcher)
	h.HandleMessage(lateWatcher, mustMarshal(t, map[string]any{
		"type":            "subscribe_lobby",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "后来的棋手",
	}))
	lateSnap := lateWatcher.drain()[0].(protocol.LobbySnapshotMsg)
	if len(lateSnap.Lobby.RecentChat) != 2 || lateSnap.Lobby.RecentChat[1].Text != "欢迎切磋！" {
		t.Fatalf("新订阅大厅应收到最近 2 条聊天历史，实际: %#v", lateSnap.Lobby.RecentChat)
	}

	// 5. 一键快速匹配：不同规则集不匹配，取消后再按同规则集撮合自动建房
	h.HandleMessage(qOtherPreset, mustMarshal(t, map[string]any{
		"type":            "join_matchmaking",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "经典党",
		"faction":         "might",
		"lineup":          "A",
		"balancePreset":   "classic_h4",
	}))
	mmOther := qOtherPreset.drain()[0].(protocol.MatchmakingStatusMsg)
	if !mmOther.Queued || mmOther.QueueCount != 1 {
		t.Fatalf("classic_h4 入队状态异常: %#v", mmOther)
	}

	h.HandleMessage(q1, mustMarshal(t, map[string]any{
		"type":            "join_matchmaking",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "快配一号",
		"faction":         "nature",
		"lineup":          "C",
		"balancePreset":   "equilibris_tuned",
	}))
	mmQ1 := q1.drain()[0].(protocol.MatchmakingStatusMsg)
	if !mmQ1.Queued || mmQ1.QueueCount != 2 {
		t.Fatalf("不同规则集不应撮合，且总队列应为 2: %#v", mmQ1)
	}

	// 取消 classic_h4 排队（先清空期间收到的 lobby_snapshot 广播，再取取消回执）
	qOtherPreset.drain()
	h.HandleMessage(qOtherPreset, mustMarshal(t, map[string]any{"type": "cancel_matchmaking"}))
	var mmCancel *protocol.MatchmakingStatusMsg
	for _, m := range qOtherPreset.drain() {
		if mm, ok := m.(protocol.MatchmakingStatusMsg); ok {
			cp := mm
			mmCancel = &cp
		}
	}
	if mmCancel == nil || mmCancel.Queued || mmCancel.QueueCount != 1 {
		t.Fatalf("取消匹配后状态异常: %#v", mmCancel)
	}

	// q2 加入 equilibris_tuned 队列 → 与 q1 立即撮合成房！
	h.HandleMessage(q2, mustMarshal(t, map[string]any{
		"type":            "join_matchmaking",
		"protocolVersion": protocol.ProtocolVersion,
		"nickname":        "快配二号",
		"faction":         "chaos",
		"lineup":          "A",
		"balancePreset":   "equilibris_tuned",
	}))
	q1Msgs := q1.drain()
	q2Msgs := q2.drain()
	var matchedCode1, matchedCode2 string
	var joinedQ1, joinedQ2 *protocol.RoomJoinedMsg
	for _, m := range q1Msgs {
		if mm, ok := m.(protocol.MatchmakingStatusMsg); ok {
			matchedCode1 = mm.MatchedRoomCode
		}
		if rj, ok := m.(protocol.RoomJoinedMsg); ok {
			cp := rj
			joinedQ1 = &cp
		}
	}
	for _, m := range q2Msgs {
		if mm, ok := m.(protocol.MatchmakingStatusMsg); ok {
			matchedCode2 = mm.MatchedRoomCode
		}
		if rj, ok := m.(protocol.RoomJoinedMsg); ok {
			cp := rj
			joinedQ2 = &cp
		}
	}
	if matchedCode1 == "" || matchedCode1 != matchedCode2 || joinedQ1 == nil || joinedQ2 == nil {
		t.Fatalf("同规则集双方应成功撮合并进入同一房间: q1=%#v q2=%#v", q1Msgs, q2Msgs)
	}
	if joinedQ1.Side != protocol.SideLeft || joinedQ2.Side != protocol.SideRight ||
		joinedQ1.Room.RoomCode != matchedCode1 || joinedQ2.Room.RoomCode != matchedCode2 {
		t.Fatalf("匹配成房席位分配异常: q1=%#v q2=%#v", joinedQ1, joinedQ2)
	}
	if st := h.Stats(); st.MatchmakingQueued != 0 {
		t.Fatalf("撮合完成后匹配队列应清空，实际 %d", st.MatchmakingQueued)
	}
}
