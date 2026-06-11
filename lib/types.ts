export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
export type StepType = 'multiple_choice' | 'scenario_choice' | 'havruta'
export type QuestStatus = 'locked' | 'available' | 'in_progress' | 'completed'
export type PlayStyle = 'observer' | 'explorer' | 'analyst'

export interface HavrutaTurn {
  role: 'ai' | 'user'
  content: string
}

export interface Article {
  id: string
  title: string
  summary: string
  published_at: string
  difficulty: Difficulty
  category: string
  concepts: string[]
  quest_ids: string[]
  reading_time_sec: number
}

export interface Choice {
  id: string
  text: string
  effect?: string
}

export interface QuestStep {
  id: string
  quest_id: string
  order: number
  type: StepType
  context?: string
  question?: string
  choices?: Choice[]
  correct_id?: string | null
  outcome_by_choice?: Record<string, string>
  xp: number
  explanation?: string
  hint?: string
  // havruta-only fields
  havruta_level?: 1 | 2 | 3
  opening_question?: string
  min_turns?: number
  max_turns?: number
  conclusion_prompt?: string
  xp_per_turn?: number
  xp_conclusion?: number
  system_prompt?: string
}

export interface XPReward {
  completion: number
  perfect_score: number
  perspective_written: number
}

export interface UnlockCondition {
  type: 'required_quest'
  required_quest_id: string
}

export interface Quest {
  id: string
  article_id: string
  concept_id: string
  title: string
  narrative_intro: string
  difficulty: Difficulty
  steps: QuestStep[]
  trial_steps?: TrialStep[]
  xp_reward: XPReward
  concept_card_id: string
  unlock_condition?: UnlockCondition
}

export interface MasteryLevel {
  level: number
  label: string
  unlock_xp: number
}

export interface ConceptCard {
  id: string
  name: string
  full_name: string
  definition: string
  formula: string | null
  analogy: string
  mastery_levels: MasteryLevel[]
}

export interface TrialStep {
  id: string
  goal: string
  context?: string
  question: string
  choices: { id: string; text: string }[]
  correct_id: string
}

export function calcStars(score: number): number {
  if (score >= 5) return 3
  if (score === 4) return 2
  if (score === 3) return 1
  return 0
}

export interface StepResult {
  step_id: string
  chosen_id: string
  xp: number
}

export interface QuestResult {
  status: QuestStatus
  completed_at: string
  step_results: StepResult[]
  havruta_turns?: HavrutaTurn[]
  conclusion?: string
  xp_earned: number
  trial_completed?: boolean
  trial_best_score?: number
  trial_best_stars?: number
}

export interface UserProgress {
  xp: number
  level: number
  streak: number
  play_style: PlayStyle | null
  completed_quests: string[]
  unlocked_cards: string[]
  quest_results: Record<string, QuestResult>
}

export const LEVEL_TABLE = [
  { level: 1, label: '경제 입문자', xp: 0 },
  { level: 2, label: '경제 관찰자', xp: 100 },
  { level: 3, label: '경제 탐험가', xp: 250 },
  { level: 4, label: '시장 분석가', xp: 500 },
  { level: 5, label: '투자 전략가', xp: 1000 },
] as const

export function calcLevel(xp: number) {
  let current: (typeof LEVEL_TABLE)[number] = LEVEL_TABLE[0]
  for (const l of LEVEL_TABLE) {
    if (xp >= l.xp) current = l
    else break
  }
  return current
}

export function nextLevelInfo(xp: number) {
  for (let i = 0; i < LEVEL_TABLE.length - 1; i++) {
    if (xp < LEVEL_TABLE[i + 1].xp) return LEVEL_TABLE[i + 1]
  }
  return null
}
