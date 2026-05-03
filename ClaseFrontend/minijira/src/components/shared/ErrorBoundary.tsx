import { Component, ErrorInfo, ReactNode } from 'react';
import { Callout } from '@tremor/react';

interface Props { children: ReactNode }
interface State { hasError: boolean; message: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6">
          <Callout title="Algo salió mal" color="rose">
            {this.state.message || 'Error inesperado. Recarga la página.'}
          </Callout>
        </div>
      );
    }
    return this.props.children;
  }
}
