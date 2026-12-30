import React, { Component, ReactNode, cloneElement, createElement, useContext, useId } from 'react';
import { StateContext, StateNavigator } from 'navigation';
import NavigationContext from './NavigationContext.js';
import SSRContext from './SSRContext.js';

type ErrorBoundaryProps = {stateNavigator: StateNavigator, errorFallback: ReactNode, id: string, ssrError: any, onError?: () => void, children: any}
type ErrorBoundaryState = {error: Error, stateContext: StateContext};

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
      super(props);
      this.state = {error: null, stateContext: null};
    }
    static getDerivedStateFromProps({stateNavigator: {stateContext}}: ErrorBoundaryProps, {error, stateContext: errorContext}: ErrorBoundaryState) {
        if (errorContext && errorContext !== stateContext) return {error: null, stateContext: null};
        return {stateContext: error ? stateContext : null};
    }
    static getDerivedStateFromError(error: any) {
        return {error};
    }
    componentDidCatch() {
        this.props.onError?.();
    }
    render() {        
        const {errorFallback, id, ssrError, children} = this.props;
        const error = this.state.error || (errorFallback && ssrError);
        if (error) {
            if (!errorFallback) throw error;
            return typeof errorFallback !== 'function' ? cloneElement(errorFallback as any, {error}) : createElement(errorFallback, {error});
        }
        if (typeof window === 'undefined' && errorFallback) {
            const Marker = ({children}) => children;
            Object.defineProperty(Marker, 'name', {value: `SceneView:${id}`});
            return <Marker>{children}</Marker>;
        }
        return children;
    }
}

export default (props: Omit<ErrorBoundaryProps, 'stateNavigator' | 'id' | 'ssrError'>) => {
    const {stateNavigator} = useContext(NavigationContext);
    const ssrErrors = useContext(SSRContext);
    const id = useId?.();
    return <ErrorBoundary {...props} stateNavigator={stateNavigator} id={id} ssrError={ssrErrors.get(id)} />;
};
