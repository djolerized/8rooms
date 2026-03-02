'use client'

import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="text-center py-16 text-gray-500">
            <p className="text-lg font-medium mb-2">Došlo je do greške</p>
            <p className="text-sm">Pokušajte da osvežite stranicu.</p>
            <button
              onClick={() => this.setState({ hasError: false })}
              className="mt-4 text-primary text-sm hover:underline"
            >
              Pokušaj ponovo
            </button>
          </div>
        )
      )
    }

    return this.props.children
  }
}
