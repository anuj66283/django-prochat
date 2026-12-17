const PROCHAT_URL = "https://www.prochat.dev/apps/api/v1/iframe/static/";
const PROCHAT_ORIGIN = new URL(PROCHAT_URL).origin;

const createPrintButton = () => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const attributes = {
        width: "24", height: "24", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
        "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round",
    };
    Object.entries(attributes).forEach(([name, value]) => svg.setAttribute(name, value));
    [
        "M6 9V2h12v7",
        "M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",
        "M6 14h12v8H6z",
    ].forEach((d) => {
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", d);
        svg.appendChild(path);
    });
    return svg;
};

const ProChat = (props) => {
    const {
        width = 640,
        height = 0,
        id = "prochat-id",
        onActionListener,
        debug = false,
        credentials = null,
        menu = [],
        print = true,
        throttle = 200,
        container = document.getElementById("prochat-root"),
    } = props;

    let message = props.message ?? "";
    let bundleLoaded = false;
    let initialSent = false;
    let timer = null;

    const toCss = (size) => (typeof size === "number" ? `${size}px` : size);

    const containerEl = document.createElement("div");
    containerEl.className = "no-scrollbar group";
    containerEl.style.cssText = "position: relative; overflow-y: scroll; scrollbar-width: none;";
    containerEl.style.width = toCss(width);
    containerEl.style.height = toCss(height);

    const iframe = document.createElement("iframe");
    iframe.name = "preview";
    iframe.title = "iframe";
    iframe.id = id;
    iframe.src = PROCHAT_URL;
    iframe.width = "100%";
    iframe.height = "100%";
    iframe.allow = "clipboard-read; clipboard-write";
    iframe.setAttribute("allowtransparency", "true");
    iframe.style.cssText = "position: absolute; top: 0; left: 0; right: 0; bottom: 0; " +
        "background-color: transparent; border: none; scrollbar-width: none;";

    const post = (data, target) => {
        if (!iframe.contentWindow) return false;
        iframe.contentWindow.postMessage(JSON.stringify({ data }), target);
        return true;
    };

    const sendMessage = () => post({ message }, PROCHAT_ORIGIN);

    const flush = () => {
        if (!bundleLoaded) return;
        if (!initialSent) {
            if (message) initialSent = sendMessage();
        } else if (timer === null) {
            timer = setTimeout(() => {
                timer = null;
                sendMessage();
            }, throttle);
        }
    };

    iframe.onload = () => post({ credentials, debug, height }, PROCHAT_URL);

    const messageHandler = (event) => {
        if (event.source !== iframe.contentWindow) return;
        const { type, payload } = event.data || {};
        if (type === "RESIZE_LISTENER") {
            if (height === 0 && payload?.height) containerEl.style.height = `${payload.height}px`;
        } else if (type === "ACTION_LISTENER") {
            if (typeof onActionListener === "function") {
                onActionListener({ type: payload.type, component: JSON.parse(payload.component) });
            }
        } else if (type === "STATUS_LISTENER" && payload?.status === "BUNDLE_LOADED") {
            bundleLoaded = true;
            initialSent = false;
            flush();
        }
    };
    window.addEventListener("message", messageHandler);

    const menuDiv = document.createElement("div");
    menuDiv.style.cssText = "position: absolute; top: 0.5rem; right: 0.5rem; background-color: white; " +
        "box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1); " +
        "border-radius: 0.75rem; padding: 0.5rem; pointer-events: auto; display: flex; " +
        "flex-direction: column; gap: 0.5rem; transition: all 300ms ease-out;";
    const showMenu = (visible) => {
        menuDiv.style.opacity = visible ? "1" : "0";
        menuDiv.style.transform = visible ? "translateY(0)" : "translateY(0.5rem)";
    };
    showMenu(false);
    containerEl.addEventListener("mouseenter", () => showMenu(true));
    containerEl.addEventListener("mouseleave", () => showMenu(false));

    const printItem = {
        key: "print",
        name: "Print",
        icon: createPrintButton(),
        onClick: () => post({ type: "PRINT", id }, PROCHAT_URL),
    };
    const items = print ? [printItem, ...menu] : menu;
    items.forEach((item) => {
        const el = document.createElement("div");
        el.title = item.name;
        el.style.cssText = "padding: 8px; border-radius: 8px; background: transparent; " +
            "cursor: pointer; transition: background 0.2s ease;";
        el.addEventListener("mouseenter", () => { el.style.background = "#f0f0f0"; });
        el.addEventListener("mouseleave", () => { el.style.background = "transparent"; });
        if (item.onClick) el.addEventListener("click", item.onClick);
        if (typeof item.icon === "string") el.innerHTML = item.icon;
        else el.append(item.icon || item.name.charAt(0));
        menuDiv.appendChild(el);
    });

    containerEl.appendChild(iframe);
    if (items.length) containerEl.appendChild(menuDiv);
    container.appendChild(containerEl);

    if (debug) console.log("ProChat initialised");

    return {
        update(next) {
            message = next ?? "";
            flush();
        },
        destroy() {
            window.removeEventListener("message", messageHandler);
            clearTimeout(timer);
            containerEl.remove();
        },
    };
};