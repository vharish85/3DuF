import { useEffect, useState } from "react";
import EventBus from "@/events/events";

export function CanvasWarningBanner() {
    const [visible, setVisible] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        let timer: number | null = null;
        const onWarning = (payload: any) => {
            const text = payload && typeof payload === "object" ? payload.message : payload;
            if (!text) return;
            setMessage(String(text));
            setVisible(true);
            if (timer !== null) window.clearTimeout(timer);
            timer = window.setTimeout(() => setVisible(false), 6000);
        };
        EventBus.get().on(EventBus.CANVAS_WARNING, onWarning);
        return () => {
            EventBus.get().off(EventBus.CANVAS_WARNING, onWarning);
            if (timer !== null) window.clearTimeout(timer);
        };
    }, []);

    return visible ? <div className="canvas-warning-banner" role="alert">{message}</div> : null;
}

export function ConnectionEscHintBanner() {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const onHint = (show: boolean) => setVisible(Boolean(show));
        EventBus.get().on(EventBus.CONNECTION_ESC_HINT, onHint);
        return () => {
            EventBus.get().off(EventBus.CONNECTION_ESC_HINT, onHint);
        };
    }, []);

    return visible ? (
        <div className="connection-esc-hint-banner" role="status">
            You are drawing a connection. Press <kbd>Esc</kbd> to stop drawing and exit the connection tool.
        </div>
    ) : null;
}
