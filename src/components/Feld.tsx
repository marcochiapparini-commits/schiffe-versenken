import { useId, type InputHTMLAttributes } from 'react'

const klassen = 'mt-1 block min-h-11 w-full rounded-lg border border-rand bg-flaeche px-3 py-2'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  beschriftung: string
  value: string
  aendere: (wert: string) => void
  mehrzeilig?: boolean
}

export function Feld({ beschriftung, aendere, mehrzeilig, ...rest }: Props) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {beschriftung}
      </label>
      {mehrzeilig ? (
        <textarea
          id={id}
          rows={3}
          className={klassen}
          value={rest.value}
          maxLength={rest.maxLength}
          onChange={(e) => aendere(e.target.value)}
        />
      ) : (
        <input id={id} className={klassen} {...rest} onChange={(e) => aendere(e.target.value)} />
      )}
    </div>
  )
}
