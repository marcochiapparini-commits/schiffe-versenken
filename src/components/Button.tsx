import type { ButtonHTMLAttributes } from 'react'
import { buttonKlassen, type ButtonArt } from './buttonKlassen'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  art?: ButtonArt
}

export function Button({ art = 'primaer', type = 'button', className = '', ...rest }: Props) {
  return <button type={type} className={`${buttonKlassen(art)} ${className}`} {...rest} />
}
