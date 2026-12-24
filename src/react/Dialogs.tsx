import { ReactNode, useEffect, useRef, useState } from "react";
import DxfParser from "dxf-parser";
import Registry from "@/app/core/registry";
import { buildDeviceJsonFromDxf } from "@/app/import/dxfDeviceImport";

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

    const save = () => {
        const device = Registry.currentDevice;
        if (!device) return;
        device.name = name;
        device.setXSpan(Number(xSpan) * 1000);
        device.setYSpan(Number(ySpan) * 1000);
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
        const tool = Registry.viewManager?.tools.InsertTextTool;
        if (tool?.fontSize != null) setFontSize(String(tool.fontSize));
    }, [open]);

    const insert = () => {
        const tool = Registry.viewManager?.tools.InsertTextTool;
        if (tool) {
            tool.text = text;
            tool.fontSize = parseInt(fontSize, 10);
        }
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
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" className="sidebar-button help-button" onClick={() => setOpen(true)}>About/Help</button>
            <Modal open={open} title="3DuF v1.2" onClose={() => setOpen(false)} actions={
                <button type="button" className="button" onClick={() => setOpen(false)}>Close</button>
            }>
                <img src="/img/cidar_logo.png" alt="CIDAR Lab" className="cidar-logo" />
                <p>3DuF is an interactive microfluidic design environment developed by CIDAR Lab.</p>
                <p>
                    <a href="http://cidarlab.org" target="_blank" rel="noreferrer">CIDAR Lab</a>
                    {" · "}
                    <a href="mailto:3dufhelp@gmail.com">3dufhelp@gmail.com</a>
                </p>
                <p>
                    Source: <a href="https://github.com/CIDARLAB/3DuF" target="_blank" rel="noreferrer">GitHub</a>
                </p>
            </Modal>
        </>
    );
}

export function TutorialDialog() {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" className="sidebar-button tutorial-button" onClick={() => setOpen(true)}>Tutorial</button>
            <Modal open={open} title="3DuF Tutorial" onClose={() => setOpen(false)} actions={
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
