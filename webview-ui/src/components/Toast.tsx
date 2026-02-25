import { useEffect, useState } from "react";

interface ToastProps {
    message: string;
    type: "success" | "error" | "warning";
}

export default function Toast({ message, type }: ToastProps) {
    const [visible, setVisible] = useState(false);
    const [render, setRender] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), 10);
        const hideTimer = setTimeout(() => handleClose(), 5000);
        return () => {
            clearTimeout(timer);
            clearTimeout(hideTimer);
        };
    }, []);

    const handleClose = () => {
        setVisible(false);
        setTimeout(() => setRender(false), 400);
    };

    if (!render) return null;

    const icons = { success: "✅", error: "❌", warning: "⚠️" };

    return (
        <div className={`toast toast-${type} ${visible ? "show" : ""}`}>
            <div style={{ fontSize: 16 }}>{icons[type]}</div>
            <div className="toast-message">{message}</div>
            <div className="toast-close" onClick={handleClose}>✕</div>
        </div>
    );
}

