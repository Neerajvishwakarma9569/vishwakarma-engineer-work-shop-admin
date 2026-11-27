import React, { useState, useEffect, useRef } from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  ExternalLink,
  Move,
  Package,
} from "lucide-react";
import "./Css/ImageZoomModal.css";

export default function ImageZoomModal({
  isOpen,
  onClose,
  imageUrl,
  title = "Product Image",
  category = "",
  price = "",
  quantity = "",
  dimensions = "",
  materials = "",
}) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageContainerRef = useRef(null);

  // Reset zoom & pan when image changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setScale(1);
      setPosition({ x: 0, y: 0 });
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, imageUrl]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") handleZoomIn();
      if (e.key === "-" || e.key === "_") handleZoomOut();
      if (e.key === "0") handleReset();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, scale]);

  if (!isOpen || !imageUrl) return null;

  const handleZoomIn = () => {
    setScale((prev) => Math.min(prev + 0.35, 4));
  };

  const handleZoomOut = () => {
    setScale((prev) => {
      const next = Math.max(prev - 0.35, 1);
      if (next === 1) setPosition({ x: 0, y: 0 });
      return next;
    });
  };

  const handleReset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  // Mouse wheel zoom
  const handleWheel = (e) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setScale((prev) => Math.min(prev + 0.2, 4));
    } else {
      setScale((prev) => {
        const next = Math.max(prev - 0.2, 1);
        if (next === 1) setPosition({ x: 0, y: 0 });
        return next;
      });
    }
  };

  // Drag pan handlers
  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging || scale <= 1) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="zoom-modal-backdrop" onClick={onClose}>
      <div
        className="zoom-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="zoom-modal-header">
          <div className="zoom-modal-title-group">
            <div className="zoom-modal-icon">
              <Package size={20} />
            </div>
            <div>
              <h3>{title}</h3>
              <div className="zoom-modal-subtags">
                {category && <span className="zoom-tag-category">{category}</span>}
                {quantity && <span className="zoom-tag-qty">Quantity: {quantity}</span>}
                {price && <span className="zoom-tag-price">₹{Number(price).toLocaleString("en-IN")}</span>}
                {dimensions && <span className="zoom-tag-dim">{dimensions}</span>}
              </div>
            </div>
          </div>

          <div className="zoom-modal-header-actions">
            <a
              href={imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="zoom-action-btn"
              title="Open full image in new tab"
            >
              <ExternalLink size={16} />
            </a>
            <button
              type="button"
              className="zoom-action-btn close"
              onClick={onClose}
              title="Close (Esc)"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {materials && (
          <div className="zoom-materials-bar">
            <span>🛠️ <strong>Materials:</strong> {materials}</span>
          </div>
        )}

        <div
          className={`zoom-viewport ${scale > 1 ? "can-drag" : ""} ${isDragging ? "dragging" : ""}`}
          ref={imageContainerRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <img
            src={imageUrl}
            alt={title}
            className="zoom-target-image"
            style={{
              transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
              transition: isDragging ? "none" : "transform 0.15s ease-out",
            }}
            draggable={false}
          />

          {scale > 1 && (
            <div className="zoom-pan-hint">
              <Move size={14} /> Drag to pan image
            </div>
          )}
        </div>

        <footer className="zoom-modal-footer">
          <div className="zoom-controls">
            <button
              type="button"
              className="zoom-ctrl-btn"
              onClick={handleZoomOut}
              disabled={scale <= 1}
              title="Zoom out (-)"
            >
              <ZoomOut size={16} />
            </button>
            <span className="zoom-scale-indicator">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              className="zoom-ctrl-btn"
              onClick={handleZoomIn}
              disabled={scale >= 4}
              title="Zoom in (+)"
            >
              <ZoomIn size={16} />
            </button>
            <button
              type="button"
              className="zoom-ctrl-btn reset"
              onClick={handleReset}
              disabled={scale === 1 && position.x === 0 && position.y === 0}
              title="Reset Zoom (0)"
            >
              <RotateCcw size={15} />
              <span>Reset</span>
            </button>
          </div>

          <div className="zoom-hint-text">
            <span>Scroll mouse wheel or use +/- to zoom</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
