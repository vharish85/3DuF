import type { ReactNode } from "react";
import Visualiser from "./Visualiser";
import ComponentToolbar from "./ComponentToolbar";
import LayerToolbar from "./LayerToolbar";
import ManufacturingPanel from "./ManufacturingPanel";
import { CanvasWarningBanner, ConnectionEscHintBanner } from "./Banners";
import {
    CustomizeDialog,
    EditDeviceDialog,
    EditBorderDialog,
    HelpDialog,
    ImportDialog,
    InsertTextDialog,
    TutorialDialog
} from "./Dialogs";
import { ComponentContextMenu, ConnectionContextMenu } from "./ContextMenus";
import {
    ThreeDufConfigProvider,
    themeTokensToCssVars,
    useThreeDufConfig,
    type ThreeDufUserConfig
} from "./config";
import EventBus from "@/events/events";

export interface ThreeDufAppProps {
    config?: ThreeDufUserConfig;
    sidebarHeader?: ReactNode;
    sidebarFooter?: ReactNode;
}

function AppShell({
    sidebarHeader,
    sidebarFooter
}: {
    sidebarHeader?: ReactNode;
    sidebarFooter?: ReactNode;
}) {
    const {
        config,
        theme,
        tokens,
        sidebarWidth,
        sidebarPosition,
        sidebarCollapsed,
        toggleTheme,
        setSidebarCollapsed
    } = useThreeDufConfig();
    const { branding, features, layout } = config;
    const cssVars = themeTokensToCssVars(tokens, sidebarWidth);

    const hasAnyDesignAction =
        features.editDevice || features.insertText || features.importDialog || features.editBorder;
    const hasTopControls =
        features.tutorial || features.help || features.customizer || features.themeToggle;

    return (
        <div
            className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""} sidebar-${sidebarPosition}`}
            data-theme={theme}
            style={cssVars}
        >
            <ConnectionEscHintBanner />
            <CanvasWarningBanner />

            {layout.collapsibleSidebar && sidebarCollapsed && (
                <button
                    type="button"
                    className="sidebar-expand-fab"
                    title="Expand sidebar"
                    aria-label="Expand sidebar"
                    onClick={() => setSidebarCollapsed(false)}
                >
                    <span className="material-icons">
                        {sidebarPosition === "left" ? "chevron_right" : "chevron_left"}
                    </span>
                </button>
            )}

            <aside
                className="sidebar"
                aria-hidden={sidebarCollapsed}
                onScroll={() => EventBus.get().emit(EventBus.NAVBAR_SCROLL_EVENT)}
            >
                <div className="sidebar-content">
                    <div className="sidebar-top-bar">
                        {!branding.hideLogo ? (
                            <img className="brand-logo" src={branding.logoSrc} alt={branding.logoAlt} />
                        ) : (
                            <div className="brand-title">{branding.title}</div>
                        )}
                        <div className="sidebar-quick-actions">
                            {features.themeToggle && (
                                <button
                                    type="button"
                                    className="icon-button small"
                                    title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                                    aria-label="Toggle color theme"
                                    onClick={toggleTheme}
                                >
                                    <span className="material-icons">
                                        {theme === "dark" ? "light_mode" : "dark_mode"}
                                    </span>
                                </button>
                            )}
                            {layout.collapsibleSidebar && (
                                <button
                                    type="button"
                                    className="icon-button small"
                                    title="Collapse sidebar"
                                    aria-label="Collapse sidebar"
                                    onClick={() => setSidebarCollapsed(true)}
                                >
                                    <span className="material-icons">
                                        {sidebarPosition === "left" ? "chevron_left" : "chevron_right"}
                                    </span>
                                </button>
                            )}
                        </div>
                    </div>

                    {sidebarHeader}
                    {features.tutorial && <TutorialDialog />}
                    {features.help && <HelpDialog />}
                    {features.customizer && <CustomizeDialog />}
                    {hasTopControls && hasAnyDesignAction && <div className="sidebar-divider" />}
                    {features.editDevice && <EditDeviceDialog />}
                    {features.insertText && <InsertTextDialog />}
                    {features.importDialog && <ImportDialog />}
                    {features.editBorder && <EditBorderDialog />}
                    {features.layers && <LayerToolbar />}
                    {features.components && <ComponentToolbar />}
                    {features.manufacturing && <ManufacturingPanel />}
                    {sidebarFooter}
                </div>
            </aside>
            <main className="canvas-area">
                <Visualiser />
            </main>
            <ComponentContextMenu />
            <ConnectionContextMenu />
        </div>
    );
}

export default function App({ config, sidebarHeader, sidebarFooter }: ThreeDufAppProps = {}) {
    return (
        <ThreeDufConfigProvider config={config}>
            <AppShell sidebarHeader={sidebarHeader} sidebarFooter={sidebarFooter} />
        </ThreeDufConfigProvider>
    );
}
