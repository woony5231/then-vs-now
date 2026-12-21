import { useState } from 'react'
import type { Quiz } from '../lib/extras'
import { burst } from '../lib/confetti'

/** 결과를 보기 전에 "그해 얼마였을까요?"를 맞혀 본다 */
export function QuizBox({ quiz, reduced }: { quiz: Quiz; reduced: boolean }) {
  const [picked, setPicked] = useState<number | null>(null)
  const done = picked !== null
  const right = picked === quiz.answer
  return (
    <section className="quiz" aria-label="맞혀 보기">
      <p className="quiz-kicker">먼저 맞혀 볼까요?</p>
      <h2>{quiz.question}</h2>
      <div className="quiz-options">
        {quiz.options.map((o, i) => (
          <button
            key={o}
            type="button"
            disabled={done}
            className={done ? (i === quiz.answer ? 'opt right' : i === picked ? 'opt wrong' : 'opt') : 'opt'}
            onClick={() => {
              setPicked(i)
              if (i === quiz.answer && !reduced) burst(false)
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <p className="quiz-result" role="status">
        {done && (right ? `정답이에요! ${quiz.reveal}` : `아쉬워요. ${quiz.reveal}`)}
      </p>
    </section>
  )
}
