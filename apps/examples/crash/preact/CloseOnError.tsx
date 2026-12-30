import { Component } from "preact";
import type { ComponentChildren } from "preact";

interface CloseOnErrorProps {
  close: () => void;
  children: ComponentChildren;
}

/** Draws nothing after an error, and closes the dialog. */
export class CloseOnError extends Component<CloseOnErrorProps> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  componentDidCatch() {
    this.props.close();
  }

  render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}
