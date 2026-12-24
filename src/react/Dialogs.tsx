import { useEffect, useRef, useState, type ReactNode } from "react";
import DxfParser from "dxf-parser";
import Registry from "@/app/core/registry";
import { buildDeviceJsonFromDxf } from "@/app/import/dxfDeviceImport";
import { useThreeDufConfig } from "./config";

export function Modal({
    open,
    title,
    onClose,
    children,
    actions
}: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    actions?: ReactNode;
}) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    if (!open) return null;
    return (
        <div className="modal-backdrop" role="presentation" onMouseDown={event => {
            if (event.target === event.currentTarget) onClose();
        }}>
            <div className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
                <div className="modal-heading">
                    <span>{title}</span>
                    <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
                </div>
                <div className="modal-body">{children}</div>
                {actions && <div className="modal-actions">{actions}</div>}
            </div>
        </div>
    );
}

function DialogButton({
    label,
    open,
    setOpen,
    className = ""
}: {
    label: string;
    open: boolean;
    setOpen: (open: boolean) => void;
    className?: string;
}) {
    return (
        <button type="button" className={`sidebar-button ${className}`} onClick={() => setOpen(!open)}>
            {label}
        </button>
    );
}

export function EditDeviceDialog() {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [xSpan, setXSpan] = useState("");
    const [ySpan, setYSpan] = useState("");

    const sync = () => {
        const device = Registry.currentDevice;
        if (!device) return;
        setName(device.name || "");
        setXSpan(String(Number(device.getXSpan()) / 1000));
        setYSpan(String(Number(device.getYSpan()) / 1000));
    };
    useEffect(() => {
        sync();
        window.addEventListener("threeduf-device-loaded", sync);
        return () => window.removeEventListener("threeduf-device-loaded", sync);
    }, []);

    useEffect(() => {
        if (open) sync();
    }, [open]);

    const save = () => {
        const device = Registry.currentDevice;
        if (!device) return;
        const parsedX = Number(xSpan);
        const parsedY = Number(ySpan);
        if (!Number.isFinite(parsedX) || parsedX <= 0 || !Number.isFinite(parsedY) || parsedY <= 0) {
            alert("X-Span and Y-Span must be positive numbers.");
            return;
        }
        device.name = name;
        device.setXSpan(parsedX * 1000);
        device.setYSpan(parsedY * 1000);
        Registry.viewManager?.view.showActiveLayer();
        Registry.viewManager?.updateDevice(device, false);
        setOpen(false);
    };

    return (
        <>
            <DialogButton label="Edit Device" open={open} setOpen={setOpen} />
            <Modal open={open} title="Edit Device" onClose={() => setOpen(false)} actions={
                <>
                    <button type="button" className="button green" onClick={save}>Save</button>
                    <button type="button" className="button red" onClick={() => setOpen(false)}>Cancel</button>
                </>
            }>
                <label className="form-field">
                    <span>Device Name</span>
                    <input value={name} onChange={event => setName(event.target.value)} />
                </label>
                <label className="form-field">
                    <span>X-Span (mm)</span>
                    <input type="number" step="0.001" value={xSpan} onChange={event => setXSpan(event.target.value)} />
                </label>
                <label className="form-field">
                    <span>Y-Span (mm)</span>
                    <input type="number" step="0.001" value={ySpan} onChange={event => setYSpan(event.target.value)} />
                </label>
            </Modal>
        </>
    );
}

export function InsertTextDialog() {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    const [fontSize, setFontSize] = useState("12");
    const [layerIndex, setLayerIndex] = useState(0);
    const [layers, setLayers] = useState<any[]>([]);

    useEffect(() => {
        if (!open) return;
        const currentLayers = Registry.currentDevice?.layers || [];
        setLayers(currentLayers);
        const activeLayer = Registry.viewManager?.activeRenderLayerIndex ?? 0;
        if (activeLayer >= 0 && activeLayer < currentLayers.length) {
            setLayerIndex(activeLayer);
        }
        const tool = Registry.viewManager?.tools.InsertTextTool;
        if (tool?.fontSize != null) setFontSize(String(tool.fontSize));
    }, [open]);

    const insert = () => {
        const tool = Registry.viewManager?.tools.InsertTextTool;
        if (tool) {
            tool.text = text;
            const parsedSize = parseInt(fontSize, 10);
            tool.fontSize = Number.isFinite(parsedSize) && parsedSize > 0 ? parsedSize : 12;
        }
        Registry.viewManager?.setActiveRenderLayer(layerIndex);
        Registry.viewManager?.activateTool("InsertTextTool");
        setOpen(false);
    };

    return (
        <>
            <DialogButton label="Insert Text" open={open} setOpen={setOpen} />
            <Modal open={open} title="Insert Text" onClose={() => setOpen(false)} actions={
                <>
                    <button type="button" className="button green" onClick={insert}>Insert</button>
                    <button type="button" className="button red" onClick={() => setOpen(false)}>Cancel</button>
                </>
            }>
                <label className="form-field">
                    <span>Text</span>
                    <input value={text} onChange={event => setText(event.target.value)} />
                </label>
                <label className="form-field">
                    <span>Font Size</span>
                    <input type="number" min="1" value={fontSize} onChange={event => setFontSize(event.target.value)} />
                </label>
                <label className="form-field">
                    <span>Layer</span>
                    <select value={layerIndex} onChange={event => setLayerIndex(Number(event.target.value))}>
                        {layers.map((layer, index) => (
                            <option key={index} value={index}>Layer {Math.floor(index / 3) + 1} - {layer.name}</option>
                        ))}
                    </select>
                </label>
            </Modal>
        </>
    );
}

function parseJson(raw: string) {
    const text = raw.trim();
    if (!text) throw new Error("JSON file is empty.");
    if (/^<!doctype html/i.test(text) || /^<html/i.test(text)) throw new Error("Received HTML instead of JSON.");
    if (text === "[object Object]") throw new Error("JSON content is corrupted as [object Object].");
    let parsed = JSON.parse(text);
    if (typeof parsed === "string") parsed = JSON.parse(parsed);
    if (!parsed || typeof parsed !== "object") throw new Error("Parsed JSON must be an object.");
    return parsed;
}

export function ImportDialog() {
    const [open, setOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [fileName, setFileName] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    const consumeFile = (nextFile: File) => {
        const ext = nextFile.name.toLowerCase().split(".").pop();
        if (ext !== "json" && ext !== "dxf") {
            alert("Only .json and .dxf files are supported.");
            setFile(null);
            setFileName("");
            return;
        }
        setFile(nextFile);
        setFileName(nextFile.name);
    };

    const readText = () => new Promise<string>((resolve, reject) => {
        if (!file) return reject(new Error("No file selected."));
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsText(file);
    });

    const confirm = async (fromKeyboard = false) => {
        if (!file) {
            if (!fromKeyboard) alert("Please choose a .json or .dxf file first.");
            return;
        }
        try {
            if (!Registry.viewManager) throw new Error("3DuF view manager is not ready.");
            const text = await readText();
            if (fileName.toLowerCase().endsWith(".dxf")) {
                const parser = new DxfParser();
                const parsed = parser.parseSync(text);
                const deviceJson = buildDeviceJsonFromDxf(parsed, fileName);
                Registry.viewManager.loadDeviceFromJSON(deviceJson);
            } else {
                Registry.viewManager.loadDeviceFromJSON(parseJson(text));
            }
            Registry.viewManager.updateGrid();
            Registry.viewManager.refresh();
            window.dispatchEvent(new CustomEvent("threeduf-device-loaded"));
            setOpen(false);
        } catch (error) {
            alert(`Import failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    };

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Enter" || event.key === "NumpadEnter") {
                event.preventDefault();
                event.stopPropagation();
                confirm(true);
            }
        };
        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [open, file, fileName]);

    return (
        <>
            <DialogButton label="Import (.json / .dxf)" open={open} setOpen={setOpen} />
            <Modal open={open} title="Import (.json / .dxf)" onClose={() => setOpen(false)} actions={
                <>
                    <button type="button" className="button green" onClick={() => confirm(false)}>Confirm</button>
                    <button type="button" className="button red" onClick={() => setOpen(false)}>Cancel</button>
                </>
            }>
                <p>Supported input formats: JSON and DXF only</p>
                <div
                    className="drop-zone"
                    onDragOver={event => event.preventDefault()}
                    onDrop={event => {
                        event.preventDefault();
                        const nextFile = event.dataTransfer.files?.[0];
                        if (nextFile) consumeFile(nextFile);
                    }}
                >
                    Drop a .json or .dxf file here
                </div>
                <input
                    ref={inputRef}
                    type="file"
                    accept=".json,.dxf,application/json"
                    style={{ display: "none" }}
                    onChange={event => {
                        const nextFile = event.target.files?.[0];
                        if (nextFile) consumeFile(nextFile);
                    }}
                />
                <div className="file-picker">
                    <button type="button" className="button" onClick={() => inputRef.current?.click()}>Choose File</button>
                    <span>{fileName || "No file chosen"}</span>
                </div>
            </Modal>
        </>
    );
}

export function EditBorderDialog() {
    const [open, setOpen] = useState(false);
    const [parsed, setParsed] = useState<any>(null);
    const [fileName, setFileName] = useState("");

    const consumeFile = (file: File) => {
        setFileName(file.name);
        const reader = new FileReader();
        reader.onload = () => {
            try {
                setParsed(new DxfParser().parseSync(String(reader.result || "")));
            } catch (error) {
                alert(`Unable to parse DXF border: ${error instanceof Error ? error.message : String(error)}`);
            }
        };
        reader.readAsText(file);
    };

    const importBorder = () => {
        if (!parsed) {
            alert("Choose a DXF border file first.");
            return;
        }
        Registry.viewManager?.deleteBorder();
        Registry.viewManager?.importBorder(parsed);
    };
    const deleteBorder = () => {
        Registry.viewManager?.deleteBorder();
        Registry.viewManager?.generateBorder();
    };

    return (
        <>
            <DialogButton label="Edit Border" open={open} setOpen={setOpen} />
            <Modal open={open} title="Edit Border" onClose={() => setOpen(false)} actions={
                <>
                    <button type="button" className="button green" onClick={importBorder}>Import Border</button>
                    <button type="button" className="button red" onClick={deleteBorder}>Delete Border</button>
                    <button type="button" className="button" onClick={() => setOpen(false)}>Close</button>
                </>
            }>
                <div className="drop-zone" onDragOver={event => event.preventDefault()} onDrop={event => {
                    event.preventDefault();
                    const file = event.dataTransfer.files?.[0];
                    if (file) consumeFile(file);
                }}>
                    Drag a DXF border file here
                </div>
                <input
                    type="file"
                    accept=".dxf"
                    onChange={event => {
                        const file = event.target.files?.[0];
                        if (file) consumeFile(file);
                    }}
                />
                {fileName && <p>{fileName}</p>}
            </Modal>
        </>
    );
}

export function HelpDialog() {
    const { config } = useThreeDufConfig();
    const { branding } = config;
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" className="sidebar-button help-button" onClick={() => setOpen(true)}>About/Help</button>
            <Modal open={open} title={branding.aboutTitle} onClose={() => setOpen(false)} actions={
                <button type="button" className="button" onClick={() => setOpen(false)}>Close</button>
            }>
                {branding.aboutLogoSrc && (
                    <img src={branding.aboutLogoSrc} alt={branding.title} className="cidar-logo" />
                )}
                <p>{branding.aboutDescription}</p>
                {branding.links.length > 0 && (
                    <p className="about-links">
                        {branding.links.map((link, index) => (
                            <span key={link.href}>
                                {index > 0 && " · "}
                                <a
                                    href={link.href}
                                    target={link.href.startsWith("mailto:") ? undefined : "_blank"}
                                    rel={link.href.startsWith("mailto:") ? undefined : "noreferrer"}
                                >
                                    {link.label}
                                </a>
                            </span>
                        ))}
                    </p>
                )}
            </Modal>
        </>
    );
}

export function TutorialDialog() {
    const { config } = useThreeDufConfig();
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" className="sidebar-button tutorial-button" onClick={() => setOpen(true)}>Tutorial</button>
            <Modal open={open} title={`${config.branding.title} Tutorial`} onClose={() => setOpen(false)} actions={
                <button type="button" className="button" onClick={() => setOpen(false)}>Close</button>
            }>
                <h3>Keyboard shortcuts</h3>
                <table className="shortcut-table">
                    <tbody>
                        <tr><td><kbd>Del</kbd></td><td>Delete selected feature</td></tr>
                        <tr><td><kbd>F</kbd></td><td>Reset canvas</td></tr>
                        <tr><td><kbd>Esc</kbd></td><td>Activate select / deselect</td></tr>
                        <tr><td><kbd>Ctrl+C</kbd>, <kbd>Ctrl+V</kbd></td><td>Copy and paste</td></tr>
                        <tr><td><kbd>Ctrl+Z</kbd></td><td>Undo</td></tr>
                        <tr><td><kbd>Ctrl+A</kbd></td><td>Select all</td></tr>
                        <tr><td><kbd>Ctrl+S</kbd></td><td>Save JSON</td></tr>
                    </tbody>
                </table>
                <p>Left-click places features. Right-click selects features. Scroll zooms and arrow keys pan.</p>
            </Modal>
        </>
    );
}

const COLOR_PRESETS = [
    { name: "Default Blue", primary: "#1976d2", accent: "#c2185b" },
    { name: "Teal Lab", primary: "#00796b", accent: "#f57c00" },
    { name: "Indigo", primary: "#3949ab", accent: "#e91e63" },
    { name: "Slate", primary: "#455a64", accent: "#00897b" }
];

export function CustomizeDialog() {
    const {
        theme,
        tokens,
        sidebarWidth,
        sidebarPosition,
        setTheme,
        setSidebarWidth,
        setSidebarPosition,
        setThemeToken,
        resetAppearance
    } = useThreeDufConfig();
    const [open, setOpen] = useState(false);

    return (
        <>
            <button type="button" className="sidebar-button customize-button" onClick={() => setOpen(true)}>
                Customize UI
            </button>
            <Modal
                open={open}
                title="Customize Appearance & Layout"
                onClose={() => setOpen(false)}
                actions={
                    <>
                        <button type="button" className="button orange" onClick={resetAppearance}>Reset Defaults</button>
                        <button type="button" className="button blue" onClick={() => setOpen(false)}>Done</button>
                    </>
                }
            >
                <div className="customize-group">
                    <span className="customize-label">Theme</span>
                    <div className="segmented-control">
                        <button
                            type="button"
                            className={theme === "light" ? "active" : ""}
                            onClick={() => setTheme("light")}
                        >
                            Light
                        </button>
                        <button
                            type="button"
                            className={theme === "dark" ? "active" : ""}
                            onClick={() => setTheme("dark")}
                        >
                            Dark
                        </button>
                    </div>
                </div>

                <div className="customize-group">
                    <span className="customize-label">Sidebar Position</span>
                    <div className="segmented-control">
                        <button
                            type="button"
                            className={sidebarPosition === "left" ? "active" : ""}
                            onClick={() => setSidebarPosition("left")}
                        >
                            Left
                        </button>
                        <button
                            type="button"
                            className={sidebarPosition === "right" ? "active" : ""}
                            onClick={() => setSidebarPosition("right")}
                        >
                            Right
                        </button>
                    </div>
                </div>

                <label className="form-field">
                    <span>Sidebar Width ({sidebarWidth}px)</span>
                    <input
                        type="range"
                        min={210}
                        max={380}
                        step={10}
                        value={sidebarWidth}
                        onChange={event => setSidebarWidth(Number(event.target.value))}
                    />
                </label>

                <div className="form-grid">
                    <label className="form-field">
                        <span>Primary Color</span>
                        <input
                            type="color"
                            className="color-input"
                            value={tokens.primary}
                            onChange={event => {
                                setThemeToken("primary", event.target.value);
                                setThemeToken("flowActive", event.target.value);
                            }}
                        />
                    </label>
                    <label className="form-field">
                        <span>Accent Color</span>
                        <input
                            type="color"
                            className="color-input"
                            value={tokens.accent}
                            onChange={event => setThemeToken("accent", event.target.value)}
                        />
                    </label>
                </div>

                <div className="customize-group">
                    <span className="customize-label">Color Presets</span>
                    <div className="preset-row">
                        {COLOR_PRESETS.map(preset => (
                            <button
                                key={preset.name}
                                type="button"
                                className="preset-chip"
                                onClick={() => {
                                    setThemeToken("primary", preset.primary);
                                    setThemeToken("flowActive", preset.primary);
                                    setThemeToken("accent", preset.accent);
                                }}
                            >
                                <span className="preset-swatch" style={{ background: preset.primary }} />
                                {preset.name}
                            </button>
                        ))}
                    </div>
                </div>
            </Modal>
        </>
    );
}
