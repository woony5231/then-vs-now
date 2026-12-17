/** 큰 연도, 나이, 진행 막대 */
export function Timeline({ from, year, progress, done, onReplay }: {
  from: number
  year: number
  progress: number
  done: boolean
  onReplay: () => void
}) {
  const age = year - from
  return (
    <section className="timeline" aria-label="시간 재생">
      <p className="big-year" aria-live="off">{year}</p>
      <p className="age">{age === 0 ? '태어난 해' : `${age}살이 되던 해`}</p>
      <div className="bar" aria-hidden="true">
        <i style={{ width: `${progress * 100}%` }} />
      </div>
      {done && (
        <button type="button" className="replay" onClick={onReplay}>
          다시 재생
        </button>
      )}
    </section>
  )
}
