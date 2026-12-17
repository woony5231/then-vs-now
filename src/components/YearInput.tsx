import { useState } from 'react'

const CHIPS = [1960, 1970, 1980, 1990, 2000, 2010]

/** "몇 년생이세요?" 입력칸과 연도 칩 */
export function YearInput({ min, max, value, onPick, size = 'large' }: {
  min: number
  max: number
  value: number | null
  onPick: (y: number) => void
  size?: 'large' | 'small'
}) {
  const [text, setText] = useState(value ? String(value) : '')
  const [error, setError] = useState('')

  const submit = (raw: string) => {
    const t = raw.trim()
    if (!/^\d{4}$/.test(t)) return setError('숫자 네 자리로 입력해 주세요')
    const y = Number(t)
    if (y < min || y > max) return setError(`${min}년부터 ${max}년 사이로 입력해 주세요`)
    setError('')
    onPick(y)
  }

  return (
    <form
      className={`year-input ${size}`}
      onSubmit={(e) => {
        e.preventDefault()
        submit(text)
      }}
    >
      <div className="year-row">
        <input
          aria-label="태어난 해"
          inputMode="numeric"
          maxLength={4}
          placeholder="몇 년생이세요?"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setError('')
          }}
        />
        <button type="submit">비교하기</button>
      </div>
      <p className="year-error" role="alert">{error}</p>
      <div className="chips">
        {CHIPS.filter((c) => c >= min && c <= max).map((c) => (
          <button
            key={c}
            type="button"
            className={value === c ? 'chip on' : 'chip'}
            onClick={() => {
              setText(String(c))
              submit(String(c))
            }}
          >
            {c}년생
          </button>
        ))}
      </div>
    </form>
  )
}
