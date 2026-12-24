import { useEffect, useState } from "react";
import { saveAs } from "file-saver";
import JSZip from "jszip";
import Registry from "@/app/core/registry";
import ManufacturingLayer from "@/app/manufacturing/manufacturingLayer";
import { generateDeviceDxfFiles, isMultilayerBiochip } from "@/app/manufacturing/dxfExport";
import { generateFlowGCodeFiles } from "@/app/manufacturing/flowGCodeExport";
import {
    generateDxfFusionGCode,
    generateDxfSVG,
    getDxfModelForDevice
} from "@/app/manufacturing/dxfManufacturingExport";
import EventBus from "@/events/events";
import { useThreeDufConfig, type ExportFormat } from "./config";

const MULTILAYER_GCODE_MESSAGE =
    "Multilayer biochips do not provide GCode export. Please export each layer as DXF (or SVG) instead.";

export default function ManufacturingPanel() {
    const { config } = useThreeDufConfig();
    const [portsOnly, setPortsOnly] = useState(false);

    useEffect(() => {
        setPortsOnly(Boolean(Registry.viewManager?.portsOnlyView));
        const onChanged = (enabled: boolean) => setPortsOnly(Boolean(enabled));
        EventBus.get().on(EventBus.PORTS_ONLY_VIEW_CHANGED, onChanged);
        return () => {
            EventBus.get().off(EventBus.PORTS_ONLY_VIEW_CHANGED, onChanged);
        };
    }, []);

    const setPortsOnlyView = (enabled: boolean) => {
        Registry.viewManager?.setPortsOnlyView(enabled);
        setPortsOnly(enabled);
    };

    const requireDevice = () => {
        if (!Registry.currentDevice) throw new Error("No device loaded. Create or import a design first.");
        return Registry.currentDevice;
    };
    const requireViewManager = () => {
        if (!Registry.viewManager) throw new Error("View manager is not ready yet. Try again in a moment.");
        return Registry.viewManager;
    };

    const downloadBlob = (content: string | Blob, filename: string, mimeType: string) => {
        const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
        saveAs(blob, filename);
    };
    const downloadZip = async (files: Array<{ filename: string; content: string }>, zipName: string) => {
        const zip = new JSZip();
        for (const file of files) zip.file(file.filename, file.content);
        saveAs(await zip.generateAsync({ type: "blob" }), zipName);
    };
    const reportError = (format: string, error: unknown) => {
        console.error(`[Export ${format}]`, error);
        if (config.callbacks.onError) {
            config.callbacks.onError(`Export ${format}`, error);
        } else {
            alert(`Unable to export ${format}: ${error instanceof Error ? error.message : String(error)}`);
        }
    };

    const downloadJSON = () => {
        try {
            requireViewManager().downloadJSON();
        } catch (error) {
            reportError("JSON", error);
        }
    };

    const downloadDXF = () => {
        try {
            const device = requireDevice();
            const full = generateDeviceDxfFiles(device);
            const ports = generateDeviceDxfFiles(device, { portsOnly: true });
            const zipFiles = (full || []).concat(ports || []);
            if (zipFiles.length === 0) throw new Error("DXF generator returned no files.");
            if (zipFiles.length === 1) {
                downloadBlob(zipFiles[0].content, zipFiles[0].filename, "application/dxf;charset=utf-8");
            } else {
                downloadZip(zipFiles, `${device.name || "device"}_dxf.zip`).catch(error => reportError("DXF", error));
            }
        } catch (error) {
            reportError("DXF", error);
        }
    };

    const captureSvg = (viewManager: any, device: any, onlyPorts: boolean) => {
        const fromCanvas = viewManager.exportSVGString ? viewManager.exportSVGString(onlyPorts) : null;
        if (fromCanvas) return fromCanvas;
        if (!onlyPorts) {
            const svgs = viewManager.layersToSVGStrings();
            const prepend = ManufacturingLayer.generateSVGTextPrepend(device.getXSpan(), device.getYSpan());
            const append = ManufacturingLayer.generateSVGTextAppend();
            for (const svg of svgs || []) {
                if (svg && svg.slice(0, 4) === "<svg") return prepend + svg + append;
            }
        }
        return generateDxfSVG(device, { portsOnly: onlyPorts });
    };

    const downloadSVG = () => {
        try {
            const device = requireDevice();
            const viewManager = requireViewManager();
            const name = device.name || "device";
            const files: Array<{ filename: string; content: string }> = [];
            const full = captureSvg(viewManager, device, false);
            const ports = captureSvg(viewManager, device, true);
            if (full) files.push({ filename: `${name}.svg`, content: full });
            if (ports) files.push({ filename: `${name}_ports.svg`, content: ports });
            if (files.length === 0) throw new Error("Unable to generate SVG.");
            if (files.length === 1) downloadBlob(files[0].content, files[0].filename, "image/svg+xml;charset=utf-8");
            else downloadZip(files, `${name}_svg.zip`).catch(error => reportError("SVG", error));
        } catch (error) {
            reportError("SVG", error);
        }
    };

    const hasStructuredFlowFeatures = (device: any) => {
        const structured = new Set(["Port", "Connection", "BetterMixer", "Mixer", "CurvedMixer"]);
        for (const layer of device.layers || []) {
            if (layer.type !== "FLOW" && layer.type !== "flow") continue;
            for (const key in layer.features || {}) {
                const feature = layer.features[key];
                const type = feature.getType ? feature.getType() : feature.type;
                if (structured.has(type)) return true;
            }
        }
        return false;
    };

    const downloadGCode = () => {
        try {
            const device = requireDevice();
            if (isMultilayerBiochip(device)) {
                alert(MULTILAYER_GCODE_MESSAGE);
                return;
            }
            const name = device.name || "device";
            if (getDxfModelForDevice(device) !== null && !hasStructuredFlowFeatures(device)) {
                downloadZip([
                    { filename: `${name}.gcode`, content: generateDxfFusionGCode(device) },
                    { filename: `${name}_ports.gcode`, content: generateDxfFusionGCode(device, 0.125, { portsOnly: true }) }
                ], `${name}_gcode.zip`).catch(error => reportError("GCode", error));
                return;
            }
            const full = generateFlowGCodeFiles(device);
            const ports = generateFlowGCodeFiles(device, { portsOnly: true });
            if (!full || full.length === 0) throw new Error("GCode generator returned no files.");
            const zip = new JSZip();
            const folder = zip.folder(name) || zip;
            for (const file of full) folder.file(file.filename, file.content);
            const portsFolder = folder.folder("ports") || folder;
            for (const file of ports || []) portsFolder.file(file.filename, file.content);
            zip.generateAsync({ type: "blob" })
                .then(blob => saveAs(blob, `${name}_gcode.zip`))
                .catch(error => reportError("GCode", error));
        } catch (error) {
            reportError("GCode", error);
        }
    };

    const builtInExports: Record<ExportFormat, { id: ExportFormat; label: string; icon: string; action: () => void }> = {
        json: { id: "json", label: "JSON · 3DuF", icon: "data_object", action: downloadJSON },
        dxf: { id: "dxf", label: "DXF", icon: "architecture", action: downloadDXF },
        svg: { id: "svg", label: "SVG", icon: "draw", action: downloadSVG },
        gcode: { id: "gcode", label: "GCode", icon: "precision_manufacturing", action: downloadGCode }
    };

    const activeBuiltIns = config.manufacturing.formats
        .filter(format => format in builtInExports)
        .map(format => builtInExports[format]);

    const runCustomExport = (label: string, handler: (device: any, viewManager: any) => void | Promise<void>) => {
        try {
            const device = requireDevice();
            const viewManager = requireViewManager();
            Promise.resolve(handler(device, viewManager)).catch(error => reportError(label, error));
        } catch (error) {
            reportError(label, error);
        }
    };

    const hasExports = activeBuiltIns.length > 0 || config.manufacturing.customExports.length > 0;
    if (!config.features.portsToggle && !hasExports) return null;

    return (
        <section className="sidebar-section manufacturing-panel">
            {config.features.portsToggle && (
                <>
                    <div className="export-section-label">View</div>
                    <div className="ports-view-toggle" title="Cover-layer preview">
                        <button type="button" className={!portsOnly ? "active" : ""} onClick={() => setPortsOnlyView(false)}>ALL</button>
                        <button type="button" className={portsOnly ? "active" : ""} onClick={() => setPortsOnlyView(true)}>PORTS</button>
                    </div>
                </>
            )}
            {hasExports && (
                <>
                    <div className="export-section-label">Export</div>
                    {activeBuiltIns.map(item => (
                        <button key={item.id} type="button" className="sidebar-button export-button" onClick={item.action}>
                            <span className="material-icons">{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                    {config.manufacturing.customExports.map(item => (
                        <button
                            key={item.id}
                            type="button"
                            className="sidebar-button export-button"
                            onClick={() => runCustomExport(item.label, item.onExport)}
                        >
                            <span className="material-icons">{item.icon || "download"}</span>
                            {item.label}
                        </button>
                    ))}
                </>
            )}
        </section>
    );
}
