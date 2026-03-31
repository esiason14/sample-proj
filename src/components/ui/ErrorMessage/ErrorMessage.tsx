import "./ErrorMessage.css";
import type { ErrorMessageProps } from "../ui.types";

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className="error-message" role="alert">
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <h2 className="error-message__title">Something went wrong</h2>
      <p className="error-message__text">{message}</p>
      <button className="error-message__button" onClick={onRetry} type="button">
        Try again
      </button>
    </div>
  );
}
