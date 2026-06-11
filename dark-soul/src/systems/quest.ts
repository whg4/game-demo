import type { GameEngine } from '../core/engine';

export interface QuestObjective {
  id: string;
  type: 'kill' | 'collect' | 'reach' | 'talk';
  target: string;
  current: number;
  required: number;
  description: string;
}

export interface Quest {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'completed' | 'failed';
  objectives: QuestObjective[];
  rewards: { souls?: number; items?: string[] };
}

/** 任务系统 — 任务跟踪、目标更新、完成回调 */
export class QuestSystem {
  private quests: Map<string, Quest> = new Map();
  private completedQuests: Set<string> = new Set();

  onQuestComplete: ((quest: Quest) => void) | null = null;
  onObjectiveUpdate: ((quest: Quest, objective: QuestObjective) => void) | null = null;

  /** 添加新任务 */
  addQuest(quest: Quest): void {
    if (this.completedQuests.has(quest.id)) return;
    this.quests.set(quest.id, { ...quest });
  }

  /** 获取任务 */
  getQuest(id: string): Quest | null {
    return this.quests.get(id) ?? null;
  }

  /** 获取所有活跃任务 */
  getActiveQuests(): Quest[] {
    return Array.from(this.quests.values()).filter(q => q.status === 'active');
  }

  /** 获取已完成任务 */
  getCompletedQuests(): string[] {
    return Array.from(this.completedQuests);
  }

  /** 更新击杀目标 */
  reportKill(enemyId: string): void {
    for (const quest of this.quests.values()) {
      if (quest.status !== 'active') continue;
      for (const obj of quest.objectives) {
        if (obj.type === 'kill' && obj.target === enemyId && obj.current < obj.required) {
          obj.current++;
          this.onObjectiveUpdate?.(quest, obj);
          this.checkCompletion(quest);
        }
      }
    }
  }

  /** 更新收集目标 */
  reportCollect(itemId: string): void {
    for (const quest of this.quests.values()) {
      if (quest.status !== 'active') continue;
      for (const obj of quest.objectives) {
        if (obj.type === 'collect' && obj.target === itemId && obj.current < obj.required) {
          obj.current++;
          this.onObjectiveUpdate?.(quest, obj);
          this.checkCompletion(quest);
        }
      }
    }
  }

  /** 更新到达目标 */
  reportReach(areaId: string): void {
    for (const quest of this.quests.values()) {
      if (quest.status !== 'active') continue;
      for (const obj of quest.objectives) {
        if (obj.type === 'reach' && obj.target === areaId && obj.current < obj.required) {
          obj.current = obj.required;
          this.onObjectiveUpdate?.(quest, obj);
          this.checkCompletion(quest);
        }
      }
    }
  }

  /** 更新对话目标 */
  reportTalk(npcId: string): void {
    for (const quest of this.quests.values()) {
      if (quest.status !== 'active') continue;
      for (const obj of quest.objectives) {
        if (obj.type === 'talk' && obj.target === npcId && obj.current < obj.required) {
          obj.current = obj.required;
          this.onObjectiveUpdate?.(quest, obj);
          this.checkCompletion(quest);
        }
      }
    }
  }

  /** 检查任务是否完成 */
  private checkCompletion(quest: Quest): void {
    const allDone = quest.objectives.every(obj => obj.current >= obj.required);
    if (allDone) {
      quest.status = 'completed';
      this.completedQuests.add(quest.id);
      this.onQuestComplete?.(quest);
    }
  }

  /** 获取任务进度文本 */
  getQuestProgress(questId: string): string[] {
    const quest = this.quests.get(questId);
    if (!quest) return [];
    return quest.objectives.map(obj =>
      `${obj.description}: ${obj.current}/${obj.required} ${obj.current >= obj.required ? '✓' : ''}`
    );
  }
}

// ── 预定义任务 ──

export function createDefaultQuests(): Quest[] {
  return [
    {
      id: 'quest-defeat-ash-judge',
      name: '灰烬审判',
      description: '击败灰烬审判者，通过第一关考验。',
      status: 'active',
      objectives: [
        { id: 'obj-1', type: 'kill', target: 'ash-judge', current: 0, required: 1, description: '击败灰烬审判者' },
      ],
      rewards: { souls: 1000, items: ['titanite-shard'] },
    },
    {
      id: 'quest-collect-titanite',
      name: '楔形石收集',
      description: '收集楔形石碎片用于武器强化。',
      status: 'active',
      objectives: [
        { id: 'obj-2', type: 'collect', target: 'titanite-shard', current: 0, required: 5, description: '收集楔形石碎片' },
      ],
      rewards: { souls: 500 },
    },
    {
      id: 'quest-talk-firekeeper',
      name: '防火女的指引',
      description: '与防火女对话，了解传火的使命。',
      status: 'active',
      objectives: [
        { id: 'obj-3', type: 'talk', target: 'firekeeper', current: 0, required: 1, description: '与防火女对话' },
      ],
      rewards: { souls: 200 },
    },
    {
      id: 'quest-defeat-crystal-sage',
      name: '结晶之谜',
      description: '击败结晶老者，揭开不死聚落的秘密。',
      status: 'active',
      objectives: [
        { id: 'obj-4', type: 'kill', target: 'crystal-sage', current: 0, required: 1, description: '击败结晶老者' },
      ],
      rewards: { souls: 2000, items: ['sage-staff'] },
    },
    {
      id: 'quest-defeat-twin-princes',
      name: '传火之路',
      description: '击败双王子，完成传火使命。',
      status: 'active',
      objectives: [
        { id: 'obj-5', type: 'kill', target: 'twin-princes', current: 0, required: 1, description: '击败双王子' },
      ],
      rewards: { souls: 5000 },
    },
  ];
}
