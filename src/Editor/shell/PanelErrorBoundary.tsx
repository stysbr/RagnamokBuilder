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
    console.error(`[Ragnamox ${this.props.name}]`, error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <aside className="rgmx-ed-inspector">
          <div className="rgmx-ed-section-box" style={{ borderColor: '#ef4444' }}>
            <strong style={{ color: '#fca5a5' }}>{this.props.name} Error</strong>
            <p className="rgmx-ed-muted" style={{ margin: '6px 0' }}>{this.state.message}</p>
            <button type="button" className="rgmx-ed-btn" onClick={() => this.setState({ hasError: false, message: '' })}>
              Retry Panel
            </button>
          </div>
        </aside>
      );
    }
    return this.props.children;
  }
}
