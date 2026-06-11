import type { Player } from '../entities/player';
import type { InputManager } from '../core/input';
import { EquipmentSystem, getWeaponData } from '../systems/equipment';
import { InventorySystem } from '../systems/inventory';

export interface TeleportDestination {
  id: string;
  name: string;
  levelId: string;
}

/** 篝火菜单 — 休息/升级/强化武器/传送/离开 */
export class BonfireUI {
  isActive: boolean = false;
  private selectedOption: number = 0;
  private options = ['休息', '升级', '强化武器', '传送', '离开'];

  // 升级子菜单
  private showUpgrade: boolean = false;
  private selectedStat: number = 0;
  private stats = ['生命力', '持久力', '力气', '敏捷', '智力', '信仰'];
  private statKeys = ['vitality', 'endurance', 'strength', 'dexterity', 'intelligence', 'faith'] as const;

  // 传送子菜单
  private showTeleport: boolean = false;
  private selectedBonfire: number = 0;
  private bonfires: TeleportDestination[] = [];

  // 强化子菜单
  private showReinforce: boolean = false;
  private selectedReinforceSlot: number = 0; // 0=weapon1, 1=weapon2

  onRest: (() => void) | null = null;
  onTeleport: ((bonfire: TeleportDestination) => void) | null = null;

  open(): void {
    this.isActive = true;
    this.selectedOption = 0;
    this.showUpgrade = false;
    this.showTeleport = false;
    this.showReinforce = false;
  }

  setBonfires(bonfires: TeleportDestination[]): void {
    this.bonfires = bonfires;
  }

  close(): void {
    this.isActive = false;
    this.showUpgrade = false;
    this.showTeleport = false;
    this.showReinforce = false;
  }

  update(input: InputManager, player: Player): void {
    if (!this.isActive) return;

    if (input.isKeyPressed('Escape')) {
      if (this.showUpgrade) {
        this.showUpgrade = false;
      } else if (this.showTeleport) {
        this.showTeleport = false;
      } else if (this.showReinforce) {
        this.showReinforce = false;
      } else {
        this.close();
      }
      return;
    }

    if (this.showUpgrade) {
      this.updateUpgrade(input, player);
      return;
    }

    if (this.showTeleport) {
      this.updateTeleport(input);
      return;
    }

    if (this.showReinforce) {
      this.updateReinforce(input, player);
      return;
    }

    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedOption = (this.selectedOption - 1 + this.options.length) % this.options.length;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedOption = (this.selectedOption + 1) % this.options.length;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      this.selectOption(player);
    }
  }

  private selectOption(player: Player): void {
    switch (this.selectedOption) {
      case 0: // 休息
        this.onRest?.();
        this.close();
        break;
      case 1: // 升级
        this.showUpgrade = true;
        this.selectedStat = 0;
        break;
      case 2: // 强化武器
        this.showReinforce = true;
        this.selectedReinforceSlot = 0;
        break;
      case 3: // 传送
        if (this.bonfires.length > 0) {
          this.showTeleport = true;
          this.selectedBonfire = 0;
        }
        break;
      case 4: // 离开
        this.close();
        break;
    }
  }

  private updateUpgrade(input: InputManager, player: Player): void {
    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedStat = (this.selectedStat - 1 + this.stats.length) % this.stats.length;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedStat = (this.selectedStat + 1) % this.stats.length;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      const key = this.statKeys[this.selectedStat];
      player.levelUp(key as any);
    }
  }

  private updateTeleport(input: InputManager): void {
    if (this.bonfires.length === 0) return;

    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedBonfire = (this.selectedBonfire - 1 + this.bonfires.length) % this.bonfires.length;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedBonfire = (this.selectedBonfire + 1) % this.bonfires.length;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      const dest = this.bonfires[this.selectedBonfire];
      if (dest) {
        this.onTeleport?.(dest);
        this.close();
      }
    }
  }

  private updateReinforce(input: InputManager, player: Player): void {
    // 在两个武器槽之间切换
    if (input.isKeyPressed('ArrowLeft') || input.isKeyPressed('KeyA') ||
        input.isKeyPressed('ArrowRight') || input.isKeyPressed('KeyD')) {
      this.selectedReinforceSlot = this.selectedReinforceSlot === 0 ? 1 : 0;
    }
    if (input.isKeyPressed('ArrowUp') || input.isKeyPressed('KeyW')) {
      this.selectedReinforceSlot = 0;
    }
    if (input.isKeyPressed('ArrowDown') || input.isKeyPressed('KeyS')) {
      this.selectedReinforceSlot = 1;
    }
    if (input.isKeyPressed('Enter') || input.isKeyPressed('Space')) {
      const slot = this.selectedReinforceSlot === 0 ? 'weapon1' : 'weapon2';
      const weaponId = player.equipment[slot];
      if (weaponId) {
        EquipmentSystem.reinforceWeapon(player, weaponId);
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, width: number, height: number, player: Player): void {
    if (!this.isActive) return;

    // 半透明背景
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, width, height);

    const panelW = 500;
    const panelH = 400;
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    // 面板
    ctx.fillStyle = '#1a1510';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = '#886622';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    // 标题
    ctx.font = 'bold 22px serif';
    ctx.fillStyle = '#cc8822';
    ctx.textAlign = 'center';
    ctx.fillText('篝火', width / 2, panelY + 35);

    // 装饰线
    ctx.strokeStyle = '#553311';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(panelX + 20, panelY + 48);
    ctx.lineTo(panelX + panelW - 20, panelY + 48);
    ctx.stroke();

    if (this.showUpgrade) {
      this.renderUpgradeMenu(ctx, panelX, panelY + 60, panelW, panelH - 60, player);
    } else if (this.showReinforce) {
      this.renderReinforceMenu(ctx, panelX, panelY + 60, panelW, panelH - 60, player);
    } else if (this.showTeleport) {
      this.renderTeleportMenu(ctx, panelX, panelY + 60, panelW, panelH - 60);
    } else {
      this.renderMainMenu(ctx, panelX, panelY + 60, panelW, panelH - 60);
    }

    ctx.textAlign = 'left';
  }

  private renderMainMenu(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    for (let i = 0; i < this.options.length; i++) {
      const oy = y + 40 + i * 50;
      const isSelected = i === this.selectedOption;

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.1)';
        ctx.fillRect(x + 40, oy - 18, w - 80, 36);
      }

      ctx.font = isSelected ? 'bold 18px serif' : '17px serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#886644';
      ctx.textAlign = 'center';
      ctx.fillText(this.options[i], x + w / 2, oy + 5);
    }

    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ 选择  Enter 确认  Esc 关闭', x + w / 2, y + h - 15);
  }

  private renderUpgradeMenu(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number,
    player: Player
  ): void {
    // 返回提示
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#888';
    ctx.textAlign = 'left';
    ctx.fillText('← Esc 返回', x + 20, y + 15);

    // 灵魂数
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#dda520';
    ctx.textAlign = 'right';
    ctx.fillText(`灵魂: ${player.stats.heldSouls}`, x + w - 20, y + 15);

    // 等级
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cc8822';
    ctx.fillText(`等级: ${player.stats.level}  (升级需要 ${player.getLevelUpCost()} 灵魂)`, x + w / 2, y + 40);

    // 属性列表
    const statStartY = y + 65;
    for (let i = 0; i < this.stats.length; i++) {
      const sy = statStartY + i * 40;
      const isSelected = i === this.selectedStat;
      const key = this.statKeys[i];
      const currentVal = (player.stats as any)[key] as number;

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.1)';
        ctx.fillRect(x + 20, sy - 10, w - 40, 32);
      }

      // 属性名
      ctx.font = isSelected ? 'bold 15px sans-serif' : '14px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(this.stats[i], x + 30, sy + 8);

      // 当前值
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fff';
      ctx.fillText(`${currentVal}`, x + w - 80, sy + 8);

      // 升级预览
      if (isSelected && player.canLevelUp()) {
        ctx.fillStyle = '#66aa66';
        ctx.fillText(`→ ${currentVal + 1}`, x + w - 30, sy + 8);
      }
    }

    // 提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ 选择属性  Enter 升级  Esc 返回', x + w / 2, y + h - 15);
  }

  private renderTeleportMenu(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number
  ): void {
    // 返回提示
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#888';
    ctx.textAlign = 'left';
    ctx.fillText('← Esc 返回', x + 20, y + 15);

    // 标题
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#cc8822';
    ctx.textAlign = 'center';
    ctx.fillText('选择传送目的地', x + w / 2, y + 40);

    if (this.bonfires.length === 0) {
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#666';
      ctx.fillText('暂无可用篝火', x + w / 2, y + 80);
      return;
    }

    // 篝火列表
    const listStartY = y + 65;
    for (let i = 0; i < this.bonfires.length; i++) {
      const by = listStartY + i * 48;
      const isSelected = i === this.selectedBonfire;
      const bonfire = this.bonfires[i];

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.1)';
        ctx.fillRect(x + 20, by - 10, w - 40, 32);
      }

      ctx.font = isSelected ? 'bold 15px sans-serif' : '14px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(`🔥 ${bonfire.name}`, x + 30, by + 8);

      // 显示关卡名称
      const levelNames: Record<string, string> = {
        'level-01': '火焰链接之墓穴',
        'level-02': '不死聚落',
        'level-03': '幽邃教堂',
        'level-04': '卡萨斯地下墓地',
        'level-05': '洛斯里克城堡',
        'level-hub': '传火祭祀场',
      };
      const levelName = levelNames[bonfire.levelId] ?? bonfire.levelId;
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#666';
      ctx.fillText(`  ${levelName}`, x + 30, by + 22);
    }

    // 提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ 选择篝火  Enter 传送  Esc 返回', x + w / 2, y + h - 15);
  }

  private renderReinforceMenu(
    ctx: CanvasRenderingContext2D,
    x: number, y: number, w: number, h: number,
    player: Player
  ): void {
    // 返回提示
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#888';
    ctx.textAlign = 'left';
    ctx.fillText('← Esc 返回', x + 20, y + 15);

    // 楔形石碎片数量
    const shardCount = InventorySystem.getItemCount(player.inventory, 'titanite-shard');
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#dda520';
    ctx.textAlign = 'right';
    ctx.fillText(`楔形石碎片: ${shardCount}`, x + w - 20, y + 15);

    // 标题
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cc8822';
    ctx.fillText('强化武器', x + w / 2, y + 40);

    // 两个武器槽
    const slots: Array<{ label: string; key: 'weapon1' | 'weapon2' }> = [
      { label: '武器1', key: 'weapon1' },
      { label: '武器2', key: 'weapon2' },
    ];

    for (let i = 0; i < slots.length; i++) {
      const sy = y + 70 + i * 100;
      const isSelected = i === this.selectedReinforceSlot;
      const weaponId = player.equipment[slots[i].key];

      if (isSelected) {
        ctx.fillStyle = 'rgba(200,150,50,0.1)';
        ctx.fillRect(x + 20, sy - 5, w - 40, 85);
      }

      ctx.font = isSelected ? 'bold 14px sans-serif' : '13px sans-serif';
      ctx.fillStyle = isSelected ? '#ffcc44' : '#aaa';
      ctx.textAlign = 'left';
      ctx.fillText(`[${slots[i].label}]`, x + 30, sy + 15);

      if (!weaponId) {
        ctx.fillStyle = '#555';
        ctx.fillText('— 未装备 —', x + 100, sy + 15);
        continue;
      }

      const weapon = getWeaponData(weaponId);
      if (!weapon) continue;

      const level = EquipmentSystem.getWeaponReinforceLevel(player, weaponId);
      const currentDmg = EquipmentSystem.getWeaponDamageWithReinforce(player, weaponId);

      // 武器名+等级
      ctx.fillStyle = '#ddd';
      ctx.fillText(`${weapon.name} +${level}`, x + 100, sy + 15);

      // 当前伤害
      ctx.fillStyle = '#aaa';
      ctx.fillText(`伤害: ${currentDmg}`, x + 30, sy + 40);

      if (level < 10) {
        const cost = EquipmentSystem.getReinforceCost(level);
        const newDmg = Math.floor(weapon.damage * (1 + (level + 1) * 0.1));

        // 强化后伤害
        ctx.fillStyle = '#66aa66';
        ctx.fillText(`→ ${newDmg}`, x + 120, sy + 40);

        // 消耗
        ctx.textAlign = 'right';
        ctx.fillStyle = shardCount >= cost ? '#dda520' : '#cc4444';
        ctx.fillText(`需要: 楔形石碎片 ×${cost}`, x + w - 30, sy + 40);
      } else {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#cc8822';
        ctx.fillText('已满级 (+10)', x + w - 30, sy + 40);
      }

      ctx.textAlign = 'left';
    }

    // 提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ 选择武器  Enter 强化  Esc 返回', x + w / 2, y + h - 15);
  }
}
