import { Component, type ReactNode } from 'react'
import { Fehler } from '@/components/Zustaende'
import { meldeFehler } from '@/services/ueberwachung'

export class Fehlergrenze extends Component<{ children: ReactNode }, { kaputt: boolean }> {
  override state = { kaputt: false }

  static getDerivedStateFromError() {
    return { kaputt: true }
  }

  override componentDidCatch(fehler: Error) {
    meldeFehler(fehler)
  }

  override render() {
    if (this.state.kaputt) return <Fehler nochmals={() => window.location.reload()} />
    return this.props.children
  }
}
