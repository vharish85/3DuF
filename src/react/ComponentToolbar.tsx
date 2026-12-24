import { useEffect, useState } from "react";
import { ComponentAPI } from "@/componentAPI";
import Registry from "@/app/core/registry";
import EventBus, { SIDEBAR_CONNECTION_ID } from "@/events/events";
import { sortParamSpec } from "@/constants/parameterDisplayOrder";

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

const categories: Array<{ name: string; tools: string[] }> = [
    { name: "Distribute", tools: ["PORT", "VIA", "YTREE", "TREE", "MUX", "MUX3D", "TRANSPOSER"] },
    { name: "Control", tools: ["VALVE3D", "VALVE", "PUMP3D", "PUMP"] },
    { name: "Mix", tools: ["MIXER", "MIXER3D", "TOROIDAL MIXER", "GRADIENT GENERATOR", "CURVED MIXER", "ROTARY MIXER"] },
    { name: "Storage", tools: ["LONG CELL TRAP", "SQUARE CELL TRAP", "REACTION CHAMBER", "DIAMOND REACTION CHAMBER", "TERRACE"] },
    { name: "Process", tools: ["LL CHAMBER", "FILTER", "DOGBONE INSERT", "LOGIC ARRAY", "DROPLET SORTER"] },
    { name: "Droplet", tools: ["NOZZLE DROPLET GENERATOR", "DROPLET CAPACITANCE SENSOR", "DROPLET MERGER", "DROPLET MERGER JUNCTION", "PICOINJECTOR", "DROPLET SPLITTER", "DROPLET GENERATOR FLOW FOCUS"] }
];

export default function ComponentToolbar() {
    const [activeSidebarMint, setActiveSidebarMint] = useState("");
    const [activeSettingsMint, setActiveSettingsMint] = useState("");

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

    const openSettings = (mint: string, event: React.MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        const rect = event.currentTarget.closest(".tool-row")?.getBoundingClientRect();
        const anchor = rect
            ? { left: rect.right, top: rect.top }
            : { left: 240, top: 120 };
        EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, {
            mint,
            placementPanelAnchor: anchor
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

    const openConnectionSettings = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        const rect = event.currentTarget.closest(".tool-row")?.getBoundingClientRect();
        EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, {
            mint: SIDEBAR_CONNECTION_ID,
            placementPanelAnchor: rect
                ? { left: rect.right, top: rect.top }
                : { left: 240, top: 120 }
        });
        Registry.viewManager?.deactivateComponentPlacementTool();
        EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint: SIDEBAR_CONNECTION_ID });
        Registry.viewManager?.activateTool("Connection", "Connection");
    };

    return (
        <div>
            <section className="sidebar-section">
                <div className="sidebar-section-heading"><span>Features</span></div>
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
                {["AlignmentMarks"].map(mint => (
                    <ToolRow
                        key={mint}
                        mint="ALIGNMENT MARKS"
                        active={activeSidebarMint === "ALIGNMENT MARKS"}
                        settingsActive={activeSettingsMint === "ALIGNMENT MARKS"}
                        onActivate={() => activateComponent("AlignmentMarks")}
                        onSettings={event => openSettings("ALIGNMENT MARKS", event)}
                    />
                ))}
            </section>
            {categories.map(category => (
                <section className="sidebar-section" key={category.name}>
                    <div className="sidebar-section-heading"><span>{category.name}</span></div>
                    {category.tools.map(mint => (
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
            ))}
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
    onSettings: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) {
    return (
        <div className="tool-row" title={mint}>
            <button type="button" className={`tool-main ${active ? "active" : ""}`} onClick={onActivate}>
                {mint.length > 15 ? mint.slice(0, 15) : mint}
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
