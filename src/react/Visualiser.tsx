import { useEffect, useRef } from "react";
import { Examples, Registry, ViewManager } from "@/app/index";
import EventBus from "@/events/events";
import EngineeringControls from "./EngineeringControls";

export default function Visualiser() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const viewManager = new ViewManager();
        Registry.viewManager = viewManager;
        viewManager.loadDeviceFromJSON(JSON.parse(Examples.UpdatedExample));
        viewManager.updateGrid();
        viewManager.refresh();

        (window as any).dev = Registry.currentDevice as any;
        (window as any).Registry = Registry;
        (window as any).view = Registry.viewManager.view;
        viewManager.setupToolBars();

        const setupDragAndDrop = () => {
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
                    } catch (error) {
                        alert(`Unable to load JSON: ${error instanceof Error ? error.message : String(error)}`);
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
                    if (window.opener && !window.opener.closed) {
                        window.opener.postMessage({ type: "threeduf-device-loaded" }, "*");
                    }
                } catch (error) {
                    console.error("3DuF: failed to load JSON from postMessage", error);
                    alert(`3DuF could not load the JSON: ${error instanceof Error ? error.message : String(error)}`);
                }
            } else if (data.type === "clearDevice") {
                Registry.viewManager?.clear();
                Registry.viewManager?.updateGrid();
                Registry.viewManager?.refresh();
            }
        };
        window.addEventListener("message", postMessageHandler);

        try {
            const readyMessage = { type: "threeduf-ready" };
            if (window.opener && !window.opener.closed) {
                window.opener.postMessage(readyMessage, "*");
            }
            window.postMessage(readyMessage, window.location.origin);
        } catch (error) {
            console.warn("3DuF: failed to announce threeduf-ready", error);
        }

        return () => {
            removeDragAndDrop();
            window.removeEventListener("message", postMessageHandler);
        };
    }, []);

    return (
        <div className="visualiser">
            <div id="view-container">
                <div id="canvas_block">
                    <canvas id="c" ref={canvasRef} tabIndex={0} />
                </div>
                <div id="renderContainer" />
            </div>
            <EngineeringControls />
        </div>
    );
}
