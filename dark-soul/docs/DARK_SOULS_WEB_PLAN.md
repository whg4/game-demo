# 🗡️ Dark Souls Web - 网页游戏开发计划

> *"在火之时代，当火熄灭之时，被诅咒的不死人将踏上征程..."*

---

## 📋 项目概述

### 游戏定位

- **类型**: 2D 俯视角动作角色扮演游戏
- **风格**: 黑暗幻想 (Dark Fantasy)
- **核心体验**: 高难度战斗、探索成就感、隐晦叙事
- **目标平台**: 现代浏览器 (Chrome/Firefox/Safari/Edge)

### 核心理念

1. **死亡不是失败** - 玩家通过死亡学习敌人的行为模式
2. **每一场战斗都很重要** - 小怪也可能致命，Boss战是技巧试炼
3. **探索奖励勇气** - 隐藏的道路和道具奖励敢于冒险的玩家
4. **火是希望** - 篝火系统提供安全港湾但重置世界

---

## 🎮 核心游戏机制

### 1. 战斗系统

#### 基础战斗

```
┌─────────────────────────────────────────────────────────┐
│                    战斗循环                              │
│                                                         │
│   观察 → 时机 → 攻击/闪避 → 等待 → 观察                 │
│                                                         │
│   ● 体力管理：每次行动消耗体力                           │
│   ● 位置选择：侧面和背后攻击有加成                       │
│   ● 时机把握：完美闪避触发反击窗口                       │
└─────────────────────────────────────────────────────────┘
```

#### 玩家动作

| 动作 | 按键 | 体力消耗 | 说明 |
|------|------|----------|------|
| 轻攻击 | J / 鼠标左键 | 10 | 快速攻击，可连击 |
| 重攻击 | K / 鼠标右键 | 25 | 高伤害，有蓄力 |
| 闪避 | Space | 20 | 无敌帧，方向控制 |
| 格挡 | L / Shift | 持续消耗 | 减少伤害，可弹反 |
| 使用道具 | E | - | 回复或其他效果 |
| 切换武器 | Tab | - | 快速切换装备 |

#### 体力系统

- **最大体力**: 100
- **恢复速度**: 15/秒 (非战斗状态)
- **耗尽惩罚**: 体力为0时无法行动1.5秒
- **战术意义**: 不能无限攻击，需要合理分配体力

### 2. 角色成长系统

#### 属性系统

```
┌─────────────────────────────────────────────────────────┐
│                    角色属性                              │
│                                                         │
│  生命力 ──────────────────────────────── 生命值上限      │
│  持久力 ──────────────────────────────── 体力上限        │
│  力气   ──────────────────────────────── 物理伤害        │
│  敏捷   ──────────────────────────────── 攻击速度        │
│  智力   ──────────────────────────────── 魔法伤害        │
│  信仰   ──────────────────────────────── 奇迹伤害        │
│                                                         │
│  升级消耗 = 当前等级 × 50 + 100                         │
└─────────────────────────────────────────────────────────┘
```

#### 升级流程

1. 收集 **灵魂** (击败敌人获得)
2. 在篝火处选择升级
3. 分配属性点
4. 消耗灵魂完成升级

### 3. 篝火系统 (Bonfire)

```
┌─────────────────────────────────────────────────────────┐
│                    篝火功能                              │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ 休息/恢复 │  │ 升级角色  │  │ 存档点   │              │
│  └──────────┘  └──────────┘  └──────────┘              │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │ 强化武器  │  │ 传送功能  │  │ 学习奇迹  │              │
│  └──────────┘  └──────────┘  └──────────┘              │
│                                                         │
│  ⚠️ 休息会：                                              │
│     - 完全恢复生命和体力                                  │
│     - 重置所有敌人                                        │
│     - 保存游戏进度                                        │
└─────────────────────────────────────────────────────────┘
```

### 4. 死亡与复活机制

```
死亡流程:
                                                    
    玩家死亡 ──→ 灵魂掉落 ──→ 重生在篝火 ──→ 决策
                                              │
                   ┌──────────────────────────┐
                   │                          │
                   ▼                          ▼
              返回拾取灵魂              放弃灵魂继续探索
              (可能再次死亡)            (安全但损失)
```

- **灵魂损失**: 死亡时失去所有携带灵魂
- **血迹拾取**: 死亡地点留下血迹，可拾取回灵魂
- **二次死亡**: 再次死亡前未拾取，灵魂永久消失
- **人性系统**: 人性道具可恢复为人形态，解锁联机功能

### 5. 装备系统

#### 武器类型

| 类型 | 特点 | 代表武器 |
|------|------|----------|
| 短剑 | 快速、低伤害 | 匕首、曲剑 |
| 直剑 | 平衡、易上手 | 长剑、阔剑 |
| 大剑 | 慢速、高伤害 | 巨剑、特大剑 |
| 枪矛 | 远程、安全 | 长枪、戟 |
| 魔杖 | 魔法伤害、远程 | 法杖、圣铃 |

#### 防具类型

| 类型 | 特点 | 代表装备 |
|------|------|----------|
| 轻甲 | 高机动、低防御 | 皮甲、旅行者装 |
| 中甲 | 平衡 | 骑士铠甲、锁子甲 |
| 重甲 | 低机动、高防御 | 岩石铠甲、洋葱套 |

#### 装备权重

- **总重量**: 影响翻滚速度
- **<30%**: 快速翻滚 (长距离)
- **30-70%**: 中等翻滚
- **>70%**: 缓慢翻滚 (短距离)
- **>100%**: 无法翻滚

---

## 🌍 世界设计

### 地图结构: 洛斯里克 (Lothric)

```
                    ┌─────────────────────┐
                    │    洛斯里克城堡      │
                    │     (最终区域)       │
                    └──────────┬──────────┘
                               │
         ┌─────────────────────┼─────────────────────┐
         │                     │                     │
         ▼                     ▼                     ▼
   ┌───────────┐        ┌───────────┐        ┌───────────┐
   │ 不死聚落  │        │ 幽邃教堂  │        │ 卡萨斯    │
   │ (第二幕)  │        │ (第三幕)  │        │ 地下墓地  │
   └─────┬─────┘        └─────┬─────┘        └─────┬─────┘
         │                     │                     │
         └─────────────────────┼─────────────────────┘
                               │
                    ┌──────────┴──────────┐
                    │                     │
                    ▼                     ▼
              ┌───────────┐        ┌───────────┐
              │ 火焰链接  │        │ 传火祭祀场│
              │ 之墓穴    │        │  (大本营) │
              │ (新手区)  │        │           │
              └───────────┘        └───────────┘
```

### 区域设计原则

1. **垂直层次**: 每个区域有多层可探索
2. **捷径连接**: 打开捷径降低死亡惩罚
3. **环境叙事**: 通过场景讲述故事
4. **隐藏区域**: 满足特定条件才能进入

### 关卡示例: 火焰链接之墓穴

```
┌─────────────────────────────────────────────────────────┐
│                   火焰链接之墓穴                         │
│                                                         │
│    ┌─────┐       ┌─────────────┐       ┌─────┐        │
│    │ 篝火 │──────→│ 起始大厅    │──────→│ 第一个│        │
│    │  #1  │       │ (教学区)    │       │ 敌人 │        │
│    └─────┘       └─────────────┘       └─────┘        │
│                        │                     │          │
│                        ▼                     ▼          │
│                  ┌───────────┐         ┌─────────┐      │
│                  │ 地下通道  │         │ 宝箱房  │      │
│                  │ (陷阱区)  │         │ (陷阱)  │      │
│                  └─────┬─────┘         └─────────┘      │
│                        │                                 │
│                        ▼                                 │
│                  ┌───────────┐                           │
│                  │ Boss房间  │                           │
│                  │ (审判者)  │                           │
│                  └─────┬─────┘                           │
│                        │                                 │
│                        ▼                                 │
│                  ┌───────────┐                           │
│                  │ 篝火 #2   │                           │
│                  └───────────┘                           │
└─────────────────────────────────────────────────────────┘
```

---

## 👾 敌人设计

### 敌人类型分类

#### 小型敌人

| 敌人 | 行为模式 | 掉落 |
|------|----------|------|
| 不死士兵 | 巡逻→发现→攻击 | 灵魂、碎片 |
| 骷髅 | 成群结队、重生 | 灵魂、骨头 |
| 大老鼠 | 伏击、毒攻击 | 解毒草 |

#### 精英敌人

| 敌人 | 行为模式 | 掉落 |
|------|----------|------|
| 黑骑士 | 高伤害、会格挡 | 武器、大量灵魂 |
| 石像鬼 | 飞行攻击、魔法 | 石像鬼尾巴 |
| 瘸腿恶魔 | AOE攻击、跳跃 | 恶魔武器 |

#### Boss设计

```
┌─────────────────────────────────────────────────────────┐
│                 Boss: 灰烬审判者                         │
│                                                         │
│  阶段1 (100%-50% HP)                                    │
│  ┌─────────────────────────────────────────────────┐   │
│  │  • 基础挥砍 (横扫/纵劈)                          │   │
│  │  • 盾牌冲锋                                      │   │
│  │  • 盾击反制                                      │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  阶段2 (50%-25% HP)                                    │
│  ┌─────────────────────────────────────────────────┐   │
│  │  • 火焰附魔武器                                  │   │
│  │  • 火焰冲刺                                      │   │
│  │  • 攻击速度提升                                  │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  阶段3 (25%-0% HP)                                     │
│  ┌─────────────────────────────────────────────────┐   │
│  │  • 混沌火焰                                      │   │
│  │  • 地面火焰波                                    │   │
│  │  • 狂暴连击                                      │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  弱点: 背后攻击、火属性抗性低                           │
└─────────────────────────────────────────────────────────┘
```

### AI行为模式

```
敌人AI状态机:

    巡逻 ──────→ 警戒 ──────→ 战斗
     │             │             │
     │             │             │
     ▼             ▼             ▼
  (移动)      (追击/包围)   (攻击/防御)
     │             │             │
     │             │             │
     └─────────────┴─────────────┘
                   │
                   ▼
               返回巡逻
             (目标丢失)
```

---

## 🎨 美术风格

### 视觉风格

- **视角**: 45度俯视角 (类似《暗黑破坏神》)
- **分辨率**: 支持 1920x1080，缩放适配
- **帧率**: 目标 60 FPS
- **色调**: 暗沉、低饱和度、暖色调光源

### 资源清单

#### 角色资源

- [ ] 主角精灵图 (8方向 × 6状态)
  - 站立、行走、奔跑、攻击、闪避、死亡
- [ ] 主角武器动画 (5种武器类型)
- [ ] 敌人精灵图 (至少8种敌人)

#### 环境资源

- [ ] 瓦片地图素材
  - 地板 (石砖、泥土、腐烂木板)
  - 墙壁 (石墙、铁栅栏、废墟)
  - 装饰 (烛台、雕像、尸体)
- [ ] 篝火动画
- [ ] 环境光照效果

#### UI资源

- [ ] 血条/体力条样式
- [ ] 菜单界面
- [ ] 物品图标 (50+)
- [ ] 字体 (哥特式风格)

#### 特效

- [ ] 武器挥砍轨迹
- [ ] 火焰效果
- [ ] 血液飞溅
- [ ] 魔法效果
- [ ] 死亡特效

---

## 💻 技术架构

### 技术栈选择

```
┌─────────────────────────────────────────────────────────┐
│                    技术架构                              │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   渲染层     │  │   游戏逻辑   │  │   数据层     │  │
│  │              │  │              │  │              │  │
│  │  HTML5 Canvas│  │  JavaScript  │  │  LocalStorage│  │
│  │  WebGL       │  │  TypeScript  │  │  JSON        │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │              构建工具和开发工具                     │  │
│  │                                                    │  │
│  │  Vite + TypeScript + ESLint + Prettier            │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 项目结构

```
dark-souls-web/
├── src/
│   ├── core/                    # 核心引擎
│   │   ├── engine.ts            # 游戏主循环
│   │   ├── renderer.ts          # 渲染引擎
│   │   ├── input.ts             # 输入管理
│   │   ├── audio.ts             # 音频系统
│   │   ├── collision.ts         # 碰撞检测
│   │   └── camera.ts            # 摄像机系统
│   │
│   ├── entities/                # 游戏实体
│   │   ├── player.ts            # 玩家类
│   │   ├── enemy.ts             # 敌人基类
│   │   ├── boss.ts              # Boss基类
│   │   ├── npc.ts               # NPC类
│   │   └── projectile.ts        # 投射物
│   │
│   ├── systems/                 # 游戏系统
│   │   ├── combat.ts            # 战斗系统
│   │   ├── inventory.ts         # 背包系统
│   │   ├── equipment.ts         # 装备系统
│   │   ├── stats.ts             # 属性系统
│   │   ├── ai.ts                # AI系统
│   │   ├── quest.ts             # 任务系统
│   │   └── save.ts              # 存档系统
│   │
│   ├── levels/                  # 关卡数据
│   │   ├── level-01.ts          # 火焰链接之墓穴
│   │   ├── level-02.ts          # 不死聚落
│   │   └── ...
│   │
│   ├── ui/                      # 用户界面
│   │   ├── hud.ts               # 游戏内HUD
│   │   ├── menu.ts              # 菜单系统
│   │   ├── inventory-ui.ts      # 背包界面
│   │   └── dialog.ts            # 对话系统
│   │
│   ├── data/                    # 游戏数据
│   │   ├── weapons.json         # 武器数据
│   │   ├── enemies.json         # 敌人数据
│   │   ├── items.json           # 物品数据
│   │   └── dialogs.json         # 对话文本
│   │
│   ├── utils/                   # 工具函数
│   │   ├── math.ts              # 数学工具
│   │   ├── random.ts            # 随机数
│   │   └── helpers.ts           # 辅助函数
│   │
│   └── main.ts                  # 入口文件
│
├── assets/                      # 静态资源
│   ├── sprites/                 # 精灵图
│   ├── tilemaps/                # 瓦片地图
│   ├── audio/                   # 音频文件
│   └── fonts/                   # 字体文件
│
├── public/                      # 静态文件
│   ├── index.html
│   └── favicon.ico
│
├── index.html                   # HTML入口
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### 核心模块设计

#### 1. 游戏引擎 (engine.ts)

```typescript
class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lastTime: number = 0;
  private entities: Entity[] = [];
  private systems: System[] = [];
  
  // 主游戏循环
  gameLoop(timestamp: number): void {
    const deltaTime = timestamp - this.lastTime;
    this.lastTime = timestamp;
    
    // 1. 处理输入
    this.input.update();
    
    // 2. 更新游戏逻辑
    this.update(deltaTime);
    
    // 3. 渲染
    this.render();
    
    // 4. 请求下一帧
    requestAnimationFrame(this.gameLoop.bind(this));
  }
  
  private update(deltaTime: number): void {
    // 更新所有系统
    for (const system of this.systems) {
      system.update(deltaTime, this.entities);
    }
    
    // 更新所有实体
    for (const entity of this.entities) {
      entity.update(deltaTime);
    }
    
    // 碰撞检测
    this.collision.check(this.entities);
  }
  
  private render(): void {
    // 清空画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // 渲染背景
    this.renderer.renderBackground(this.currentLevel);
    
    // 渲染所有实体
    for (const entity of this.entities) {
      entity.render(this.ctx, this.camera);
    }
    
    // 渲染UI
    this.ui.render(this.ctx);
  }
}
```

#### 2. 玩家类 (player.ts)

```typescript
class Player extends Entity {
  // 核心属性
  stats: PlayerStats;
  equipment: Equipment;
  inventory: Inventory;
  
  // 状态
  isAttacking: boolean = false;
  isDodging: boolean = false;
  isBlocking: boolean = false;
  
  // 战斗
  attackCombo: number = 0;
  lastAttackTime: number = 0;
  
  update(deltaTime: number): void {
    // 体力恢复
    this.recoverStamina(deltaTime);
    
    // 处理输入
    this.handleInput();
    
    // 更新状态
    this.updateState(deltaTime);
    
    // 更新动画
    this.updateAnimation(deltaTime);
    
    // 更新位置
    this.updatePosition(deltaTime);
  }
  
  handleInput(): void {
    // 移动
    if (this.input.isKeyDown('W')) this.moveUp();
    if (this.input.isKeyDown('S')) this.moveDown();
    if (this.input.isKeyDown('A')) this.moveLeft();
    if (this.input.isKeyDown('D')) this.moveRight();
    
    // 攻击
    if (this.input.isKeyPressed('J') || this.input.isMousePressed(0)) {
      this.lightAttack();
    }
    if (this.input.isKeyPressed('K') || this.input.isMousePressed(2)) {
      this.heavyAttack();
    }
    
    // 闪避
    if (this.input.isKeyPressed('Space')) {
      this.dodge();
    }
    
    // 格挡
    if (this.input.isKeyDown('L') || this.input.isKeyDown('Shift')) {
      this.block();
    }
  }
  
  lightAttack(): void {
    if (this.stats.stamina < 10 || this.isAttacking) return;
    
    this.isAttacking = true;
    this.stats.stamina -= 10;
    
    // 连击系统
    const now = Date.now();
    if (now - this.lastAttackTime < 500) {
      this.attackCombo = (this.attackCombo + 1) % 3;
    } else {
      this.attackCombo = 0;
    }
    this.lastAttackTime = now;
    
    // 执行攻击动画
    this.playAnimation(`attack_${this.attackCombo}`);
    
    // 计算伤害
    setTimeout(() => {
      this.dealDamage(this.equipment.weapon);
      this.isAttacking = false;
    }, 200); // 攻击判定延迟
  }
  
  dodge(): void {
    if (this.stats.stamina < 20 || this.isDodging) return;
    
    this.isDodging = true;
    this.stats.stamina -= 20;
    this.isInvincible = true; // 无敌帧
    
    // 根据重量计算闪避距离
    const weightRatio = this.equipment.weight / this.stats.maxWeight;
    let dodgeDistance = 100;
    if (weightRatio > 0.7) dodgeDistance = 50;
    if (weightRatio > 1.0) dodgeDistance = 0; // 无法翻滚
    
    // 执行闪避
    this.moveInDirection(this.facing, dodgeDistance);
    
    // 结束闪避
    setTimeout(() => {
      this.isDodging = false;
      this.isInvincible = false;
    }, 300); // 无敌帧持续时间
  }
}
```

#### 3. 敌人AI (ai.ts)

```typescript
class EnemyAI {
  state: 'patrol' | 'alert' | 'combat' | 'retreat' = 'patrol';
  target: Entity | null = null;
  
  patrolPoints: Vector2[] = [];
  currentPatrolIndex: number = 0;
  
  update(deltaTime: number, enemy: Enemy): void {
    switch (this.state) {
      case 'patrol':
        this.doPatrol(enemy);
        break;
      case 'alert':
        this.doAlert(enemy);
        break;
      case 'combat':
        this.doCombat(enemy);
        break;
      case 'retreat':
        this.doRetreat(enemy);
        break;
    }
    
    // 检测玩家
    this.detectPlayer(enemy);
  }
  
  detectPlayer(enemy: Enemy): void {
    const player = this.game.getPlayer();
    const distance = enemy.position.distanceTo(player.position);
    
    if (distance < enemy.detectionRange) {
      if (this.state === 'patrol') {
        this.state = 'alert';
        this.target = player;
      }
    } else {
      if (this.state === 'alert' || this.state === 'combat') {
        this.state = 'retreat';
      }
    }
  }
  
  doCombat(enemy: Enemy): void {
    if (!this.target) return;
    
    const distance = enemy.position.distanceTo(this.target.position);
    
    // 攻击范围判断
    if (distance < enemy.attackRange) {
      // 随机选择攻击模式
      if (Math.random() < 0.7) {
        this.performAttack(enemy);
      } else {
        this.performCombo(enemy);
      }
    } else {
      // 追击
      this.moveToward(enemy, this.target.position);
    }
    
    // 格挡判断
    if (this.target.isAttacking && Math.random() < 0.5) {
      this.performBlock(enemy);
    }
  }
  
  performAttack(enemy: Enemy): void {
    enemy.isAttacking = true;
    enemy.playAnimation('attack');
    
    // 延迟判定
    setTimeout(() => {
      if (this.target) {
        enemy.dealDamageTo(this.target);
      }
      enemy.isAttacking = false;
    }, enemy.attackDelay);
  }
}
```

#### 4. 碰撞系统 (collision.ts)

```typescript
class CollisionSystem {
  check(entities: Entity[]): void {
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const a = entities[i];
        const b = entities[j];
        
        if (this.isColliding(a, b)) {
          this.resolveCollision(a, b);
          this.onCollision(a, b);
        }
      }
    }
  }
  
  isColliding(a: Entity, b: Entity): boolean {
    // AABB碰撞检测
    return (
      a.bounds.x < b.bounds.x + b.bounds.width &&
      a.bounds.x + a.bounds.width > b.bounds.x &&
      a.bounds.y < b.bounds.y + b.bounds.height &&
      a.bounds.y + a.bounds.height > b.bounds.y
    );
  }
  
  resolveCollision(a: Entity, b: Entity): void {
    // 计算重叠区域
    const overlapX = Math.min(
      a.bounds.x + a.bounds.width - b.bounds.x,
      b.bounds.x + b.bounds.width - a.bounds.x
    );
    const overlapY = Math.min(
      a.bounds.y + a.bounds.height - b.bounds.y,
      b.bounds.y + b.bounds.height - a.bounds.y
    );
    
    // 根据实体类型处理
    if (a instanceof Player && b instanceof Enemy) {
      // 玩家与敌人碰撞 - 可能触发伤害
    } else if (a instanceof Player && b instanceof Wall) {
      // 玩家与墙壁碰撞 - 阻止移动
      this.pushBack(a, overlapX, overlapY);
    }
  }
}
```

---

## 📅 开发阶段

### 阶段一: 基础框架 (2周)

#### 目标

- ✅ 搭建开发环境
- ✅ 实现游戏主循环
- ✅ 创建基础渲染系统
- ✅ 实现输入处理

#### 任务清单

- [ ] 初始化项目 (Vite + TypeScript)
- [ ] 创建Canvas渲染引擎
- [ ] 实现游戏主循环 (60 FPS)
- [ ] 添加键盘/鼠标输入处理
- [ ] 实现摄像机系统
- [ ] 创建基础场景管理

#### 交付物

- 可运行的空白游戏窗口
- 输入响应测试

---

### 阶段二: 核心战斗 (3周)

#### 目标

- ✅ 实现玩家移动和攻击
- ✅ 创建基础敌人
- ✅ 实现碰撞检测
- ✅ 添加体力系统

#### 任务清单

- [ ] 创建玩家精灵和动画
- [ ] 实现8方向移动
- [ ] 添加轻攻击/重攻击
- [ ] 实现体力系统
- [ ] 创建闪避机制 (含无敌帧)
- [ ] 实现格挡系统
- [ ] 创建第一个敌人类型
- [ ] 实现敌人AI (巡逻/追击/攻击)
- [ ] 添加碰撞检测

#### 交付物

- 可控制的玩家角色
- 可战斗的敌人
- 基础战斗循环

---

### 阶段三: 游戏系统 (3周)

#### 目标

- ✅ 实现属性和升级系统
- ✅ 创建装备系统
- ✅ 添加物品和背包
- ✅ 实现存档功能

#### 任务清单

- [ ] 设计属性系统 (6大属性)
- [ ] 实现升级机制
- [ ] 创建武器系统 (5种类型)
- [ ] 实现防具系统
- [ ] 添加物品拾取
- [ ] 创建背包界面
- [ ] 实现装备界面
- [ ] 添加存档/读档功能

#### 交付物

- 完整的角色成长系统
- 可切换的装备
- 持久化存档

---

### 阶段四: 关卡设计 (3周)

#### 目标

- ✅ 创建第一个完整关卡
- ✅ 实现篝火系统
- ✅ 添加环境互动
- ✅ 设计第一个Boss

#### 任务清单

- [ ] 创建瓦片地图系统
- [ ] 设计火焰链接之墓穴
- [ ] 添加环境道具
- [ ] 创建陷阱系统
- [ ] 实现篝火功能
- [ ] 设计Boss: 灰烬审判者
- [ ] 实现Boss多阶段战斗
- [ ] 添加捷径系统

#### 交付物

- 完整可玩的第一关
- Boss战体验
- 篝火休息机制

---

### 阶段五: 打磨和内容 (2周)

#### 目标

- ✅ 完善UI界面
- ✅ 添加音效和音乐
- ✅ 创建第二个关卡
- ✅ 优化性能

#### 任务清单

- [ ] 设计游戏HUD
- [ ] 创建主菜单
- [ ] 添加对话系统
- [ ] 寻找/创作音效资源
- [ ] 添加背景音乐
- [ ] 设计不死聚落关卡
- [ ] 性能优化 (精灵批处理)
- [ ] 添加粒子效果

#### 交付物

- 完整的游戏体验
- 两个可玩关卡
- 背景音乐和音效

---

### 阶段六: 测试和发布 (1周)

#### 目标

- ✅ 修复Bug
- ✅ 平衡游戏难度
- ✅ 部署上线

#### 任务清单

- [ ] 全面测试
- [ ] 修复已知Bug
- [ ] 平衡敌人数值
- [ ] 平衡升级曲线
- [ ] 添加新手引导
- [ ] 部署到服务器
- [ ] 创建README文档

#### 交付物

- 可发布的完整游戏
- 项目文档

---

## 🎯 里程碑

```
┌─────────────────────────────────────────────────────────┐
│                    项目时间线                             │
│                                                         │
│  Week 1-2    ████░░░░░░░░░░░░░░  基础框架               │
│  Week 3-5    ████████░░░░░░░░░░  核心战斗               │
│  Week 6-8    ████████████░░░░░░  游戏系统               │
│  Week 9-11   ████████████████░░  关卡设计               │
│  Week 12-13  ██████████████████  打磨和内容             │
│  Week 14     ██████████████████  测试发布               │
│                                                         │
│  预计总工期: 14周 (约3.5个月)                           │
└─────────────────────────────────────────────────────────┘
```

---

## 📊 风险评估与应对

### 技术风险

| 风险 | 可能性 | 影响 | 应对策略 |
|------|--------|------|----------|
| 性能问题 | 中 | 高 | 精灵批处理、空间分区优化 |
| 碰撞检测复杂 | 中 | 中 | 简化碰撞体、使用成熟算法 |
| 动画系统困难 | 低 | 中 | 使用状态机、简化动画 |

### 内容风险

| 风险 | 可能性 | 影响 | 应对策略 |
|------|--------|------|----------|
| 美术资源不足 | 高 | 高 | 使用免费资源、简化风格 |
| 关卡设计耗时 | 中 | 中 | 模块化设计、复用素材 |
| 游戏平衡困难 | 中 | 中 | 数据驱动、快速迭代 |

### 应对措施

1. **MVP优先**: 先完成最小可玩版本
2. **资源替代**: 使用占位符资源，后期替换
3. **快速迭代**: 小步快跑，持续测试

---

## 🛠️ 开发工具

### 必需工具

- **编辑器**: VS Code
- **版本控制**: Git
- **包管理**: npm / pnpm
- **构建工具**: Vite

### 推荐工具

- **精灵图制作**: Aseprite / Piskel (免费)
- **地图编辑**: Tiled Map Editor
- **音效工具**: BFXR / Audacity
- **性能分析**: Chrome DevTools

---

## 📚 参考资源

### 游戏参考

- Dark Souls 系列 (战斗设计、世界设计)
- Hyper Light Drifter (2D动作参考)
- Dead Cells (Roguelike元素参考)
- Salt and Sanctuary (2D类魂参考)

### 技术参考

- [HTML5 Canvas 游戏开发](https://developer.mozilla.org/en-US/docs/Games/Techniques/2D_collision_detection)
- [Game Programming Patterns](https://gameprogrammingpatterns.com/)
- [TypeScript 游戏开发](https://www.typescriptlang.org/)

### 免费资源

- [itch.io - 游戏素材](https://itch.io/game-assets/free)
- [OpenGameArt - 开源游戏艺术](https://opengameart.org/)
- [Freesound - 免费音效](https://freesound.org/)

---

## ✅ 第一步行动

### 立即开始

1. **初始化项目**

   ```bash
   npm create vite@latest dark-souls-web -- --template vanilla-ts
   cd dark-souls-web
   npm install
   ```

2. **创建基础结构**

   ```
   src/
   ├── core/
   ├── entities/
   ├── systems/
   └── main.ts
   ```

3. **实现第一个功能**
   - 创建游戏Canvas
   - 实现主循环
   - 添加玩家移动

---

## 📝 最终交付物

### 功能完整性

- [ ] 玩家可自由移动
- [ ] 战斗系统完整可玩
- [ ] 至少1个完整关卡
- [ ] 1个Boss战斗
- [ ] 角色成长系统
- [ ] 装备系统
- [ ] 篝火存档
- [ ] 背景音乐和音效
- [ ] 主菜单和UI

### 技术指标

- [ ] 稳定60 FPS
- [ ] 无明显Bug
- [ ] 响应式设计
- [ ] 本地存档正常

### 文档

- [ ] README.md
- [ ] 代码注释
- [ ] 开发日志

---

*"赞美太阳！" ☀️*

**项目开始日期**: 待定  
**预计完成日期**: 开始后14周  
**项目负责人**: 开发者  

---

*本文档将随项目进展持续更新。*
