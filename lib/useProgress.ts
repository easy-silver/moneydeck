'use client'

import type { UserProgress, QuestResult, PlayStyle } from './types'
import { calcLevel } from './types'

const KEY = 'moneydeck_progress'

const defaultProgress: UserProgress = {
  xp: 0,
  level: 1,
  streak: 0,
  play_style: null,
  completed_quests: [],
  unlocked_cards: [],
  quest_results: {},
}

function get(): UserProgress {
  if (typeof window === 'undefined') return defaultProgress
  try {
    const s = localStorage.getItem(KEY)
    return s ? { ...defaultProgress, ...JSON.parse(s) } : defaultProgress
  } catch {
    return defaultProgress
  }
}

function put(p: UserProgress): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(KEY, JSON.stringify(p))
}

export function useProgress() {
  const addXP = (amount: number) => {
    const p = get()
    const newXP = p.xp + amount
    put({ ...p, xp: newXP, level: calcLevel(newXP).level })
  }

  const saveQuestResult = (questId: string, result: QuestResult) => {
    const p = get()
    const completed = p.completed_quests.includes(questId)
      ? p.completed_quests
      : [...p.completed_quests, questId]
    put({
      ...p,
      completed_quests: completed,
      quest_results: { ...p.quest_results, [questId]: result },
    })
  }

  const unlockCard = (cardId: string) => {
    const p = get()
    if (!p.unlocked_cards.includes(cardId)) {
      put({ ...p, unlocked_cards: [...p.unlocked_cards, cardId] })
    }
  }

  const setPlayStyle = (style: PlayStyle) => {
    put({ ...get(), play_style: style })
  }

  const getProgress = () => get()
  const isQuestCompleted = (questId: string) => get().completed_quests.includes(questId)

  return { addXP, saveQuestResult, unlockCard, setPlayStyle, getProgress, isQuestCompleted }
}
