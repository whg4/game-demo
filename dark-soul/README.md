# Dark Souls Web

> *"在火之时代，当火熄灭之时，被诅咒的不死人将踏上征程..."*

2D 俯视角动作角色扮演游戏，灵感来自 Dark Souls 系列，使用纯 HTML5 Canvas + TypeScript 实现。

## 运行

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 预览构建产物
npm run preview
```

## 操作

| 按键 | 动作 |
|---|---|
| WASD / 方向键 | 移动（8方向） |
| J / 鼠标左键 | 轻攻击（3段连击） |
| K / 鼠标右键 | 重攻击（高伤害） |
| Space | 闪避（无敌帧） |
| Shift / L | 格挡（完美弹反窗口200ms） |
| E | 互动（篝火/NPC/拾取） |
| I | 打开背包 |
| Tab | 切换武器 |
| ESC | 暂停菜单 |

## 游戏特性

### 战斗系统
- **体力管理**：攻击/闪避/格挡消耗体力，耗尽后1.5秒无法行动
- **连击系统**：轻攻击3段连击，500ms连击窗口
- **完美弹反**：格挡后200ms内被攻击触发弹反，敌人进入硬直
- **背后攻击**：从敌人背后攻击伤害×1.5
- **装备重量**：影响翻滚距离（<30%快滚，>70%慢滚，>100%无法翻滚）

### 角色成长
- **6大属性**：生命力/持久力/力气/敏捷/智力/信仰
- **升级系统**：在篝火处消耗灵魂升级
- **装备系统**：5种武器类型 + 3种防具重量级别

### 关卡设计
- **火焰链接之墓穴**（第一关）：教学区→地下通道(陷阱)→宝箱房→Boss灰烬审判者
- **不死聚落**（第二关）：入口区→下水道→精英石像鬼→Boss结晶老者
- **传送系统**：Boss击杀后激活传送门

### 敌人系统
- **小型敌人**：不死士兵、骷髅、大老鼠、空心人、蛆人
- **精英敌人**：黑骑士、石像鬼、瘸腿恶魔
- **Boss**：灰烬审判者（3阶段）、结晶老者（3阶段）
- **AI状态机**：巡逻→警戒→战斗→撤退

### 系统功能
- **篝火系统**：休息恢复/升级/存档/重置敌人
- **存档系统**：LocalStorage 3个存档槽位
- **死亡机制**：灵魂掉落血迹，二次死亡灵魂消失
- **对话系统**：打字机效果，选择支
- **物品掉落**：敌人击杀随机掉落
- **陷阱系统**：尖刺/箭矢陷阱

## 技术栈

- **语言**：TypeScript
- **构建**：Vite
- **渲染**：HTML5 Canvas 2D
- **架构**：Entity-System 模式

## 项目结构

```
src/
├── core/          # 引擎核心
│   ├── engine.ts       # 游戏主循环
│   ├── renderer.ts     # Canvas渲染
│   ├── input.ts        # 输入管理
│   ├── camera.ts       # 摄像机
│   ├── collision.ts    # 碰撞检测
│   ├── asset-loader.ts # 资源加载
│   └── audio.ts        # 音频系统
├── entities/      # 游戏实体
│   ├── entity.ts       # 基类
│   ├── player.ts       # 玩家
│   ├── enemy.ts        # 敌人
│   ├── boss.ts         # Boss
│   ├── npc.ts          # NPC
│   ├── bonfire.ts      # 篝火
│   ├── portal.ts       # 传送门
│   ├── trap.ts         # 陷阱
│   └── item-drop.ts    # 物品掉落
├── systems/       # 游戏系统
│   ├── stats.ts        # 属性计算
│   ├── equipment.ts    # 装备系统
│   ├── inventory.ts    # 背包系统
│   └── save.ts         # 存档系统
├── levels/        # 关卡
│   ├── level.ts        # 关卡基类
│   ├── tilemap.ts      # 瓦片地图
│   ├── level-01.ts     # 火焰链接之墓穴
│   └── level-02.ts     # 不死聚落
├── ui/            # 用户界面
│   ├── hud.ts          # 游戏内HUD
│   ├── menu.ts         # 主菜单
│   ├── inventory-ui.ts # 背包界面
│   ├── bonfire-ui.ts   # 篝火菜单
│   ├── dialog.ts       # 对话系统
│   ├── death-screen.ts # 死亡界面
│   ├── pause-menu.ts   # 暂停菜单
│   ├── save-slot-ui.ts # 存档选择
│   ├── minimap.ts      # 小地图
│   └── screen-hints.ts # 屏幕提示
├── effects/       # 特效
│   ├── particle.ts     # 粒子系统
│   └── damage-number.ts# 伤害数字
├── data/          # 游戏数据
│   ├── weapons.json    # 武器数据
│   ├── enemies.json    # 敌人数据
│   ├── items.json      # 物品数据
│   └── dialogs.json    # 对话数据
├── utils/         # 工具函数
│   ├── math.ts         # 数学工具
│   └── random.ts       # 随机数
├── types.ts       # 全局类型
└── main.ts        # 入口
```

## 部署

```bash
# 构建
npm run build

# 部署到 GitHub Pages
npx gh-pages -d dist

# 或部署到 Vercel/Netlify
# 构建命令: npm run build
# 输出目录: dist
```

## 许可

MIT

*"赞美太阳！" ☀️*
