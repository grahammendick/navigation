import { State, StateNavigator, FluentNavigator, StateContext } from 'navigation';
import { Component, Context, AnchorHTMLAttributes, DetailedHTMLProps, MouseEvent, ReactNode, ComponentType } from 'react';

/**
 * Navigation event data
 */
export interface NavigationEvent<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string> {
    /**
     * The last State displayed before the current State
     */
    oldState: State;
    /**
     * The current State
     */
    state: State<Key & string, Key extends keyof NavigationInfo ? NavigationInfo[Key] : any>;
    /**
     * The NavigationData for the current State
     */
    data: Key extends keyof NavigationInfo ? NavigationInfo[Key] : any;
    /**
     * The current asynchronous data
     */
    asyncData: any;
    /**
     * State navigator for the current context
     */
    stateNavigator: StateNavigator<NavigationInfo, Key>;
}

/**
 * The context for providers and consumers of navigation event data
 */
export var NavigationContext: Context<NavigationEvent<any, any>> & Context<NavigationEvent<any, string>>;

/**
 * The context for providers and consumers of transition navigation event data
 */
export var TransitionContext: Context<{navigationEvent: NavigationEvent<any, any>, nextNavigationEvent: NavigationEvent<any, any>}>;
export var RefetchContext: Context<any>;

/**
 * The RSC bundler context
 */
export var BundlerContext: Context<{
    /**
     * Fetches RSC Views from the server
     */
    fetchRSC: (url: string, options: { body: any, headers?: Record<string, string>, signal?: AbortSignal }) => Promise<any>;
    /**
     * Registers a Hot Module Replacement reload listener
     */
    onHmrReload: (hmrReload: () => void) => () => void;
    /**
     * Registers the callback for server functions
     */
    setServerCallback: (callback: (action: string, args: any[]) => Promise<any>) => void;
    /**
     * Creates the server reference for the action id
     */
    createServerReference: (id: string) => unknown;
}>;

/**
 * The context for server side rendering
 */
export var SSRContext: Context<Map<string, any>>;

/**
 * Creates RSC View fetcher from the bundler
 */
export function createFetchRSC(bundler: {
    /**
     * Part of RSC bundler api
     */
    createFromFetch: (promiseForResponse: Promise<Response>, options?: object) => Promise<any>;
    /**
     * Part of RSC bundler api
     */
    createTemporaryReferenceSet: () => unknown;
    /**
     * Part of RSC bundler api
     */
    encodeReply: (v: any, options?: any) => Promise<string | FormData>;
}): (url: string, options: { body: any, headers?: Record<string, string>, signal?: AbortSignal }) => Promise<any>;

/**
 * The hook that provides the current navigation event data
 */
export function useNavigationEvent<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string>() : NavigationEvent<NavigationInfo, Key>;

/**
 * The hook for invalidating RSC Views
 */
export function useInvalidate() : (scope?: string | string[]) => void;

/**
 * The hook for prefetching RSC Views for a navigation
 */
export function usePrefetch<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string>() : {
    /**
     * Prefetches RSC Views for the navigation
     */
    navigate<StateKey extends keyof NavigationInfo & string>(stateKey: StateKey, navigationData?: null | NavigationInfo[StateKey]): void;
    /**
     * Prefetches RSC Views for the refresh navigation
     */
    refresh(navigationData?: null | NavigationInfo[Key]): void;
    /**
     * Prefetches RSC Views for the back navigation
     */
    navigateBack(distance: number): void;
};

/**
 * The hook for registering top-level RSC Views
 */
export function useRootViewRegistry() : (sceneView: {key: string, view?: any}, active: string | string[]) => void;

/**
 * The hook for navigating or invalidating inside a programmatic server function
 */
export function useScene<Payload extends any[], Scene extends { stateNavigator: StateNavigator, invalidate: (scope?: string | string[]) => void }, Data>(fn: (...args: [...Payload, Scene]) => Data): (...args: Payload) => Data;

/**
 * Defines the Navigation Handler Props contract
 */
export interface NavigationHandlerProps {
    /**
     * The state navigator that triggers navigation events
     */
    stateNavigator: StateNavigator;
    /**
     * The content to show when a root View errors
     */
    errorFallback?: ReactNode | ComponentType;
    /**
     * The rendered content
     */
    children: ReactNode;
}

/**
 * Provides the navigation event data
 */
export class NavigationHandler extends Component<NavigationHandlerProps> { }

/**
 * Creates the state navigator for a server request
 * @param stateNavigator The app's state navigator
 * @param url The url to navigate to
 * @param action The server action to run
 * @param body The decoded request body
 */
export function createServerNavigator<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string>(
    stateNavigator: StateNavigator<NavigationInfo, Key>,
    url: string,
    action?: (...args: any[]) => any,
    body?: { [key: string]: any }
): StateNavigator<NavigationInfo, Key> & {
    /**
     * Renders the requested scene views
     */
    render(): Promise<any>;
    /**
     * Renders the app
     * @returns The rendered app and the server action result
     */
    render(app: ReactNode): Promise<{ app: ReactNode, data: any }>;
};

/**
 * Defines the Link Props contract
 */
export interface LinkProps extends DetailedHTMLProps<AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement> {
    /**
     * Determines the effect on browser history
     */
    historyAction?: 'add' | 'replace' | 'none';
    /**
     * Handles Link click events
     */
    navigating?(e: MouseEvent<HTMLAnchorElement>, link: string): boolean;
    /**
     * React function that enables concurrent rendering when navigating
     */
    startTransition?: (transition: () => void) => void;
}

/**
 * Defines the Refresh Link Props contract
 */
export interface RefreshLinkProps<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string> extends LinkProps {
    /**
     * The NavigationData to pass
     */
    navigationData?: Key extends keyof NavigationInfo ? NavigationInfo[Key] : any;
    /**
     * Indicates whether to include all the current NavigationData
     */
    includeCurrentData?: boolean;
    /**
     * The data to add from the current NavigationData
     */
    currentDataKeys?: string & (Key extends keyof NavigationInfo ? keyof NavigationInfo[Key] : any) | (string & (Key extends keyof NavigationInfo ? keyof NavigationInfo[Key] : any))[];
    /**
     * The fragment identifier
     */
    hash?: string;
    /**
     * The style to display when the Link is active
     */
    activeStyle?: any;
    /**
     * The Css Class to display when the Link is active
     */
    activeCssClass?: string;
    /**
     * Indicates whether the Link is disabled when active
     */
    disableActive?: boolean;
}

/**
 * Hyperlink Component that navigates to the current State
 */
export class RefreshLink<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string> extends Component<RefreshLinkProps<NavigationInfo, Key>> { }

/**
 * Defines the Navigation Link Props contract
 */
export interface NavigationLinkProps<NavigationInfo extends { [index: string]: any } = any, StateKey extends keyof NavigationInfo = string> extends RefreshLinkProps<NavigationInfo, StateKey> {
    /**
     * The key of the State to navigate to
     */
    stateKey: StateKey & keyof NavigationInfo;
}

/**
 * Hyperlink Component that navigates to a State
 */
export class NavigationLink<NavigationInfo extends { [index: string]: any } = any, StateKey extends keyof NavigationInfo = string> extends Component<NavigationLinkProps<NavigationInfo, StateKey>> { }

/**
 * Defines the Navigation Back Link Props contract
 */
export interface NavigationBackLinkProps extends LinkProps {
    /**
     * Starting at 1, The number of Crumb steps to go back
     */
    distance: number;
}

/**
 * Hyperlink Component that navigates back along the crumb trail
 */
export class NavigationBackLink extends Component<NavigationBackLinkProps> { }

/**
 * Defines the Fluent Link Props contract
 */
export interface FluentLinkProps<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string> extends LinkProps {
    /**
     * Indicates whether to inherit the current context
     */
    withContext?: boolean;
    /**
     * The function that fluently navigates to a State
     */
    navigate: (fluentNavigator: FluentNavigator<NavigationInfo, Key>) => FluentNavigator<NavigationInfo>;
}

/**
 * Hyperlink Component that fluently navigates to a State
 */
export class FluentLink<NavigationInfo extends { [index: string]: any } = any, Key extends keyof NavigationInfo = string> extends Component<FluentLinkProps<NavigationInfo, Key>> { }

/**
 * Defines the Scene View Props contract
 */
export interface SceneViewProps<NavigationInfo extends { [index: string]: any } = any> {
    /**
     * A function or the State key(s) that activate the View
     */
    active?: (keyof NavigationInfo & string) | (keyof NavigationInfo & string)[] | ((stateContext: StateContext) => boolean);
    /**
     * The name identifying the View when fetching RSC
     */
    name?: string;
    /**
     * Indicates whether the RSC View is being fetched
     */
    fetching?: boolean;
    /**
     * Indicates whether the RSC View is a client component
     */
    client?: boolean;
    /**
     * Indicates whether the RSC View is cached for the lifetime of the scene
     */
    cache?: boolean;
    /**
     * The content to show when the RSC View suspends
     */
    fallback?: ReactNode;
    /**
     * The content to show when the View errors
     */
    errorFallback?: ReactNode | ComponentType;
    /**
     * The View
     */
    children: ReactNode;
}

/**
 * View that shows when the State is active
 */
export class SceneView<NavigationInfo extends { [index: string]: any } = any> extends Component<SceneViewProps<NavigationInfo>> {}
