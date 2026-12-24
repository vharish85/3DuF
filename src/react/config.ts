import {
    createContext,
    createElement,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type CSSProperties,
    type ReactNode
} from "react";

export type ExportFormat = "json" | "dxf" | "svg" | "gcode";
export type ThemePreset = "light" | "dark";
export type SidebarPosition = "left" | "right";

export interface ThreeDufThemeTokens {
    bg: string;
    surface: string;
    surfaceHover: string;
    surfaceAlt: string;
    sidebarBg: string;
    sidebarBorder: string;
    text: string;
    textMuted: string;
    primary: string;
    primaryContrast: string;
    accent: string;
    flowActive: string;
    controlActive: string;
    portsActive: string;
    success: string;
    danger: string;
    warning: string;
    warningBg: string;
    warningText: string;
    border: string;
    inputBg: string;
    inputBorder: string;
    inactiveBg: string;
    inactiveText: string;
    fontFamily: string;
    radius: string;
}

export interface ComponentCategory {
    name: string;
    tools: string[];
    collapsedByDefault?: boolean;
}

export interface CustomExportItem {
    id: string;
    label: string;
    icon?: string;
    onExport: (device: any, viewManager: any) => void | Promise<void>;
}

export interface ThreeDufLink {
    label: string;
    href: string;
}

export interface ThreeDufBrandingConfig {
    title: string;
    logoSrc: string;
    logoAlt: string;
    hideLogo: boolean;
    aboutTitle: string;
    aboutDescription: string;
    aboutLogoSrc: string;
    links: ThreeDufLink[];
}

export interface ThreeDufLayoutConfig {
    sidebarWidth: number;
    sidebarPosition: SidebarPosition;
    collapsibleSidebar: boolean;
    defaultSidebarCollapsed: boolean;
}

export interface ThreeDufFeaturesConfig {
    tutorial: boolean;
    help: boolean;
    customizer: boolean;
    themeToggle: boolean;
    editDevice: boolean;
    insertText: boolean;
    importDialog: boolean;
    editBorder: boolean;
    layers: boolean;
    components: boolean;
    manufacturing: boolean;
    portsToggle: boolean;
    engineeringControls: boolean;
    dragAndDrop: boolean;
}

export interface ThreeDufToolbarConfig {
    showConnection: boolean;
    showAlignmentMarks: boolean;
    allowCategoryCollapse: boolean;
    categories: ComponentCategory[];
}

export interface ThreeDufManufacturingConfig {
    formats: ExportFormat[];
    customExports: CustomExportItem[];
}

export interface ThreeDufCallbacks {
    onReady?: (viewManager: any) => void;
    onDeviceLoaded?: (device: any) => void;
    onError?: (context: string, error: unknown) => void;
}

export interface ThreeDufConfig {
    branding: ThreeDufBrandingConfig;
    theme: ThemePreset;
    themeTokens: Partial<ThreeDufThemeTokens>;
    layout: ThreeDufLayoutConfig;
    features: ThreeDufFeaturesConfig;
    toolbar: ThreeDufToolbarConfig;
    manufacturing: ThreeDufManufacturingConfig;
    /** undefined loads Examples.UpdatedExample; null starts blank; object loads that JSON. */
    initialDevice?: Record<string, any> | null;
    persistPreferences: boolean;
    callbacks: ThreeDufCallbacks;
}

export interface ThreeDufUserConfig {
    branding?: Partial<ThreeDufBrandingConfig>;
    theme?: ThemePreset;
    themeTokens?: Partial<ThreeDufThemeTokens>;
    layout?: Partial<ThreeDufLayoutConfig>;
    features?: Partial<ThreeDufFeaturesConfig>;
    toolbar?: Partial<ThreeDufToolbarConfig>;
    manufacturing?: Partial<ThreeDufManufacturingConfig>;
    initialDevice?: Record<string, any> | null;
    persistPreferences?: boolean;
    callbacks?: ThreeDufCallbacks;
}

declare global {
    interface Window {
        __THREEDUF_CONFIG__?: ThreeDufUserConfig;
    }
}

export const LIGHT_THEME_TOKENS: ThreeDufThemeTokens = {
    bg: "#ffffff",
    surface: "#ffffff",
    surfaceHover: "#f5f5f5",
    surfaceAlt: "#fafafa",
    sidebarBg: "#eeeeee",
    sidebarBorder: "#d5d5d5",
    text: "#263238",
    textMuted: "#616161",
    primary: "#1976d2",
    primaryContrast: "#ffffff",
    accent: "#c2185b",
    flowActive: "#1976d2",
    controlActive: "#d32f2f",
    portsActive: "#3f51b5",
    success: "#43a047",
    danger: "#d32f2f",
    warning: "#ef6c00",
    warningBg: "rgba(255, 193, 7, 0.95)",
    warningText: "#212121",
    border: "#e0e0e0",
    inputBg: "#ffffff",
    inputBorder: "#bdbdbd",
    inactiveBg: "#e0e0e0",
    inactiveText: "#616161",
    fontFamily: "Roboto, Arial, Helvetica, sans-serif",
    radius: "3px"
};

export const DARK_THEME_TOKENS: ThreeDufThemeTokens = {
    bg: "#12161c",
    surface: "#1e242d",
    surfaceHover: "#2a323f",
    surfaceAlt: "#191f27",
    sidebarBg: "#151a22",
    sidebarBorder: "#2b3442",
    text: "#e5ecf4",
    textMuted: "#9aa8ba",
    primary: "#4da3ff",
    primaryContrast: "#0b1220",
    accent: "#f06292",
    flowActive: "#2979ff",
    controlActive: "#ef5350",
    portsActive: "#5c6bc0",
    success: "#4caf50",
    danger: "#ef5350",
    warning: "#fb8c00",
    warningBg: "rgba(255, 193, 7, 0.95)",
    warningText: "#1a1a1a",
    border: "#2e3746",
    inputBg: "#141920",
    inputBorder: "#3a4659",
    inactiveBg: "#283140",
    inactiveText: "#9aa8ba",
    fontFamily: "Roboto, Arial, Helvetica, sans-serif",
    radius: "3px"
};

export const DEFAULT_COMPONENT_CATEGORIES: ComponentCategory[] = [
    { name: "Distribute", tools: ["PORT", "VIA", "YTREE", "TREE", "MUX", "MUX3D", "TRANSPOSER"] },
    { name: "Control", tools: ["VALVE3D", "VALVE", "PUMP3D", "PUMP"] },
    { name: "Mix", tools: ["MIXER", "MIXER3D", "TOROIDAL MIXER", "GRADIENT GENERATOR", "CURVED MIXER", "ROTARY MIXER"] },
    { name: "Storage", tools: ["LONG CELL TRAP", "SQUARE CELL TRAP", "REACTION CHAMBER", "DIAMOND REACTION CHAMBER", "TERRACE"] },
    { name: "Process", tools: ["LL CHAMBER", "FILTER", "DOGBONE INSERT", "LOGIC ARRAY", "DROPLET SORTER"] },
    {
        name: "Droplet",
        tools: [
            "NOZZLE DROPLET GENERATOR",
            "DROPLET CAPACITANCE SENSOR",
            "DROPLET MERGER",
            "DROPLET MERGER JUNCTION",
            "PICOINJECTOR",
            "DROPLET SPLITTER",
            "DROPLET GENERATOR FLOW FOCUS"
        ]
    }
];

export const DEFAULT_CONFIG: ThreeDufConfig = {
    branding: {
        title: "3DuF",
        logoSrc: "/img/logo.png",
        logoAlt: "3DuF",
        hideLogo: false,
        aboutTitle: "3DuF v1.2",
        aboutDescription: "3DuF is an interactive microfluidic design environment developed by CIDAR Lab.",
        aboutLogoSrc: "/img/cidar_logo.png",
        links: [
            { label: "CIDAR Lab", href: "http://cidarlab.org" },
            { label: "3dufhelp@gmail.com", href: "mailto:3dufhelp@gmail.com" },
            { label: "GitHub", href: "https://github.com/CIDARLAB/3DuF" }
        ]
    },
    theme: "light",
    themeTokens: {},
    layout: {
        sidebarWidth: 260,
        sidebarPosition: "left",
        collapsibleSidebar: true,
        defaultSidebarCollapsed: false
    },
    features: {
        tutorial: true,
        help: true,
        customizer: true,
        themeToggle: true,
        editDevice: true,
        insertText: true,
        importDialog: true,
        editBorder: true,
        layers: true,
        components: true,
        manufacturing: true,
        portsToggle: true,
        engineeringControls: true,
        dragAndDrop: true
    },
    toolbar: {
        showConnection: true,
        showAlignmentMarks: true,
        allowCategoryCollapse: true,
        categories: DEFAULT_COMPONENT_CATEGORIES
    },
    manufacturing: {
        formats: ["json", "dxf", "svg", "gcode"],
        customExports: []
    },
    initialDevice: undefined,
    persistPreferences: true,
    callbacks: {}
};

const PREFS_STORAGE_KEY = "threeduf.ui.preferences.v1";

interface StoredPreferences {
    theme?: ThemePreset;
    sidebarWidth?: number;
    sidebarPosition?: SidebarPosition;
    themeTokens?: Partial<ThreeDufThemeTokens>;
}

function clampSidebarWidth(value: number): number {
    return Math.min(Math.max(Math.round(value), 200), 420);
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/;

function readUrlOverrides(): ThreeDufUserConfig {
    if (typeof window === "undefined") return {};
    const params = new URLSearchParams(window.location.search);
    const overrides: ThreeDufUserConfig = {};

    const theme = params.get("theme");
    if (theme === "light" || theme === "dark") overrides.theme = theme;

    const title = params.get("title");
    if (title) {
        overrides.branding = { title, hideLogo: true };
    }

    const primary = params.get("primary");
    const accent = params.get("accent");
    const themeTokens: Partial<ThreeDufThemeTokens> = {};
    if (primary && HEX_COLOR_RE.test(primary)) {
        themeTokens.primary = primary;
        themeTokens.flowActive = primary;
    }
    if (accent && HEX_COLOR_RE.test(accent)) {
        themeTokens.accent = accent;
    }
    if (Object.keys(themeTokens).length > 0) overrides.themeTokens = themeTokens;

    const sidebar = params.get("sidebar");
    const sidebarWidthRaw = params.get("sidebarWidth");
    const layout: Partial<ThreeDufLayoutConfig> = {};
    if (sidebar === "left" || sidebar === "right") layout.sidebarPosition = sidebar;
    if (sidebar === "collapsed" || sidebar === "hidden") layout.defaultSidebarCollapsed = true;
    if (sidebarWidthRaw) {
        const parsed = Number(sidebarWidthRaw);
        if (Number.isFinite(parsed)) layout.sidebarWidth = clampSidebarWidth(parsed);
    }
    if (Object.keys(layout).length > 0) overrides.layout = layout;

    return overrides;
}

function readStoredPreferences(): StoredPreferences {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
}

function mergeConfigs(base: ThreeDufConfig, ...layers: Array<ThreeDufUserConfig | undefined>): ThreeDufConfig {
    let result: ThreeDufConfig = {
        ...base,
        branding: { ...base.branding, links: [...base.branding.links] },
        themeTokens: { ...base.themeTokens },
        layout: { ...base.layout },
        features: { ...base.features },
        toolbar: { ...base.toolbar, categories: [...base.toolbar.categories] },
        manufacturing: {
            formats: [...base.manufacturing.formats],
            customExports: [...base.manufacturing.customExports]
        },
        callbacks: { ...base.callbacks }
    };

    for (const layer of layers) {
        if (!layer) continue;
        result = {
            ...result,
            branding: {
                ...result.branding,
                ...layer.branding,
                links: layer.branding?.links ?? result.branding.links
            },
            theme: layer.theme ?? result.theme,
            themeTokens: {
                ...result.themeTokens,
                ...layer.themeTokens
            },
            layout: {
                ...result.layout,
                ...layer.layout,
                sidebarWidth: layer.layout?.sidebarWidth != null
                    ? clampSidebarWidth(layer.layout.sidebarWidth)
                    : result.layout.sidebarWidth
            },
            features: {
                ...result.features,
                ...layer.features
            },
            toolbar: {
                ...result.toolbar,
                ...layer.toolbar,
                categories: layer.toolbar?.categories ?? result.toolbar.categories
            },
            manufacturing: {
                formats: layer.manufacturing?.formats ?? result.manufacturing.formats,
                customExports: layer.manufacturing?.customExports ?? result.manufacturing.customExports
            },
            initialDevice: layer.initialDevice !== undefined ? layer.initialDevice : result.initialDevice,
            persistPreferences: layer.persistPreferences ?? result.persistPreferences,
            callbacks: {
                ...result.callbacks,
                ...layer.callbacks
            }
        };
    }

    return result;
}

export function resolveThreeDufConfig(propConfig?: ThreeDufUserConfig): ThreeDufConfig {
    const windowConfig = typeof window !== "undefined" ? window.__THREEDUF_CONFIG__ : undefined;
    const urlConfig = readUrlOverrides();
    return mergeConfigs(DEFAULT_CONFIG, windowConfig, urlConfig, propConfig);
}

export function themeTokensToCssVars(tokens: ThreeDufThemeTokens, sidebarWidth: number): CSSProperties {
    return {
        "--threeduf-bg": tokens.bg,
        "--threeduf-surface": tokens.surface,
        "--threeduf-surface-hover": tokens.surfaceHover,
        "--threeduf-surface-alt": tokens.surfaceAlt,
        "--threeduf-sidebar-bg": tokens.sidebarBg,
        "--threeduf-sidebar-border": tokens.sidebarBorder,
        "--threeduf-sidebar-width": `${clampSidebarWidth(sidebarWidth)}px`,
        "--threeduf-text": tokens.text,
        "--threeduf-text-muted": tokens.textMuted,
        "--threeduf-primary": tokens.primary,
        "--threeduf-primary-contrast": tokens.primaryContrast,
        "--threeduf-accent": tokens.accent,
        "--threeduf-flow-active": tokens.flowActive,
        "--threeduf-control-active": tokens.controlActive,
        "--threeduf-ports-active": tokens.portsActive,
        "--threeduf-success": tokens.success,
        "--threeduf-danger": tokens.danger,
        "--threeduf-warning": tokens.warning,
        "--threeduf-warning-bg": tokens.warningBg,
        "--threeduf-warning-text": tokens.warningText,
        "--threeduf-border": tokens.border,
        "--threeduf-input-bg": tokens.inputBg,
        "--threeduf-input-border": tokens.inputBorder,
        "--threeduf-inactive-bg": tokens.inactiveBg,
        "--threeduf-inactive-text": tokens.inactiveText,
        "--threeduf-font-family": tokens.fontFamily,
        "--threeduf-radius": tokens.radius
    } as CSSProperties;
}

export interface ThreeDufContextValue {
    config: ThreeDufConfig;
    theme: ThemePreset;
    tokens: ThreeDufThemeTokens;
    sidebarWidth: number;
    sidebarPosition: SidebarPosition;
    sidebarCollapsed: boolean;
    setTheme: (theme: ThemePreset) => void;
    toggleTheme: () => void;
    setSidebarWidth: (width: number) => void;
    setSidebarPosition: (position: SidebarPosition) => void;
    setSidebarCollapsed: (collapsed: boolean) => void;
    setThemeToken: <K extends keyof ThreeDufThemeTokens>(key: K, value: ThreeDufThemeTokens[K]) => void;
    resetAppearance: () => void;
}

const ThreeDufConfigContext = createContext<ThreeDufContextValue | null>(null);

export function ThreeDufConfigProvider({
    config: userConfig,
    children
}: {
    config?: ThreeDufUserConfig;
    children: ReactNode;
}) {
    const resolved = useMemo(() => resolveThreeDufConfig(userConfig), [userConfig]);
    const [prefs, setPrefs] = useState<StoredPreferences>(() =>
        resolved.persistPreferences ? readStoredPreferences() : {}
    );
    const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(resolved.layout.defaultSidebarCollapsed);

    const theme: ThemePreset = prefs.theme ?? resolved.theme;
    const sidebarWidth = clampSidebarWidth(prefs.sidebarWidth ?? resolved.layout.sidebarWidth);
    const sidebarPosition: SidebarPosition = prefs.sidebarPosition ?? resolved.layout.sidebarPosition;

    const tokens = useMemo<ThreeDufThemeTokens>(() => {
        const base = theme === "dark" ? DARK_THEME_TOKENS : LIGHT_THEME_TOKENS;
        return {
            ...base,
            ...resolved.themeTokens,
            ...prefs.themeTokens
        };
    }, [theme, resolved.themeTokens, prefs.themeTokens]);

    useEffect(() => {
        if (!resolved.persistPreferences || typeof window === "undefined") return;
        try {
            if (Object.keys(prefs).length === 0) {
                window.localStorage.removeItem(PREFS_STORAGE_KEY);
            } else {
                window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
            }
        } catch {
            // Ignore storage quota / sandbox restrictions.
        }
    }, [prefs, resolved.persistPreferences]);

    useEffect(() => {
        if (typeof document !== "undefined" && resolved.branding.title) {
            document.title = resolved.branding.title;
        }
    }, [resolved.branding.title]);

    const setTheme = useCallback((nextTheme: ThemePreset) => {
        setPrefs(current => ({ ...current, theme: nextTheme }));
    }, []);

    const toggleTheme = useCallback(() => {
        setPrefs(current => ({
            ...current,
            theme: (current.theme ?? resolved.theme) === "dark" ? "light" : "dark"
        }));
    }, [resolved.theme]);

    const setSidebarWidth = useCallback((width: number) => {
        setPrefs(current => ({ ...current, sidebarWidth: clampSidebarWidth(width) }));
    }, []);

    const setSidebarPosition = useCallback((position: SidebarPosition) => {
        setPrefs(current => ({ ...current, sidebarPosition: position }));
    }, []);

    const setThemeToken = useCallback(
        <K extends keyof ThreeDufThemeTokens>(key: K, value: ThreeDufThemeTokens[K]) => {
            setPrefs(current => ({
                ...current,
                themeTokens: { ...current.themeTokens, [key]: value }
            }));
        },
        []
    );

    const resetAppearance = useCallback(() => {
        setPrefs({});
        setSidebarCollapsed(resolved.layout.defaultSidebarCollapsed);
    }, [resolved.layout.defaultSidebarCollapsed]);

    const value = useMemo<ThreeDufContextValue>(
        () => ({
            config: resolved,
            theme,
            tokens,
            sidebarWidth,
            sidebarPosition,
            sidebarCollapsed,
            setTheme,
            toggleTheme,
            setSidebarWidth,
            setSidebarPosition,
            setSidebarCollapsed,
            setThemeToken,
            resetAppearance
        }),
        [
            resolved,
            theme,
            tokens,
            sidebarWidth,
            sidebarPosition,
            sidebarCollapsed,
            setTheme,
            toggleTheme,
            setSidebarWidth,
            setSidebarPosition,
            setThemeToken,
            resetAppearance
        ]
    );

    return createElement(ThreeDufConfigContext, { value }, children);
}

export function useThreeDufConfig(): ThreeDufContextValue {
    const ctx = useContext(ThreeDufConfigContext);
    if (!ctx) {
        throw new Error("useThreeDufConfig must be used within ThreeDufConfigProvider");
    }
    return ctx;
}
