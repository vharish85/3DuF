import { useEffect, useRef, useState } from "react";
import Registry from "@/app/core/registry";
import EventBus, { SIDEBAR_CONNECTION_ID } from "@/events/events";
import { ComponentAPI } from "@/componentAPI";
import { sortParamSpec } from "@/constants/parameterDisplayOrder";
import { getParameterTooltip } from "@/constants/parameterTooltips";
import type { ParamRow } from "./ComponentToolbar";

const HIDDEN_KEYS = new Set(["connectionSpacing", "ID"]);

function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
}

function normalizeRowValue(row: ParamRow): number | string {
    const raw = typeof row.value === "string" ? row.value.trim() : row.value;
    if (raw === "") return row.min;
    const numeric = Number(raw);
    if (Number.isNaN(numeric)) return row.value;
    return clamp(numeric, row.min, row.max);
}

function specForObject(mint: string, params: any): ParamRow[] {
    const definition =
        ComponentAPI.getDefinitionForMINT(mint) ||
        ComponentAPI.getDefinition(mint) ||
        null;
    if (!definition) return [];
    const spec: ParamRow[] = [];
    for (const key in definition.heritable) {
        let value = definition.defaults[key];
        try {
            if (params?.hasParam && params.hasParam(key)) value = params.getValue(key);
        } catch {
            // Keep the library default if an imported/malformed parameter is missing.
        }
        const range = Number(definition.maximum[key]) - Number(definition.minimum[key]);
        spec.push({
            name: key,
            min: definition.minimum[key],
            max: definition.maximum[key],
            value,
            units: definition.units[key],
            step: range / 10
        });
    }
    return sortParamSpec(spec);
}

function ParameterTable({
    title,
    entityId,
    spec,
    onChange,
    onBlur
}: {
    title: string;
    entityId: string;
    spec: ParamRow[];
    onChange: (key: string, value: number | string) => void;
    onBlur?: (key: string) => void;
}) {
    const visible = spec.filter(row => row.name && !HIDDEN_KEYS.has(row.name));
    return (
        <div className="parameter-table-wrap">
            <table className="parameter-table">
                <thead>
                    <tr><th>Parameter</th><th>Value</th></tr>
                </thead>
                <tbody>
                    {entityId && (
                        <tr>
                            <td title={getParameterTooltip(title, "ID")}><code>ID</code></td>
                            <td><input className="param-id" readOnly value={entityId} /></td>
                        </tr>
                    )}
                    {visible.map(row => (
                        <tr key={row.name}>
                            <td title={getParameterTooltip(title, row.name)}><code>{row.name}</code></td>
                            <td>
                                <div className="value-with-unit">
                                    <input
                                        type="number"
                                        step="any"
                                        min={row.min}
                                        max={row.max}
                                        value={String(row.value)}
                                        onChange={event => onChange(row.name, event.target.value)}
                                        onBlur={() => onBlur?.(row.name)}
                                    />
                                    {row.units && <span>{row.units}</span>}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function ComponentContextMenu() {
    const [active, setActive] = useState(false);
    const [sidebarPlacement, setSidebarPlacement] = useState(false);
    const [mint, setMint] = useState("");
    const [spec, setSpec] = useState<ParamRow[]>([]);
    const [component, setComponent] = useState<any>(null);
    const [left, setLeft] = useState(500);
    const [top, setTop] = useState(100);
    const [renameOpen, setRenameOpen] = useState(false);
    const [name, setName] = useState("");
    const [moveOpen, setMoveOpen] = useState(false);
    const [moveX, setMoveX] = useState(0);
    const [moveY, setMoveY] = useState(0);
    const [arrayOpen, setArrayOpen] = useState(false);
    const [dimX, setDimX] = useState(1);
    const [dimY, setDimY] = useState(1);
    const [spacingX, setSpacingX] = useState(10);
    const [spacingY, setSpacingY] = useState(10);
    const sidebarPlacementRef = useRef(false);
    sidebarPlacementRef.current = sidebarPlacement;

    const close = () => {
        setActive(false);
        setSidebarPlacement(false);
        setRenameOpen(false);
        setMoveOpen(false);
        setArrayOpen(false);
    };

    useEffect(() => {
        const onComponent = (event: any, nextComponent: any) => {
            if (!nextComponent) return;
            setComponent(nextComponent);
            setMint(nextComponent.mint);
            setName(nextComponent.name);
            setSpec(specForObject(nextComponent.mint, nextComponent.params));
            setSidebarPlacement(false);
            setRenameOpen(false);
            setMoveOpen(false);
            setArrayOpen(false);
            setActive(true);
            setLeft(event?.clientX ? Math.min(event.clientX + 12, window.innerWidth - 444) : 500);
            setTop(event?.clientY ? Math.min(event.clientY + 12, window.innerHeight - 420) : 100);
        };
        const onConnection = () => close();
        const onClose = () => close();
        const onSidebarSettings = (payload: any) => {
            if (!payload?.mint || payload.mint === SIDEBAR_CONNECTION_ID) {
                close();
                return;
            }
            const nextMint = String(payload.mint);
            setMint(nextMint);
            setSidebarPlacement(true);
            setComponent(null);
            setSpec(specForObject(nextMint, null));
            setActive(true);
            const anchor = payload.placementPanelAnchor;
            setLeft(anchor?.left != null ? Math.min(Math.max(12, anchor.left), window.innerWidth - 444) : 260);
            setTop(anchor?.top != null ? Math.min(Math.max(12, anchor.top), window.innerHeight - 420) : 100);
        };
        const onSidebarPlacement = (payload: any) => {
            const nextMint = payload?.mint;
            if (nextMint == null || nextMint === "") {
                if (sidebarPlacementRef.current) close();
            }
        };
        EventBus.get().on(EventBus.DBL_CLICK_COMPONENT, onComponent);
        EventBus.get().on(EventBus.DBL_CLICK_CONNECTION, onConnection);
        EventBus.get().on(EventBus.CLOSE_ALL_WINDOWS, onClose);
        EventBus.get().on(EventBus.SIDEBAR_SETTINGS_OPENED, onSidebarSettings);
        EventBus.get().on(EventBus.SIDEBAR_COMPONENT_ACTIVATED, onSidebarPlacement);
        return () => {
            EventBus.get().off(EventBus.DBL_CLICK_COMPONENT, onComponent);
            EventBus.get().off(EventBus.DBL_CLICK_CONNECTION, onConnection);
            EventBus.get().off(EventBus.CLOSE_ALL_WINDOWS, onClose);
            EventBus.get().off(EventBus.SIDEBAR_SETTINGS_OPENED, onSidebarSettings);
            EventBus.get().off(EventBus.SIDEBAR_COMPONENT_ACTIVATED, onSidebarPlacement);
        };
    }, []);

    const updateRow = (key: string, value: number | string) => {
        setSpec(current => current.map(row => (row.name === key ? { ...row, value } : row)));
    };

    const clampRow = (key: string) => {
        setSpec(current => current.map(row => (row.name === key ? { ...row, value: normalizeRowValue(row) } : row)));
    };

    const apply = () => {
        const clampedSpec = spec.map(row => ({ ...row, value: normalizeRowValue(row) }));
        setSpec(clampedSpec);
        for (const row of clampedSpec) {
            if (sidebarPlacement) {
                const type = ComponentAPI.getTypeForMINT(mint);
                if (type) Registry.viewManager?.adjustParams(type, row.name, row.value);
            } else if (component) {
                component.updateParameter(row.name, row.value);
            }
        }
        if (sidebarPlacement) {
            Registry.viewManager?.deactivateComponentPlacementTool();
            const definition = ComponentAPI.getDefinitionForMINT(mint);
            if (definition) Registry.viewManager?.activateComponentPlacementTool(mint, clampedSpec);
        } else {
            Registry.viewManager?.refresh(true);
        }
    };

    const reset = () => {
        if (sidebarPlacement) {
            const libType = ComponentAPI.getTypeForMINT(mint);
            if (libType) {
                const object = (ComponentAPI as any).library[libType]?.object;
                object?.resetToFactoryParameterDefaults?.();
                setSpec(specForObject(mint, null));
            }
            return;
        }
        if (!component) return;
        const snapshot = Registry.viewManager?.resolveComponentResetParams(component);
        if (snapshot) {
            for (const key of Object.keys(snapshot)) component.updateParameter(key, snapshot[key]);
        } else {
            const definition = ComponentAPI.getDefinitionForMINT(component.mint);
            if (definition) {
                for (const key in definition.heritable) {
                    component.updateParameter(key, definition.defaults[key]);
                }
            }
        }
        setSpec(specForObject(component.mint, component.params));
        Registry.viewManager?.refresh(true);
    };

    const deleteComponent = () => {
        if (component?.id) {
            const featureIds = component.featureIDs?.slice() || [];
            for (const featureId of featureIds) Registry.viewManager?.removeFeatureByID(featureId);
            const connection = Registry.currentDevice?.removeComponent(component);
            if (connection) Registry.viewManager?.updatesConnectionRender(connection);
            Registry.viewManager?.view.clearSelectedItems();
            Registry.viewManager?.refresh(true);
        }
        close();
        EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint: null });
        EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, { mint: null });
    };

    const openMove = () => {
        if (!component) return;
        const center = component.getCenterPosition();
        setMoveX(Math.round(Number(center?.[0] ?? 0)));
        setMoveY(Math.round(Number(center?.[1] ?? 0)));
        setMoveOpen(true);
        Registry.viewManager?.activateTool("MoveTool");
        Registry.viewManager?.tools.MoveTool.activate(component, (x: number, y: number) => {
            setMoveX(Math.round(Number(x)));
            setMoveY(Math.round(Number(y)));
        });
    };
    const saveMove = () => {
        component?.updateComponentPosition([moveX, moveY]);
        Registry.viewManager?.tools.MoveTool.deactivate();
        setMoveOpen(false);
    };
    const cancelMove = () => {
        Registry.viewManager?.tools.MoveTool.revertToOriginalPosition();
        Registry.viewManager?.tools.MoveTool.deactivate();
        setMoveOpen(false);
    };

    const openArray = () => {
        if (!component) return;
        setArrayOpen(true);
        Registry.viewManager?.activateTool("GenerateArrayTool");
        Registry.viewManager?.tools.GenerateArrayTool.activate(component);
    };
    const saveArray = () => {
        Registry.viewManager?.tools.GenerateArrayTool.generateArray(
            dimX,
            dimY,
            spacingX * 1000,
            spacingY * 1000
        );
        Registry.viewManager?.tools.GenerateArrayTool.deactivate();
        setArrayOpen(false);
    };

    const copyToAll = () => {
        if (!component || !Registry.currentDevice) return;
        const clampedSpec = spec.map(row => ({ ...row, value: normalizeRowValue(row) }));
        setSpec(clampedSpec);
        for (const candidate of Registry.currentDevice.components || []) {
            if (candidate.id === component.id || candidate.mint !== component.mint) continue;
            for (const row of clampedSpec) {
                candidate.updateParameter(row.name, row.value);
            }
        }
        Registry.viewManager?.refresh(true);
    };

    if (!active) return null;

    return (
        <>
            <div className="settings-context-card component-context-card" style={{ left, top }}>
                <button type="button" className="settings-corner-close" aria-label="Close" onClick={() => {
                    close();
                    EventBus.get().emit(EventBus.SIDEBAR_COMPONENT_ACTIVATED, { mint: null });
                    EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, { mint: null });
                }}>×</button>
                <div className="settings-panel-heading">
                    <span>{mint}</span>
                    <div className="heading-actions">
                        <button type="button" className="button small blue" onClick={apply}>Apply</button>
                        <button type="button" className="button small orange" onClick={reset}>Reset</button>
                    </div>
                </div>
                {!sidebarPlacement && (
                    <>
                        {renameOpen ? (
                            <div className="rename-row">
                                <input value={name} onChange={event => setName(event.target.value)} aria-label="Component name" />
                                <button type="button" onClick={() => setRenameOpen(false)}>×</button>
                                <button type="button" onClick={() => {
                                    if (component) component.name = name;
                                    setRenameOpen(false);
                                }}>✓</button>
                            </div>
                        ) : null}
                        <div className="context-action-toolbar">
                            <button type="button" title="Duplicate copy" onClick={() => Registry.viewManager?.initiateCopy()}>
                                <span className="material-icons">file_copy</span>
                            </button>
                            <button type="button" title="Delete" onClick={deleteComponent}>
                                <span className="material-icons">delete</span>
                            </button>
                            <button type="button" title="Move" onClick={openMove}>
                                <span className="material-icons">open_with</span>
                            </button>
                            <button type="button" title="Change all" onClick={copyToAll}>
                                <span className="material-icons">select_all</span>
                            </button>
                            <button type="button" title="Rename" onClick={() => setRenameOpen(open => !open)}>
                                <span className="material-icons">title</span>
                            </button>
                            <button type="button" title="Generate array" onClick={openArray}>
                                <span className="material-icons">grid_view</span>
                            </button>
                        </div>
                    </>
                )}
                <div className="settings-panel-body">
                    <ParameterTable
                        title={mint}
                        entityId={sidebarPlacement ? "" : (component?.id || component?.name || "")}
                        spec={spec}
                        onChange={updateRow}
                        onBlur={clampRow}
                    />
                </div>
            </div>

            {moveOpen && (
                <div className="modal-backdrop nested-modal">
                    <div className="modal-card small-modal" role="dialog" aria-label="Move component">
                        <div className="modal-heading"><span>Move component</span></div>
                        <div className="modal-body">
                            <label className="form-field"><span>X (&mu;m)</span><input type="number" value={moveX} onChange={event => {
                                const value = Number(event.target.value);
                                setMoveX(value);
                                component?.updateComponentPosition([value, moveY]);
                            }} /></label>
                            <label className="form-field"><span>Y (&mu;m)</span><input type="number" value={moveY} onChange={event => {
                                const value = Number(event.target.value);
                                setMoveY(value);
                                component?.updateComponentPosition([moveX, value]);
                            }} /></label>
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="button green" onClick={saveMove}>Save</button>
                            <button type="button" className="button red" onClick={cancelMove}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}
            {arrayOpen && (
                <div className="modal-backdrop nested-modal">
                    <div className="modal-card small-modal" role="dialog" aria-label="Generate array">
                        <div className="modal-heading"><span>Generate Array</span></div>
                        <div className="modal-body">
                            <div className="form-grid">
                                <label className="form-field"><span>Dim X</span><input type="number" min="1" value={dimX} onChange={event => setDimX(Math.max(1, Number(event.target.value)))} /></label>
                                <label className="form-field"><span>Dim Y</span><input type="number" min="1" value={dimY} onChange={event => setDimY(Math.max(1, Number(event.target.value)))} /></label>
                                <label className="form-field"><span>X Spacing (mm)</span><input type="number" min="0" value={spacingX} onChange={event => setSpacingX(Number(event.target.value))} /></label>
                                <label className="form-field"><span>Y Spacing (mm)</span><input type="number" min="0" value={spacingY} onChange={event => setSpacingY(Number(event.target.value))} /></label>
                            </div>
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="button green" onClick={saveArray}>Save</button>
                            <button type="button" className="button red" onClick={() => {
                                Registry.viewManager?.tools.GenerateArrayTool.deactivate();
                                setArrayOpen(false);
                            }}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export function ConnectionContextMenu() {
    const [active, setActive] = useState(false);
    const [sidebarPlacement, setSidebarPlacement] = useState(false);
    const [connection, setConnection] = useState<any>(null);
    const [left, setLeft] = useState(500);
    const [top, setTop] = useState(100);
    const [spec, setSpec] = useState<ParamRow[]>([]);
    const [profile, setProfile] = useState("CHANNEL");
    const [name, setName] = useState("");
    const [renameOpen, setRenameOpen] = useState(false);

    const close = () => {
        setActive(false);
        setSidebarPlacement(false);
        setRenameOpen(false);
    };

    const rebuildSpec = (nextConnection: any, nextProfile: string) => {
        const definition = ComponentAPI.getDefinition("Connection") || ComponentAPI.getDefinitionForMINT("CHANNEL");
        if (!definition) {
            setSpec([]);
            return;
        }
        const rounded = nextProfile.includes("ROUND");
        let channelWidth = definition.defaults.channelWidth ?? 800;
        let depth = definition.defaults.depth ?? 250;
        let spacing = definition.defaults.connectionSpacing ?? 1600;
        try {
            if (nextConnection?.params?.hasParam("channelWidth")) channelWidth = nextConnection.params.getValue("channelWidth");
            if (nextConnection?.params?.hasParam("depth")) depth = nextConnection.params.getValue("depth");
            if (nextConnection?.params?.hasParam("connectionSpacing")) spacing = nextConnection.params.getValue("connectionSpacing");
        } catch {
            // Use defaults.
        }
        const rows: ParamRow[] = [
            { name: "connectionSpacing", min: definition.minimum.connectionSpacing, max: definition.maximum.connectionSpacing, value: spacing, units: definition.units.connectionSpacing, step: (definition.maximum.connectionSpacing - definition.minimum.connectionSpacing) / 10 },
            { name: "channelWidth", min: definition.minimum.channelWidth, max: definition.maximum.channelWidth, value: channelWidth, units: definition.units.channelWidth, step: (definition.maximum.channelWidth - definition.minimum.channelWidth) / 10 }
        ];
        if (!rounded) rows.push({
            name: "depth",
            min: definition.minimum.depth,
            max: definition.maximum.depth,
            value: depth,
            units: definition.units.depth,
            step: (definition.maximum.depth - definition.minimum.depth) / 10
        });
        setSpec(sortParamSpec(rows));
    };

    useEffect(() => {
        const onConnection = (event: any, nextConnection: any) => {
            if (!nextConnection) return;
            setConnection(nextConnection);
            setSidebarPlacement(false);
            setName(nextConnection.name);
            let crossSection = 0;
            try {
                if (nextConnection.params?.hasParam("crossSection")) crossSection = Number(nextConnection.params.getValue("crossSection"));
            } catch {
                // Default to square channel.
            }
            const nextProfile = crossSection >= 0.5 ? "ROUNDED CHANNEL" : "CHANNEL";
            setProfile(nextProfile);
            rebuildSpec(nextConnection, nextProfile);
            setActive(true);
            setLeft(event?.clientX ? Math.min(event.clientX + 12, window.innerWidth - 444) : 500);
            setTop(event?.clientY ? Math.min(event.clientY + 12, window.innerHeight - 420) : 100);
        };
        const onSidebarSettings = (payload: any) => {
            if (payload?.mint !== SIDEBAR_CONNECTION_ID) {
                close();
                return;
            }
            const definition = ComponentAPI.getDefinition("Connection");
            const nextProfile = Number(definition?.defaults?.crossSection ?? 0) >= 0.5 ? "ROUNDED CHANNEL" : "CHANNEL";
            setConnection(null);
            setSidebarPlacement(true);
            setRenameOpen(false);
            setProfile(nextProfile);
            rebuildSpec(null, nextProfile);
            setActive(true);
            const anchor = payload.placementPanelAnchor;
            setLeft(anchor?.left != null ? Math.min(Math.max(12, anchor.left), window.innerWidth - 444) : 260);
            setTop(anchor?.top != null ? Math.min(Math.max(12, anchor.top), window.innerHeight - 420) : 100);
        };
        const onComponent = () => close();
        const onClose = () => close();
        const onSidebar = (payload: any) => {
            if (payload?.mint !== SIDEBAR_CONNECTION_ID) close();
        };
        EventBus.get().on(EventBus.DBL_CLICK_CONNECTION, onConnection);
        EventBus.get().on(EventBus.DBL_CLICK_COMPONENT, onComponent);
        EventBus.get().on(EventBus.CLOSE_ALL_WINDOWS, onClose);
        EventBus.get().on(EventBus.SIDEBAR_SETTINGS_OPENED, onSidebarSettings);
        EventBus.get().on(EventBus.SIDEBAR_COMPONENT_ACTIVATED, onSidebar);
        return () => {
            EventBus.get().off(EventBus.DBL_CLICK_CONNECTION, onConnection);
            EventBus.get().off(EventBus.DBL_CLICK_COMPONENT, onComponent);
            EventBus.get().off(EventBus.CLOSE_ALL_WINDOWS, onClose);
            EventBus.get().off(EventBus.SIDEBAR_SETTINGS_OPENED, onSidebarSettings);
            EventBus.get().off(EventBus.SIDEBAR_COMPONENT_ACTIVATED, onSidebar);
        };
    }, []);

    const updateRow = (key: string, value: number | string) => {
        setSpec(current => current.map(row => (row.name === key ? { ...row, value } : row)));
    };

    const clampRow = (key: string) => {
        setSpec(current => current.map(row => (row.name === key ? { ...row, value: normalizeRowValue(row) } : row)));
    };

    const changeProfile = (nextProfile: string) => {
        setProfile(nextProfile);
        rebuildSpec(connection, nextProfile);
    };

    const apply = () => {
        const clampedSpec = spec.map(row => ({ ...row, value: normalizeRowValue(row) }));
        setSpec(clampedSpec);
        const crossSection = profile.includes("ROUND") ? 1 : 0;
        if (sidebarPlacement) {
            for (const row of clampedSpec) {
                Registry.viewManager?.adjustParams("Connection", row.name, row.value);
            }
            Registry.viewManager?.adjustParams("Connection", "crossSection", crossSection);
            return;
        }
        if (!connection) return;
        for (const row of clampedSpec) {
            connection.updateParameter(row.name, row.value);
        }
        connection.updateParameter("crossSection", crossSection);
        Registry.viewManager?.refresh(true);
    };

    const reset = () => {
        if (sidebarPlacement) {
            const object = (ComponentAPI as any).library?.Connection?.object;
            object?.resetToFactoryParameterDefaults?.();
            setProfile("CHANNEL");
            rebuildSpec(null, "CHANNEL");
            return;
        }
        if (!connection) return;
        const snapshot = Registry.viewManager?.resolveConnectionResetParams(connection);
        if (snapshot) {
            for (const key of Object.keys(snapshot)) {
                if (!["position", "start", "end", "wayPoints", "segments"].includes(key)) {
                    connection.updateParameter(key, snapshot[key]);
                }
            }
        } else {
            const definition = ComponentAPI.getDefinition("Connection");
            if (definition) {
                connection.updateParameter("connectionSpacing", definition.defaults.connectionSpacing);
                connection.updateParameter("channelWidth", definition.defaults.channelWidth);
                connection.updateParameter("depth", definition.defaults.depth);
                connection.updateParameter("crossSection", definition.defaults.crossSection ?? 0);
            }
        }
        rebuildSpec(connection, profile);
        Registry.viewManager?.refresh(true);
    };

    const deleteConnection = () => {
        if (connection) Registry.currentDevice?.removeConnection(connection);
        Registry.viewManager?.view.clearSelectedItems();
        Registry.viewManager?.refresh(true);
        close();
    };

    if (!active) return null;

    return (
        <div className="settings-context-card connection-context-card" style={{ left, top }}>
            <button type="button" className="settings-corner-close" aria-label="Close" onClick={() => {
                close();
                if (sidebarPlacement) {
                    EventBus.get().emit(EventBus.SIDEBAR_SETTINGS_OPENED, { mint: null });
                }
            }}>×</button>
            <div className="settings-panel-heading">
                <span>Connection</span>
                <div className="heading-actions">
                    <button type="button" className="button small blue" onClick={apply}>Apply</button>
                    <button type="button" className="button small orange" onClick={reset}>Reset</button>
                </div>
            </div>
            {!sidebarPlacement && (
                <>
                    {renameOpen ? (
                        <div className="rename-row">
                            <input value={name} onChange={event => setName(event.target.value)} aria-label="Connection name" />
                            <button type="button" onClick={() => setRenameOpen(false)}>×</button>
                            <button type="button" onClick={() => {
                                if (connection) connection.name = name;
                                setRenameOpen(false);
                            }}>✓</button>
                        </div>
                    ) : null}
                    <div className="context-action-toolbar">
                        <button type="button" title="Delete" onClick={deleteConnection}>
                            <span className="material-icons">delete</span>
                        </button>
                        <button type="button" title="Rename" onClick={() => setRenameOpen(open => !open)}>
                            <span className="material-icons">title</span>
                        </button>
                    </div>
                </>
            )}
            <div className="settings-panel-body">
                <label className="form-field">
                    <span>Channel type</span>
                    <select value={profile} onChange={event => changeProfile(event.target.value)}>
                        {["CHANNEL", "ROUNDED CHANNEL"].map(item => <option key={item} value={item}>{item}</option>)}
                    </select>
                </label>
                <ParameterTable
                    title="Connection"
                    entityId={sidebarPlacement ? "" : (connection?.id || connection?.name || "")}
                    spec={spec}
                    onChange={updateRow}
                    onBlur={clampRow}
                />
            </div>
        </div>
    );
}
