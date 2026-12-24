import { useEffect, useRef } from "react";
import { Examples, Registry, ViewManager } from "@/app/index";
import EngineeringControls from "./EngineeringControls";
import { useThreeDufConfig } from "./config";

const initializedCanvases = new WeakSet<HTMLCanvasElement>();

export default function Visualiser() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { config, sidebarCollapsed, sidebarWidth } = useThreeDufConfig();
    const callbacksRef = useRef(config.callbacks);
    callbacksRef.current = config.callbacks;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const notifyError = (context: string, error: unknown) => {
            if (callbacksRef.current.onError) {
                callbacksRef.current.onError(context, error);
            } else {
                alert(`${context}: ${error instanceof Error ? error.message : String(error)}`);
            }
        };

        const dispatchDeviceLoaded = () => {
            window.dispatchEvent(new CustomEvent("threeduf-device-loaded"));
            if (Registry.currentDevice) {
                callbacksRef.current.onDeviceLoaded?.(Registry.currentDevice);
            }
        };

        // Guard Paper.js / ViewManager setup per canvas element so React 19 StrictMode
        // double-effect invocation never initializes Paper.js twice on the same canvas.
        if (!initializedCanvases.has(canvas)) {
            initializedCanvases.add(canvas);
            const viewManager = new ViewManager();
            Registry.viewManager = viewManager;

            if (config.initialDevice === null) {
                viewManager.clear();
            } else if (config.initialDevice) {
                viewManager.loadDeviceFromJSON(JSON.parse(JSON.stringify(config.initialDevice)));
            } else {
                viewManager.loadDeviceFromJSON(JSON.parse(Examples.UpdatedExample));
            }
            viewManager.updateGrid();
            viewManager.refresh();

            (window as any).dev = Registry.currentDevice as any;
            (window as any).Registry = Registry;
            (window as any).view = Registry.viewManager.view;
            viewManager.setupToolBars();

            dispatchDeviceLoaded();
            callbacksRef.current.onReady?.(viewManager);

            try {
                const readyMessage = { type: "threeduf-ready" };
                if (window.opener && !window.opener.closed) {
                    window.opener.postMessage(readyMessage, "*");
                }
                window.postMessage(readyMessage, window.location.origin);
            } catch (error) {
                console.warn("3DuF: failed to announce threeduf-ready", error);
            }
        }

        const setupDragAndDrop = () => {
            if (!config.features.dragAndDrop) return () => {};
            const dragenter = (event: DragEvent) => {
                event.stopPropagation();
                event.preventDefault();
                canvas.classList.add("dropping");
            };
            const prevent = (event: DragEvent) => {
                event.stopPropagation();
                event.preventDefault();
            };
            const drop = (event: DragEvent) => {
                event.stopPropagation();
                event.preventDefault();
                canvas.classList.remove("dropping");
                const file = event.dataTransfer?.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = function () {
                    try {
                        const json = JSON.parse(String(this.result || ""));
                        Registry.viewManager?.loadDeviceFromJSON(json);
                        Registry.viewManager?.updateGrid();
                        Registry.viewManager?.refresh();
                        dispatchDeviceLoaded();
                    } catch (error) {
                        notifyError("Unable to load JSON", error);
                    }
                };
                reader.readAsText(file);
            };

            canvas.addEventListener("dragenter", dragenter as EventListener);
            canvas.addEventListener("dragover", prevent as EventListener);
            canvas.addEventListener("dragleave", prevent as EventListener);
            canvas.addEventListener("drop", drop as EventListener);
            return () => {
                canvas.removeEventListener("dragenter", dragenter as EventListener);
                canvas.removeEventListener("dragover", prevent as EventListener);
                canvas.removeEventListener("dragleave", prevent as EventListener);
                canvas.removeEventListener("drop", drop as EventListener);
            };
        };
        const removeDragAndDrop = setupDragAndDrop();

        const postMessageHandler = (event: MessageEvent) => {
            const data = event?.data;
            if (!data || typeof data !== "object") return;
            if (data.type === "loadDeviceFromJSON") {
                try {
                    const json = typeof data.json === "string" ? JSON.parse(data.json) : data.json;
                    if (!json) return;
                    Registry.viewManager?.loadDeviceFromJSON(JSON.parse(JSON.stringify(json)));
                    Registry.viewManager?.updateGrid();
                    Registry.viewManager?.refresh();
                    dispatchDeviceLoaded();
                    if (window.opener && !window.opener.closed) {
                        window.opener.postMessage({ type: "threeduf-device-loaded" }, "*");
                    }
                } catch (error) {
                    console.error("3DuF: failed to load JSON from postMessage", error);
                    notifyError("3DuF could not load the JSON", error);
                }
            } else if (data.type === "clearDevice") {
                Registry.viewManager?.clear();
                Registry.viewManager?.updateGrid();
                Registry.viewManager?.refresh();
                dispatchDeviceLoaded();
            }
        };
        window.addEventListener("message", postMessageHandler);

        return () => {
            removeDragAndDrop();
            window.removeEventListener("message", postMessageHandler);
        };
    }, [config.features.dragAndDrop, config.initialDevice]);

    // Trigger a canvas resize/refresh whenever sidebar layout changes.
    useEffect(() => {
        if (!Registry.viewManager) return;
        const frame = window.requestAnimationFrame(() => {
            window.dispatchEvent(new Event("resize"));
            Registry.viewManager?.refresh();
        });
        return () => window.cancelAnimationFrame(frame);
    }, [sidebarCollapsed, sidebarWidth]);

    return (
        <div className="visualiser">
            <div id="view-container">
                <div id="canvas_block">
                    <canvas id="c" ref={canvasRef} tabIndex={0} />
                </div>
                <div id="renderContainer" />
            </div>
            {config.features.engineeringControls && <EngineeringControls />}
        </div>
    );
}
