import "./CardImage.css";
import { memo, useState } from "react";
import type { CardImageProps } from "../CardGrid.types";

export const CardImage = memo(function CardImage({
  src,
  alt,
  className = "card-image",
  wrapperClassName = "card-image-wrapper",
}: CardImageProps) {
  const [error, setError] = useState(false);

  if (error) {
    return (
      <div className={wrapperClassName}>
        <div className="card-image-fallback" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21,15 16,10 5,21" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className={wrapperClassName}>
      <img
        className={className}
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setError(true)}
      />
    </div>
  );
});
