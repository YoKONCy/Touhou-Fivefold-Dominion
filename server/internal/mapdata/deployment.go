// Package mapdata 复刻客户端暗夜幻想乡战场投影、地面可布阵格与六阵营三路线多格体积表，
// 用于 Go 服务端对客户端提交的战前暗摆位坐标执行权威防作弊校验（零误差对齐前端）。
package mapdata

import (
	"fmt"
	"math"

	"touhou-h4-server/internal/protocol"
)

// HexCoord 尖顶六边形轴坐标 (q, r)
type HexCoord struct {
	Q int
	R int
}

// FootprintSize 单位多格占地规格
type FootprintSize string

const (
	Footprint1x1 FootprintSize = "1x1"
	Footprint1x2 FootprintSize = "1x2"
	Footprint2x1 FootprintSize = "2x1"
	Footprint2x2 FootprintSize = "2x2"
)

// TileInfo 服务端布阵校验所需的精简地格属性
type TileInfo struct {
	Q            int
	R            int
	BlocksGround bool
}

// projectionConfig 复刻前端 SHRINE_FIELD_PROJECTION 参数（src/data/maps/shrineField.ts）
type projectionConfig struct {
	radius       float64
	ySquash      float64
	originX      float64
	originY      float64
	elevHeight   float64
	rotationRad  float64
	centerWorldX float64
	centerWorldY float64
}

var (
	sqrt3           = math.Sqrt(3)
	shrineProj      = newShrineProjection()
	deploymentMinX  = map[protocol.SideID]float64{protocol.SideLeft: 90, protocol.SideRight: 535}
	deploymentMaxX  = map[protocol.SideID]float64{protocol.SideLeft: 345, protocol.SideRight: 790}
	rockOffsetSet   = toTagSet("6,6", "14,14", "14,4", "6,16", "17,9")
	waterOffsetSet  = toTagSet("8,10", "9,10", "11,10", "12,10", "9,11", "11,9", "15,6", "16,6", "4,15", "5,15")
	shrineMapGlobal = buildShrineNightMap()
)

func toTagSet(tags ...string) map[string]struct{} {
	m := make(map[string]struct{}, len(tags))
	for _, t := range tags {
		m[t] = struct{}{}
	}
	return m
}

func newShrineProjection() projectionConfig {
	const radius = 12.2
	center := offsetToAxial(10, 10)
	return projectionConfig{
		radius:       radius,
		ySquash:      0.58,
		originX:      440,
		originY:      302,
		elevHeight:   9.0,
		rotationRad:  -0.56,
		centerWorldX: radius * sqrt3 * (float64(center.Q) + float64(center.R)/2.0),
		centerWorldY: radius * 1.5 * float64(center.R),
	}
}

// floorDiv2 严格复刻 JS Math.floor(n / 2)（负数向负无穷取整，区别于 Go 整数向零截断）
func floorDiv2(n int) int {
	if n >= 0 {
		return n / 2
	}
	return (n - 1) / 2
}

// jsRound 严格复刻 JS Math.round（半数向正无穷取整，即 math.Floor(x + 0.5)）
func jsRound(x float64) float64 {
	return math.Floor(x + 0.5)
}

// offsetToAxial 复刻前端 odd-r 偏移坐标转轴坐标
func offsetToAxial(col, row int) HexCoord {
	q := col - floorDiv2(row-(row&1))
	return HexCoord{Q: q, R: row}
}

// axialToOffset 复刻前端轴坐标转 odd-r 偏移坐标
func axialToOffset(c HexCoord) (col, row int) {
	col = c.Q + floorDiv2(c.R-(c.R&1))
	row = c.R
	return col, row
}

// hexToPixel 复刻前端 hexToPixel(coord, SHRINE_FIELD_PROJECTION, 1)
func hexToPixel(c HexCoord, proj projectionConfig) (x, y float64) {
	rawX := proj.radius * sqrt3 * (float64(c.Q) + float64(c.R)/2.0)
	rawY := proj.radius * 1.5 * float64(c.R)
	wx := rawX - proj.centerWorldX
	wy := rawY - proj.centerWorldY
	cosR := math.Cos(proj.rotationRad)
	sinR := math.Sin(proj.rotationRad)
	rx := wx*cosR - wy*sinR
	ry := wx*sinR + wy*cosR
	return jsRound(proj.originX + rx), jsRound(proj.originY + ry*proj.ySquash)
}

// getFootprintHexes 展开指定锚格的多格占位轴坐标列表（严格与前端一致）
func getFootprintHexes(anchor HexCoord, fp FootprintSize) []HexCoord {
	if fp == Footprint1x1 || fp == "" {
		return []HexCoord{anchor}
	}
	cols, rows := 1, 1
	switch fp {
	case Footprint1x2:
		cols, rows = 1, 2
	case Footprint2x1:
		cols, rows = 2, 1
	case Footprint2x2:
		cols, rows = 2, 2
	}
	baseCol, baseRow := axialToOffset(anchor)
	cells := make([]HexCoord, 0, cols*rows)
	for dr := 0; dr < rows; dr++ {
		for dc := 0; dc < cols; dc++ {
			cells = append(cells, offsetToAxial(baseCol+dc, baseRow+dr))
		}
	}
	return cells
}

// ShrineMap 预生成的暗夜幻想乡战场与双侧合法布阵格索引（只读，协程安全）
type ShrineMap struct {
	Tiles     map[HexCoord]TileInfo
	LeftZone  map[HexCoord]struct{}
	RightZone map[HexCoord]struct{}
}

// DefaultShrineMap 返回预计算好的暗夜幻想乡战场实例
func DefaultShrineMap() *ShrineMap {
	return shrineMapGlobal
}

func buildShrineNightMap() *ShrineMap {
	tiles := make(map[HexCoord]TileInfo, 1024)
	leftZone := make(map[HexCoord]struct{}, 360)
	rightZone := make(map[HexCoord]struct{}, 360)

	for row := -18; row <= 38; row++ {
		for col := -16; col <= 36; col++ {
			coord := offsetToAxial(col, row)
			px, py := hexToPixel(coord, shrineProj)

			nx := (px - 440.0) / 402.0
			ny := (py - 304.0) / 168.0
			angle := math.Atan2(ny, nx)
			organicRadius := 1.0 +
				0.052*math.Sin(angle*3+0.65) +
				0.038*math.Cos(angle*5-1.15) +
				0.024*math.Sin(angle*7+2.2)
			superDist := math.Pow(
				math.Pow(math.Abs(nx), 3.1)+math.Pow(math.Abs(ny), 3.1),
				1.0/3.1,
			)
			if superDist > organicRadius || px < 28 || px > 852 || py < 126 || py > 476 {
				continue
			}

			tag := fmt.Sprintf("%d,%d", col, row)
			_, isRock := rockOffsetSet[tag]
			_, isWater := waterOffsetSet[tag]
			blocksGround := isRock || isWater

			tiles[coord] = TileInfo{
				Q:            coord.Q,
				R:            coord.R,
				BlocksGround: blocksGround,
			}

			if !blocksGround {
				if px >= deploymentMinX[protocol.SideLeft] && px <= deploymentMaxX[protocol.SideLeft] {
					leftZone[coord] = struct{}{}
				}
				if px >= deploymentMinX[protocol.SideRight] && px <= deploymentMaxX[protocol.SideRight] {
					rightZone[coord] = struct{}{}
				}
			}
		}
	}

	return &ShrineMap{
		Tiles:     tiles,
		LeftZone:  leftZone,
		RightZone: rightZone,
	}
}

// ZoneForSide 返回指定阵营侧的合法布阵六边形集合
func (m *ShrineMap) ZoneForSide(side protocol.SideID) map[HexCoord]struct{} {
	if side == protocol.SideRight {
		return m.RightZone
	}
	return m.LeftZone
}

// lineupFootprintsTable 全 6 阵营 × A/B/C 路线的 7 槽位多格体积真值表（左右双侧顺序严格一致）
// 索引 0 固定为英雄 (1x1)，索引 1..6 严格对应前端 buildFactionArmySlots 顺序。
var lineupFootprintsTable = map[protocol.FactionID]map[protocol.LineupVariant][]FootprintSize{
	protocol.FactionLife: {
		protocol.LineupA: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x2, Footprint1x1, Footprint1x1, Footprint2x1},
		protocol.LineupB: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x2, Footprint1x1, Footprint1x2},
		protocol.LineupC: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x2, Footprint1x1, Footprint2x2},
	},
	protocol.FactionChaos: {
		protocol.LineupA: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x1, Footprint2x1, Footprint2x2},
		protocol.LineupB: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x1, Footprint1x1, Footprint1x2, Footprint2x2},
		protocol.LineupC: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1},
	},
	protocol.FactionOrder: {
		protocol.LineupA: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x2},
		protocol.LineupB: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x2, Footprint2x2},
		protocol.LineupC: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x2, Footprint1x1, Footprint1x1, Footprint1x1},
	},
	protocol.FactionMight: {
		protocol.LineupA: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x2, Footprint2x2},
		protocol.LineupB: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x2, Footprint2x2},
		protocol.LineupC: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x2},
	},
	protocol.FactionNature: {
		protocol.LineupA: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x1, Footprint1x1, Footprint2x2, Footprint2x2},
		protocol.LineupB: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x1, Footprint2x2, Footprint1x2},
		protocol.LineupC: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x1, Footprint2x2, Footprint1x1},
	},
	protocol.FactionDeath: {
		protocol.LineupA: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x2, Footprint2x1, Footprint1x1, Footprint2x2},
		protocol.LineupB: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x1, Footprint1x2, Footprint1x1, Footprint1x2},
		protocol.LineupC: {Footprint1x1, Footprint1x1, Footprint1x1, Footprint1x1, Footprint2x1, Footprint1x1, Footprint2x1},
	},
}

// LineupFootprints 返回指定阵营与路线的 7 槽位体积规格表
func LineupFootprints(faction protocol.FactionID, lineup protocol.LineupVariant) ([]FootprintSize, bool) {
	byLineup, ok := lineupFootprintsTable[faction]
	if !ok {
		return nil, false
	}
	fps, ok := byLineup[lineup]
	return fps, ok
}

// ValidateDeployment 权威校验客户端提交的战前自定义布阵坐标（含多格占位、布阵区边界、障碍与防重叠）
func ValidateDeployment(
	faction protocol.FactionID,
	lineup protocol.LineupVariant,
	side protocol.SideID,
	placements []protocol.DeploymentPlacement,
) error {
	// 允许提交空数组（表示沿用默认经典阵型）
	if len(placements) == 0 {
		return nil
	}

	fps, ok := LineupFootprints(faction, lineup)
	if !ok {
		return fmt.Errorf("未知的阵营或兵营路线：%s/%s", faction, lineup)
	}
	if len(placements) != len(fps) {
		return fmt.Errorf("布阵部队数量异常（期望 %d 支，收到 %d 支）", len(fps), len(placements))
	}

	zone := DefaultShrineMap().ZoneForSide(side)
	seenSlot := make(map[int]struct{}, len(fps))
	occupied := make(map[HexCoord]struct{}, len(fps)*4)

	for _, entry := range placements {
		if entry.SlotIndex < 0 || entry.SlotIndex >= len(fps) {
			return fmt.Errorf("非法的编队槽位序号：%d", entry.SlotIndex)
		}
		if _, dup := seenSlot[entry.SlotIndex]; dup {
			return fmt.Errorf("编队槽位 #%d 重复提交", entry.SlotIndex)
		}
		seenSlot[entry.SlotIndex] = struct{}{}

		cells := getFootprintHexes(HexCoord{Q: entry.Q, R: entry.R}, fps[entry.SlotIndex])
		for _, cell := range cells {
			if _, inZone := zone[cell]; !inZone {
				return fmt.Errorf("编队槽位 #%d 超出己方布阵区或落入障碍格（%d,%d）", entry.SlotIndex, cell.Q, cell.R)
			}
			if _, taken := occupied[cell]; taken {
				return fmt.Errorf("编队槽位 #%d 与其他友军站位重叠（%d,%d）", entry.SlotIndex, cell.Q, cell.R)
			}
			occupied[cell] = struct{}{}
		}
	}

	return nil
}

// ValidateHeroBuild 对战前英雄技能树配点进行基本边界防篡改校验（阶位范围 0..5，技能数上限防刷包）
func ValidateHeroBuild(build *protocol.HeroBuildSnapshot) error {
	if build == nil {
		return nil
	}
	if len(build.Skills) > 12 {
		return fmt.Errorf("主技能配置项数量异常（%d）", len(build.Skills))
	}
	if len(build.SubSkills) > 36 {
		return fmt.Errorf("子技能配置项数量异常（%d）", len(build.SubSkills))
	}
	for k, rank := range build.Skills {
		if k == "" || rank < 0 || rank > 5 {
			return fmt.Errorf("主技能 %q 阶位非法：%d", k, rank)
		}
	}
	for k, rank := range build.SubSkills {
		if k == "" || rank < 0 || rank > 5 {
			return fmt.Errorf("子技能 %q 阶位非法：%d", k, rank)
		}
	}
	if build.SelectedAdvancedClassID != nil && len(*build.SelectedAdvancedClassID) > 64 {
		return fmt.Errorf("进阶职业标识长度非法")
	}
	return nil
}
