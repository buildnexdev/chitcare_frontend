/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the login scene safe for the common login.
 */
import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react';
import LoginScene3D from './LoginScene3D';

/*
 * This function is used to define the BoundaryProps type.
*/
type BoundaryProps = {
  children: ReactNode;
  onError: () => void;
};

class SceneErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError();
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

/*
 * This function is used to define the LoginSceneSafeProps type.
*/
type LoginSceneSafeProps = {
  fallbackSrc?: string;
};

/*
 * This function is used to define the LoginSceneSafe type.
*/
export default function LoginSceneSafe({ fallbackSrc }: LoginSceneSafeProps) {
  const [use3d, setUse3d] = useState(true);
  const [ready3d, setReady3d] = useState(false);
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reducedMotion) {
      setUse3d(false);
      setReady3d(false);
    }
  }, [reducedMotion]);

  return (
    <>
      {fallbackSrc ? (
        <img
          src={fallbackSrc}
          alt=""
          className={`login-visual-photo${use3d && ready3d ? ' is-behind-3d' : ''}`}
          decoding="async"
        />
      ) : null}
      {use3d ? (
        <SceneErrorBoundary
          onError={() => {
            setUse3d(false);
            setReady3d(false);
          }}
        >
          <LoginScene3D onReady={() => setReady3d(true)} />
        </SceneErrorBoundary>
      ) : null}
    </>
  );
}
