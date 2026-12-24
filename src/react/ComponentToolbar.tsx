import { useEffect, useState, type MouseEvent } from "react";
import { ComponentAPI } from "@/componentAPI";
import Registry from "@/app/core/registry";
import EventBus, { SIDEBAR_CONNECTION_ID } from "@/events/events";
import { sortParamSpec } from "@/constants/parameterDisplayOrder";
import { useThreeDufConfig } from "./config";

export type ParamRow = {
    name: string;
    min: number;
    max: number;
    value: number | string;
    units: string;
    step: number;
};

export function specForMint(mint: string): ParamRow[] {
    const definition = ComponentAPI.getDefinitionForMINT(mint);
    if (!definition) return [];
    const spec: ParamRow[] = [];
    for (const key in definition.heritable) {
        const range = Number(definition.maximum[key]) - Number(definition.minimum[key]);
        spec.push({
            name: key,
            min: definition.minimum[key],
            max: definition.maximum[key],
            value: definition.defaults[key],
            units: definition.units[key],
            step: range / 10
        });
    }
    return sortParamSpec(spec);
}

export default function ComponentToolbar() {
    const { config, sidebarPosition, sidebarWidth } = useThreeDufConfig();
    const { categories, showConnection, showAlignmentMarks, allowCategoryCollapse } = config.toolbar;
    const [activeSidebarMint, setActiveSidebarMint] = useState("");
    const [activeSettingsMint, setActiveSettingsMint] = useState("");
    const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>(() => {
        const initial: Record<string, boolean> = {};
        for (const cat of categories) {
            if (cat.collapsedByDefault) initial[cat.name] = true;
        }
        return initial;
    });

    useEffect(() => {
        const onActivated = (payload: any) => setActiveSidebarMint(payload?.mint == null ? "" : String(payload.mint));
        const onSettings = (payload: any) => setActiveSettingsMint(payload?.mint == null ? "" : String(payload.mint));
        const onClose = () => {
            setActiveSidebarMint("");
            setActiveSettingsMint("");
        };
        EventBus.get().on(EventBus.SIDEBAR_COMPONENT_ACTIVATED, onActivated);
        EventBus.get().on(EventBus.SIDEBAR_SETTINGS_OPENED, onSettings);
        EventBus.get().on(EventBus.CLOSE_ALL_WINDOWS, onClose);
        return () => {
            EventBus.get().off(EventBus.SIDEBAR_COMPONENT_ACTIVATED, onActivated);
            EventBus.get().off(EventBus.SIDEBAR_SETTINGS_OPENED, onSettings);
            EventBus.get().off(EventBus.CLOSE_ALL_WINDOWS, onClose);
        };
    }, []);

    const getAnchor = (event: MouseEvent<HTMLButtonElement>) => {
        const rect = event.currentTarget.closest(".tool-row")?.getBoundingClientRect();
        const cardWidth = 420;
        if (sidebarPosition === "right") {
            const left = rect ? Math.max(12, rect.left - cardWidth - 12) : Math.max(12, window.innerWidth - sidebarWidth - cardWidth - 12);
            return { left, top: rect ? rect.top : 120 };
        }
        return rect
            ? { left: rect.right + 6, top: rect.top }
            : { left: sidebarWidth + 6, top: 120 };
    };

    const activateComponent = (mint: string) => {
        EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, { mint: null });
        if (activeSidebarMint === mint) {
            Registry.viewManager?.deactivateComponentPlacementTool();
            EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint: null });
            return;
        }
        Registry.viewManager?.deactivateComponentPlacementTool();
        const spec = specForMint(mint);
        EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint });
        Registry.viewManager?.activateComponentPlacementTool(mint, spec);
    };

    const openSettings = (mint: string, event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, {
            mint,
            placementPanelAnchor: getAnchor(event)
        });
        Registry.viewManager?.deactivateComponentPlacementTool();
        const spec = specForMint(mint);
        EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint });
        Registry.viewManager?.activateComponentPlacementTool(mint, spec);
    };

    const toggleConnection = () => {
        EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, { mint: null });
        if (activeSidebarMint === SIDEBAR_CONNECTION_ID) {
            Registry.viewManager?.resetToDefaultTool();
            EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint: null });
            return;
        }
        Registry.viewManager?.deactivateComponentPlacementTool();
        EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint: SIDEBAR_CONNECTION_ID });
        Registry.viewManager?.activateTool("Connection", "Connection");
    };

    const openConnectionSettings = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, {
            mint: SIDEBAR_CONNECTION_ID,
            placementPanelAnchor: getAnchor(event)
        });
        Registry.viewManager?.deactivateComponentPlacementTool();
        EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint: SIDEBAR_CONNECTION_ID });
        Registry.viewManager?.activateTool("Connection", "Connection");
    };

    const toggleCategory = (name: string) => {
        if (!allowCategoryCollapse) return;
        setCollapsedCategories(current => ({ ...current, [name]: !current[name] }));
    };

    return (
        <div>
            {(showConnection || showAlignmentMarks) && (
                <section className="sidebar-section">
                    <div className="sidebar-section-heading"><span>Features</span></div>
                    {showConnection && (
                        <div className="tool-row">
                            <button
                                type="button"
                                className={`tool-main ${activeSidebarMint === SIDEBAR_CONNECTION_ID ? "active" : ""}`}
                                onClick={toggleConnection}
                            >
                                Connection
                            </button>
                            <button
                                type="button"
                                className={`tool-settings ${activeSettingsMint === SIDEBAR_CONNECTION_ID ? "active" : ""}`}
                                title="Connection settings"
                                onClick={openConnectionSettings}
                            >
                                <span className="material-icons">settings</span>
                            </button>
                        </div>
                    )}
                    {showAlignmentMarks && (
                        <ToolRow
                            mint="ALIGNMENT MARKS"
                            active={activeSidebarMint === "ALIGNMENT MARKS"}
                            settingsActive={activeSettingsMint === "ALIGNMENT MARKS"}
                            onActivate={() => activateComponent("ALIGNMENT MARKS")}
                            onSettings={event => openSettings("ALIGNMENT MARKS", event)}
                        />
                    )}
                </section>
            )}
            {categories.map(category => {
                const isCollapsed = Boolean(collapsedCategories[category.name]);
                return (
                    <section className="sidebar-section" key={category.name}>
                        <div
                            className={`sidebar-section-heading ${allowCategoryCollapse ? "collapsible" : ""}`}
                            onClick={() => toggleCategory(category.name)}
                            role={allowCategoryCollapse ? "button" : undefined}
                            tabIndex={allowCategoryCollapse ? 0 : undefined}
                            aria-expanded={allowCategoryCollapse ? !isCollapsed : undefined}
                            onKeyDown={event => {
                                if (allowCategoryCollapse && (event.key === "Enter" || event.key === " ")) {
                                    event.preventDefault();
                                    toggleCategory(category.name);
                                }
                            }}
                        >
                            <span>{category.name}</span>
                            {allowCategoryCollapse && (
                                <span className="material-icons category-chevron">
                                    {isCollapsed ? "expand_more" : "expand_less"}
                                </span>
                            )}
                        </div>
                        {!isCollapsed &&
                            category.tools.map(mint => (
                                <ToolRow
                                    key={mint}
                                    mint={mint}
                                    active={activeSidebarMint === mint}
                                    settingsActive={activeSettingsMint === mint}
                                    onActivate={() => activateComponent(mint)}
                                    onSettings={event => openSettings(mint, event)}
                                />
                            ))}
                    </section>
                );
            })}
        </div>
    );
}

function ToolRow({
    mint,
    active,
    settingsActive,
    onActivate,
    onSettings
}: {
    mint: string;
    active: boolean;
    settingsActive: boolean;
    onActivate: () => void;
    onSettings: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
    return (
        <div className="tool-row" title={mint}>
            <button type="button" className={`tool-main ${active ? "active" : ""}`} onClick={onActivate}>
                <span className="tool-label">{mint}</span>
            </button>
            <button
                type="button"
                className={`tool-settings ${settingsActive ? "active" : ""}`}
                title={`${mint} settings`}
                onClick={onSettings}
            >
                <span className="material-icons">settings</span>
            </button>
        </div>
    );
}
