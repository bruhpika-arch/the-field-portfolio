"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import SceneFallback from "./SceneFallback";

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/** Keeps a WebGL/React failure from taking down the surrounding interface. */
export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[THE FIELD] scene fell back to static instrumentation", error, info.componentStack);
    }
  }

  render(): ReactNode {
    if (this.state.failed) return <SceneFallback />;
    return this.props.children;
  }
}
