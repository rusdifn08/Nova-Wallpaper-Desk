import React, { useEffect, useRef, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Camera, Move, RotateCcw, Trash2 } from 'lucide-react';
import { commands, type PhotoFrameSlot, type UserPhoto } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import {
  StarPushPinSvg,
  TranslucentTapeHandle,
  WoodenClothespinSvg,
} from '../../components/craft/CraftHardware';

interface InteractivePhotoFrameProps {
  themeId: string;
  slotKey: string;
  frameStyle: string;
  rotationDeg: number;
  slot?: PhotoFrameSlot;
  photo?: UserPhoto;
  widthPx: number;
  heightPx: number;
  defaultCaption?: string;
  posX?: number;
  posY?: number;
  onMoveResize?: (next: { x: number; y: number; w: number; h: number }) => void;
  onResetTransform?: () => void;
}

export const InteractivePhotoFrame: React.FC<InteractivePhotoFrameProps> = ({
  themeId,
  slotKey,
  frameStyle,
  rotationDeg,
  slot,
  photo,
  widthPx,
  heightPx,
  defaultCaption = '',
  posX = 0,
  posY = 0,
  onMoveResize,
  onResetTransform,
}) => {
  const [liveSize, setLiveSize] = useState<{ w: number; h: number } | null>(null);
  const movedRef = useRef(false);
  const gestureRef = useRef<{
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    orig: { x: number; y: number; w: number; h: number };
  } | null>(null);
  const onMoveResizeRef = useRef(onMoveResize);
  onMoveResizeRef.current = onMoveResize;

  useEffect(() => {
    const onMove = (ev: PointerEvent) => {
      const g = gestureRef.current;
      if (!g) return;
      const dx = ev.clientX - g.startX;
      const dy = ev.clientY - g.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) movedRef.current = true;
      if (!movedRef.current) return;
      const vpW = Math.max(480, window.innerWidth);
      const vpH = Math.max(360, window.innerHeight);
      if (g.mode === 'move') {
        const x = Math.max(8, Math.min(vpW - g.orig.w - 8, Math.round(g.orig.x + dx)));
        const y = Math.max(48, Math.min(vpH - g.orig.h - 52, Math.round(g.orig.y + dy)));
        onMoveResizeRef.current?.({ x, y, w: g.orig.w, h: g.orig.h });
      } else {
        const w = Math.max(96, Math.min(340, Math.round(g.orig.w + dx)));
        const h = Math.max(84, Math.min(310, Math.round(g.orig.h + dy)));
        setLiveSize({ w, h });
        onMoveResizeRef.current?.({ x: g.orig.x, y: g.orig.y, w, h });
      }
    };
    const onUp = () => {
      gestureRef.current = null;
      setLiveSize(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const startGesture = (mode: 'move' | 'resize') => (e: React.PointerEvent) => {
    if (e.button !== 0 || !onMoveResize) return;
    const el = e.target as HTMLElement;
    if (mode === 'move' && el.closest('input,button')) return;
    e.stopPropagation();
    movedRef.current = false;
    gestureRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { x: posX, y: posY, w: widthPx, h: heightPx },
    };
  };
  const { refreshBootstrap } = useMochiStore();
  const [offsetX, setOffsetX] = useState(slot?.crop_offset_x ?? 0);
  const [offsetY, setOffsetY] = useState(slot?.crop_offset_y ?? 0);
  const [zoom, setZoom] = useState(slot?.zoom_scale ?? 1);
  const [caption, setCaption] = useState(slot?.caption_override || defaultCaption);
  const [editingCaption, setEditingCaption] = useState(false);
  const [showZoomPill, setShowZoomPill] = useState(false);
  const [loadingPick, setLoadingPick] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zoomPillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setOffsetX(slot?.crop_offset_x ?? 0);
    setOffsetY(slot?.crop_offset_y ?? 0);
    setZoom(slot?.zoom_scale ?? 1);
    setCaption(slot?.caption_override || defaultCaption);
  }, [slot?.id, slot?.crop_offset_x, slot?.crop_offset_y, slot?.zoom_scale, slot?.caption_override, defaultCaption]);

  const scheduleCropSave = (
    nextX: number,
    nextY: number,
    nextZoom: number,
    nextCaption?: string,
  ) => {
    if (!slot?.id) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      await commands.updatePhotoSlotCrop({
        slot_id: slot.id,
        crop_offset_x: nextX,
        crop_offset_y: nextY,
        zoom_scale: nextZoom,
        caption_override: nextCaption ?? null,
      });
    }, 400);
  };

  const handlePickPhoto = async () => {
    if (loadingPick) return;
    setLoadingPick(true);
    try {
      const selected = await openDialog({
        multiple: false,
        title: 'Pilih Foto Kenangan untuk Bingkai',
        filters: [{ name: 'Foto', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
      });
      if (typeof selected === 'string') {
        const res = await commands.ingestUserPhotos([selected]);
        if (res.status === 'ok' && res.data.length > 0) {
          await commands.assignPhotoToSlot(
            themeId,
            slotKey,
            frameStyle,
            rotationDeg,
            res.data[0].id,
          );
          await commands.playUiSfx('sticky_peel');
          await refreshBootstrap();
        }
      }
    } finally {
      setLoadingPick(false);
    }
  };

  const handleClearSlot = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await commands.assignPhotoToSlot(themeId, slotKey, frameStyle, rotationDeg, null);
    await refreshBootstrap();
  };

  const handleResetCrop = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setOffsetX(0);
    setOffsetY(0);
    setZoom(1);
    if (slot?.id) {
      await commands.updatePhotoSlotCrop({
        slot_id: slot.id,
        crop_offset_x: 0,
        crop_offset_y: 0,
        zoom_scale: 1,
        caption_override: null,
      });
      await refreshBootstrap();
    }
  };

  const handleViewportMouseDown = (e: React.MouseEvent) => {
    // Alt + drag = pan photo crop inside the frame; normal drag = move the whole frame
    if (!photo || e.button !== 0 || !e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    dragStartRef.current = { x: e.clientX, y: e.clientY, origX: offsetX, origY: offsetY };

    let latestX = offsetX;
    let latestY = offsetY;

    const onMove = (ev: MouseEvent) => {
      if (!dragStartRef.current) return;
      const dx = ev.clientX - dragStartRef.current.x;
      const dy = ev.clientY - dragStartRef.current.y;
      latestX = Math.max(-110, Math.min(110, dragStartRef.current.origX + dx));
      latestY = Math.max(-110, Math.min(110, dragStartRef.current.origY + dy));
      setOffsetX(latestX);
      setOffsetY(latestY);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      dragStartRef.current = null;
      scheduleCropSave(latestX, latestY, zoom);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!photo) return;
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    const nextZoom = Number(Math.max(1.0, Math.min(3.5, zoom + delta)).toFixed(2));
    setZoom(nextZoom);
    setShowZoomPill(true);
    if (zoomPillTimerRef.current) clearTimeout(zoomPillTimerRef.current);
    zoomPillTimerRef.current = setTimeout(() => setShowZoomPill(false), 800);
    scheduleCropSave(offsetX, offsetY, nextZoom);
  };

  const isPhotoboothCell = frameStyle === 'photobooth_strip_cell';
  const isMagazine = frameStyle === 'magazine_clipping';
  const isTwine = frameStyle === 'twine_clothespin';

  const frameClass = isPhotoboothCell
    ? 'bg-white p-1.5 rounded-xs shadow-xs'
    : isMagazine
    ? 'bg-transparent p-0 rounded-md shadow-md border-2 border-white/80'
    : `nova-polaroid-frame ${isTwine ? 'nova-twine-sway' : ''}`;

  return (
    <div
      data-hitbox-id={`photo_slot_${slotKey}`}
      onPointerDown={startGesture('move')}
      className={`group relative select-none ${onMoveResize ? 'cursor-grab active:cursor-grabbing' : ''} ${frameClass}`}
      style={
        {
          width: `${widthPx}px`,
          transform: `rotate(${rotationDeg}deg)`,
          ['--base-rot' as string]: `${rotationDeg}deg`,
        } as React.CSSProperties
      }
    >
      {/* Anchor craft hardware ornament */}
      {isTwine && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20">
          <WoodenClothespinSvg />
        </div>
      )}
      {frameStyle === 'polaroid_single' && (
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1">
          <TranslucentTapeHandle className="w-12 h-3" title="Kenangan tempel" />
        </div>
      )}
      {isMagazine && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20">
          <StarPushPinSvg color="var(--accent-primary)" />
        </div>
      )}

      {/* Photo Viewport */}
      <div
        className="nova-polaroid-viewport rounded-xs"
        style={{ height: `${heightPx}px` }}
        onMouseDown={handleViewportMouseDown}
        onWheel={handleWheel}
        onClick={() => {
          if (movedRef.current) {
            movedRef.current = false;
            return;
          }
          if (!photo) void handlePickPhoto();
        }}
      >
        {photo ? (
          <img
            src={photo.display_url}
            alt={photo.original_filename}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none"
            style={{
              transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-[#7B695B] hover:text-[#2E2118] hover:bg-[#E7E1D8] transition-colors cursor-pointer px-2 text-center">
            <Camera className="w-4 h-4 opacity-75" />
            <span className="text-[10px] font-bold leading-tight">
              {loadingPick ? 'Memproses...' : 'Klik pilih foto'}
            </span>
          </div>
        )}

        {/* Transient zoom indicator pill */}
        {showZoomPill && photo && (
          <div className="pointer-events-none absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-bold tabular-nums">
            {zoom.toFixed(1)}x
          </div>
        )}

        {/* Frame move grip + live size pill */}
        {liveSize && (
          <div className="pointer-events-none absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold tabular-nums">
            {liveSize.w} × {liveSize.h} px
          </div>
        )}
        <div className="absolute top-1.5 left-1.5 p-1 rounded bg-black/55 text-white opacity-0 group-hover:opacity-100 transition-opacity z-30 pointer-events-none">
          <Move className="w-3 h-3" />
        </div>

        {/* Subtle Hover Micro-Toolbar */}
        {photo && (
          <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-30">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void handlePickPhoto();
              }}
              title="Ganti Foto"
              className="p-1 rounded bg-black/65 text-white hover:bg-black/85 cursor-pointer"
            >
              <Camera className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                handleResetCrop(e);
                onResetTransform?.();
              }}
              title="Reset Crop, Posisi & Ukuran"
              className="p-1 rounded bg-black/65 text-white hover:bg-black/85 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={handleClearSlot}
              title="Kosongkan Bingkai"
              className="p-1 rounded bg-rose-600/85 text-white hover:bg-rose-700 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Polaroid Handwriting Caption */}
      {!isPhotoboothCell && !isMagazine && (
        <div className="pt-1.5 text-center">
          {editingCaption ? (
            <input
              autoFocus
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              onBlur={() => {
                setEditingCaption(false);
                scheduleCropSave(offsetX, offsetY, zoom, caption);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setEditingCaption(false);
                  scheduleCropSave(offsetX, offsetY, zoom, caption);
                }
              }}
              placeholder="tulis caption..."
              className="w-full text-center text-xs bg-transparent outline-none border-b border-black/20"
              style={{ fontFamily: 'var(--font-handwriting, Caveat, cursive)' }}
            />
          ) : (
            <div
              onClick={(e) => {
                e.stopPropagation();
                setEditingCaption(true);
              }}
              title="Klik untuk edit tulisan polaroid"
              className="text-xs leading-tight min-h-[14px] text-[#4A3B31] cursor-text truncate"
              style={{ fontFamily: 'var(--font-handwriting, Caveat, cursive)' }}
            >
              {caption || (photo ? 'klik tambah tulisan ✎' : '')}
            </div>
          )}
        </div>
      )}

      {/* Resize handle (bottom-right corner) */}
      {onMoveResize && (
        <div
          onPointerDown={startGesture('resize')}
          title="Tarik untuk perbesar / perkecil foto"
          className="absolute -bottom-1.5 -right-1.5 w-5 h-5 cursor-nwse-resize z-40 flex items-end justify-end p-0.5 opacity-40 group-hover:opacity-100 transition-opacity"
        >
          <span className="w-3 h-3 rounded-br-md border-r-[3px] border-b-[3px] border-[var(--accent-primary)] block" />
        </div>
      )}
    </div>
  );
};
