import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '예기치 않은 화면 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Book Balance ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendlyMessage = `데이터베이스 처리 중 오류가 발생했습니다 (${parsed.operationType || 'unknown'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FBF8F3] p-6 text-[#3A2E26]">
          <div className="max-w-lg w-full rounded-2xl border border-[#3A2E26]/15 bg-[#FFFDF9] p-8 space-y-4">
            <h1 className="font-serif-display text-xl font-bold text-[#3A2E26]">
              일시적인 오류가 발생했습니다
            </h1>
            <p className="text-sm leading-relaxed text-[#6E5D52]">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="rounded-lg bg-[#4A6352] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
            >
              새로고침하기
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
