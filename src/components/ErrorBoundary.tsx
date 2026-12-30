import React from 'react'

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error',
    }
  }

  componentDidCatch(error: Error) {
    console.error('Futurax UI Error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#05040d] px-6 text-center text-[#f4f3fb]">
          <div className="mb-3 rounded-full border border-[#b8a4ff]/30 bg-[#b8a4ff]/10 px-4 py-1 text-xs text-[#cfc8ee]">
            Futurax Recovery
          </div>
          <h1 className="font-display text-2xl font-bold text-white">
            Something interrupted the 3D view
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#9893b0]">{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#0a0814] hover:bg-[#e5deff]"
          >
            Reload Futurax
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
