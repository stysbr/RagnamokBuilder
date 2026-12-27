import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class PanelErrorBoundary extends Component<{ name: string; children: ReactNode }, State> {
  override state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unknown panel error' };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[Ragnamok ${this.props.name}]`, error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <aside className="rgm-ed-inspector">
          <div className="rgm-ed-section-box" style={{ borderColor: '#ef4444' }}>
            <strong style={{ color: '#fca5a5' }}>{this.props.name} Error</strong>
            <p className="rgm-ed-muted" style={{ margin: '6px 0' }}>{this.state.message}</p>
            <button type="button" className="rgm-ed-btn" onClick={() => this.setState({ hasError: false, message: '' })}>
              Retry Panel
            </button>
          </div>
        </aside>
      );
    }
    return this.props.children;
  }
}
