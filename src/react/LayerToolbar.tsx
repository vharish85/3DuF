import { useEffect, useMemo, useState } from "react";
import Registry from "@/app/core/registry";

type Level = { id: number; mode: number | null };

export default function LayerToolbar() {
    const [layers, setLayers] = useState<any[]>([]);
    const [levels, setLevels] = useState<Level[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);

    const rebuild = (newLayers: any[] = Registry.currentDevice?.layers || []) => {
        const seen = new Set<string>();
        const nextLevels: Level[] = [];
        for (const layer of newLayers) {
            const group = String(layer?.group ?? "0");
            if (seen.has(group)) continue;
            seen.add(group);
            const id = Number(group);
            if (Number.isFinite(id)) nextLevels.push({ id, mode: null });
        }
        nextLevels.sort((a, b) => a.id - b.id);

        let index = Registry.viewManager?.activeRenderLayerIndex ?? 0;
        if (index % 3 === 2) index = Math.floor(index / 3) * 3;
        const levelId = Math.floor(index / 3);
        const subMode = index % 3;
        setActiveIndex(index);
        setLevels(nextLevels.map(level => ({ ...level, mode: level.id === levelId ? subMode : null })));
    };

    useEffect(() => {
        rebuild();
        const onDeviceLoaded = () => {
            const nextLayers = Registry.currentDevice?.layers || [];
            setLayers(nextLayers);
            rebuild(nextLayers);
        };
        window.addEventListener("threeduf-device-loaded", onDeviceLoaded);
        const timer = window.setTimeout(onDeviceLoaded, 1000);
        return () => {
            window.removeEventListener("threeduf-device-loaded", onDeviceLoaded);
            window.clearTimeout(timer);
        };
    }, []);

    const addLevel = () => {
        Registry.viewManager?.createNewLayerBlock();
        const nextLayers = Registry.currentDevice?.layers || [];
        setLayers(nextLayers);
        rebuild(nextLayers);
    };

    const deleteLevel = (level: Level) => {
        if (level.id === 0) return;
        Registry.viewManager?.deleteLayerBlock(level.id);
        const nextLayers = Registry.currentDevice?.layers || [];
        setLayers(nextLayers);
        rebuild(nextLayers);
    };

    const selectMode = (level: Level, mode: number) => {
        const index = level.id * 3 + mode;
        Registry.viewManager?.setActiveRenderLayer(index);
        setActiveIndex(index);
        setLevels(current => current.map(item => ({
            ...item,
            mode: item.id === level.id ? mode : null
        })));
    };

    return (
        <section className="sidebar-section">
            <div className="sidebar-section-heading">
                <span>Levels</span>
                <button className="icon-button small" type="button" title="Add level" onClick={addLevel}>+</button>
            </div>
            <div className="level-list">
                {levels.map(level => (
                    <div className="level-row" key={level.id}>
                        <button
                            className="icon-button small"
                            type="button"
                            title="Delete level"
                            disabled={level.id === 0}
                            onClick={() => deleteLevel(level)}
                        >
                            <span className="material-icons">delete</span>
                        </button>
                        {[0, 1].map(mode => {
                            const levelIndex = Math.floor(activeIndex / 3);
                            const subMode = activeIndex % 3;
                            const active = level.id === levelIndex && subMode === mode;
                            return (
                                <button
                                    key={mode}
                                    type="button"
                                    className={`level-mode ${active ? (mode === 0 ? "flow active" : "control active") : ""}`}
                                    onClick={() => selectMode(level, mode)}
                                >
                                    {mode === 0 ? "FLOW" : "CTRL"}
                                </button>
                            );
                        })}
                    </div>
                ))}
            </div>
        </section>
    );
}
