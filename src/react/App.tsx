import Visualiser from "./Visualiser";
import ComponentToolbar from "./ComponentToolbar";
import LayerToolbar from "./LayerToolbar";
import ManufacturingPanel from "./ManufacturingPanel";
import { CanvasWarningBanner, ConnectionEscHintBanner } from "./Banners";
import {
    EditDeviceDialog,
    EditBorderDialog,
    HelpDialog,
    ImportDialog,
    InsertTextDialog,
    TutorialDialog
} from "./Dialogs";
import { ComponentContextMenu, ConnectionContextMenu } from "./ContextMenus";
import EventBus from "@/events/events";

export default function App() {
    return (
        <div className="app-shell">
            <ConnectionEscHintBanner />
            <CanvasWarningBanner />
            <aside
                className="sidebar"
                onScroll={() => EventBus.get().emit(EventBus.NAVBAR_SCROLL_EVENT)}
            >
                <div className="sidebar-content">
                    <img className="brand-logo" src="/img/logo.png" alt="3DuF" />
                    <TutorialDialog />
                    <HelpDialog />
                    <div className="sidebar-divider" />
                    <EditDeviceDialog />
                    <InsertTextDialog />
                    <ImportDialog />
                    <EditBorderDialog />
                    <LayerToolbar />
                    <ComponentToolbar />
                    <ManufacturingPanel />
                </div>
            </aside>
            <main className="canvas-area">
                <Visualiser />
            </main>
            <ComponentContextMenu />
            <ConnectionContextMenu />
        </div>
    );
}
