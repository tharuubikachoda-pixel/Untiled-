import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error) {
          friendlyMessage = parsed.error;
        }
      } catch {
        // Use plain message as-is
      }

      return (
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-[#E6E0D6] rounded-xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#1C1917] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#57534E] mb-6 leading-relaxed">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-white rounded-lg hover:bg-[#292524] transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
