import "./Drawer.css";
import { useEffect, useRef, type ReactNode } from "react";
import { useFocusTrap } from "../../../hooks";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  id?: string;
  children: ReactNode;
}

export function Drawer({ open, onClose, ariaLabel, id, children }: DrawerProps) {
  const drawerRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useFocusTrap(drawerRef, open);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEsc);

    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="drawer-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={drawerRef}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        id={id}
        tabIndex={-1}
      >
        {children}
      </aside>
    </div>
  );
}
