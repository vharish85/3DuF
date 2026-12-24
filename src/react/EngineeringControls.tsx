import { useEffect, useState } from "react";
import Registry from "@/app/core/registry";
import EventBus from "@/events/events";

export default function EngineeringControls() {
    const [gridOpen, setGridOpen] = useState(false);
    const [adaptiveGrid, setAdaptiveGrid] = useState(true);
    const [renderSnap, setRenderSnap] = useState(true);
    const [gridSize, setGridSize] = useState(500);
    const [zoom, setZoom] = useState(-1);

    useEffect(() => {
        const syncGrid = () => {
            if (!Registry.viewManager) return;
            const spacing = Registry.viewManager.getGridSize();
            setGridSize(Number.isFinite(spacing) ? spacing : 500);
        };
        const syncZoom = () => {
            if (!Registry.viewManager?.view) return;
            const current = Registry.viewManager.view.getZoom();
            setZoom(Math.log10(current || 0.1));
        };
        const syncAll = () => {
            syncGrid();
            syncZoom();
        };
        syncAll();
        window.addEventListener("threeduf-device-loaded", syncAll);
        EventBus.get().on(EventBus.UPDATE_GRID_SIZE, syncGrid);
        EventBus.get().on(EventBus.UPDATE_ZOOM, syncZoom);
        return () => {
            window.removeEventListener("threeduf-device-loaded", syncAll);
            EventBus.get().off(EventBus.UPDATE_GRID_SIZE, syncGrid);
            EventBus.get().off(EventBus.UPDATE_ZOOM, syncZoom);
        };
    }, []);

    const changeGridSize = (value: number) => {
        setGridSize(value);
        Registry.viewManager?.updateGridSpacing(value);
    };
    const toggleAdaptiveGrid = (enabled: boolean) => {
        setAdaptiveGrid(enabled);
        if (enabled) Registry.currentGrid?.enableAdaptiveGrid();
        else Registry.currentGrid?.disableAdaptiveGrid();
    };
    const toggleSnap = (enabled: boolean) => {
        setRenderSnap(enabled);
        if (enabled) Registry.viewManager?.view.enableSnapRender();
        else Registry.viewManager?.view.disableSnapRender();
    };
    const changeZoom = (value: number) => {
        setZoom(value);
        Registry.viewManager?.setZoom(Math.pow(10, value));
    };

    return (
        <>
            <button
                id="grid-button"
                className="icon-button grid-button"
                type="button"
                title="Grid Settings"
                onClick={() => setGridOpen(open => !open)}
            >
                <span className="material-icons">grid_on</span>
            </button>
            {gridOpen && (
                <div id="resolution-toolbar" className="resolution-toolbar">
                    <label className="control-row">
                        <input
                            type="checkbox"
                            checked={adaptiveGrid}
                            onChange={event => toggleAdaptiveGrid(event.target.checked)}
                        />
                        <span>Enable Automatic Grid</span>
                    </label>
                    <label className="control-row">
                        <input
                            type="checkbox"
                            checked={renderSnap}
                            onChange={event => toggleSnap(event.target.checked)}
                        />
                        <span>Render Snap Points</span>
                    </label>
                    <input
                        className="range-input"
                        type="range"
                        min={1}
                        max={5000}
                        step={10}
                        value={gridSize}
                        disabled={adaptiveGrid}
                        onChange={event => changeGridSize(Number(event.target.value))}
                    />
                </div>
            )}
            <div id="bottom-info-bar">Grid Size: {gridSize} &mu;m</div>
            <div className="zoom-slider-base">
                <input
                    className="zoom-slider"
                    type="range"
                    min={-3.61}
                    max={0.6545}
                    step={0.01}
                    value={zoom}
                    onChange={event => changeZoom(Number(event.target.value))}
                    aria-label="Zoom"
                />
            </div>
        </>
    );
}
