import Link from 'next/link'
import type { Article } from '@/lib/types'

const difficultyLabel: Record<string, string> = {
  beginner: '입문',
  intermediate: '중급',
  advanced: '고급',
}

const difficultyColor: Record<string, string> = {
  beginner: 'bg-green-900 text-green-300',
  intermediate: 'bg-yellow-900 text-yellow-300',
  advanced: 'bg-red-900 text-red-300',
}

interface ArticleCardProps {
  article: Article
  questId?: string
  questCompleted?: boolean
}

export default function ArticleCard({ article, questId, questCompleted }: ArticleCardProps) {
  const readingMin = Math.ceil(article.reading_time_sec / 60)

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <span className="text-xs font-medium text-blue-400">{article.category.toUpperCase()}</span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${difficultyColor[article.difficulty]}`}>
          {difficultyLabel[article.difficulty]}
        </span>
        <span className="text-xs text-slate-500">{readingMin}분</span>
        <span className="text-xs text-slate-600 ml-auto">{article.published_at}</span>
      </div>
      <h3 className="text-white font-bold leading-snug">{article.title}</h3>
      <p className="text-slate-400 text-sm mt-1.5 leading-relaxed">{article.summary}</p>
      {questId && (
        <div className="mt-3 pt-3 border-t border-slate-700">
          <Link
            href={`/quest/${questId}`}
            className={`inline-flex items-center gap-2 text-sm font-semibold transition-colors ${
              questCompleted
                ? 'text-green-400'
                : 'text-amber-400 hover:text-amber-300'
            }`}
          >
            {questCompleted ? '✓ 퀘스트 완료' : '▶ 퀘스트 시작하기'}
          </Link>
        </div>
      )}
    </div>
  )
}
