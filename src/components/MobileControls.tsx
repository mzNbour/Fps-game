import {
  Check,
  Crosshair,
  Move,
  RotateCcw,
  RotateCw,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { HudControlId, HudControlPlacement, HudLayoutMap } from '../game/hudLayout';
import { HUD_CONTROL_LABELS } from '../game/hudLayout';

interface MobileControlsProps {
  isAiming: boolean;
  sensitivity: number;
  muted: boolean;
  hudLayout: HudLayoutMap;
  editingLayout: boolean;
  selectedControlId: HudControlId;
  onSelectControlId: (id: HudControlId) => void;
  onUpdateControlPlacement: (id: HudControlId, patch: Partial<HudControlPlacement>) => void;
  onResetHudLayout: () => void;
  onSetEditingLayout: (editing: boolean) => void;
  onSensitivityChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleMobileControls: () => void;
  onMove: (strafe: number, forward: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFiringChange: (firing: boolean) => void;
  onToggleAim: () => void;
  onJump: () => void;
  onSlide: () => void;
  onReload: () => void;
  onOpenArmory: () => void;
}

const STICK_MAX_RADIUS = 44;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function MobileControls({
  isAiming,
  sensitivity,
  muted,
  hudLayout,
  editingLayout,
  selectedControlId,
  onSelectControlId,
  onUpdateControlPlacement,
  onResetHudLayout,
  onSetEditingLayout,
  onSensitivityChange,
  onToggleMute,
  onToggleMobileControls,
  onMove,
  onLookDelta,
  onFiringChange,
  onToggleAim,
  onJump,
  onSlide,
  onReload,
  onOpenArmory,
}: MobileControlsProps) {
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [firingActive, setFiringActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickTouchId = useRef<number | null>(null);
  const lookTouchId = useRef<number | null>(null);
  const lookLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const fireTouchId = useRef<number | null>(null);
  const fireLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const dragRef = useRef<{
    id: HudControlId;
    pointerId: number;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      onMove(0, 0);
      onFiringChange(false);
    };
  }, [onMove, onFiringChange]);

  useEffect(() => {
    if (editingLayout || showSettings) {
      stickTouchId.current = null;
      lookTouchId.current = null;
      fireTouchId.current = null;
      setKnobPos({ x: 0, y: 0 });
      setFiringActive(false);
      onMove(0, 0);
      onFiringChange(false);
    }
  }, [editingLayout, showSettings, onMove, onFiringChange]);

  const updateStickFromTouch = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const scale = hudLayout.stick.scale || 1;
    const maxR = STICK_MAX_RADIUS * scale;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobPos({ x: dx / scale, y: dy / scale });
    onMove(dx / maxR, -dy / maxR);
  };

  const makeDragHandlers = (id: HudControlId) => {
    if (!editingLayout) return {};
    return {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        e.stopPropagation();
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        onSelectControlId(id);
        dragRef.current = {
          id,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          origXPct: hudLayout[id].xPct,
          origYPct: hudLayout[id].yPct,
        };
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.id !== id || drag.pointerId !== e.pointerId) return;
        e.stopPropagation();
        const w = Math.max(window.innerWidth, 1);
        const h = Math.max(window.innerHeight, 1);
        const dxPct = ((e.clientX - drag.startX) / w) * 100;
        const dyPct = ((e.clientY - drag.startY) / h) * 100;
        onUpdateControlPlacement(id, {
          xPct: clamp(drag.origXPct + dxPct, 6, 94),
          yPct: clamp(drag.origYPct + dyPct, 8, 94),
        });
      },
      onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
        if (dragRef.current?.pointerId === e.pointerId) {
          dragRef.current = null;
        }
      },
      onPointerCancel: () => {
        dragRef.current = null;
      },
    };
  };

  const placementStyle = (id: HudControlId): React.CSSProperties => {
    const p = hudLayout[id];
    return {
      left: `${p.xPct}%`,
      top: `${p.yPct}%`,
      transform: `translate(-50%, -50%) scale(${p.scale})`,
    };
  };

  const editHighlight = (id: HudControlId) =>
    editingLayout
      ? selectedControlId === id
        ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-black/70 cursor-grab active:cursor-grabbing'
        : 'ring-1 ring-dashed ring-[#4fd1c5]/80 cursor-grab active:cursor-grabbing'
      : '';

  const selectedPlacement = hudLayout[selectedControlId];

  return (
    <div className="fixed inset-0 pointer-events-none select-none touch-none">
      {/* Top-Left Armory & Quick Settings Buttons (hidden while editing layout) */}
      {!editingLayout && (
        <div className="pointer-events-auto fixed top-3 left-3 flex items-center gap-1.5 z-20">
          <button
            type="button"
            onClick={onOpenArmory}
            className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-zinc-950/85 border border-white/20 text-[11px] font-bold text-slate-100 active:bg-white/20 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 text-[#4fd1c5]" />
            <span>武器</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-zinc-950/85 border border-white/20 text-[11px] font-bold text-slate-100 active:bg-white/20 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-amber-400" />
            <span>感度・配置</span>
          </button>
        </div>
      )}

      {/* Layout Edit Mode Backdrop & Top Floating Toolbar */}
      {editingLayout && (
        <>
          <div className="pointer-events-auto fixed inset-0 z-[14] bg-black/50 backdrop-blur-[1px]" />
          <div className="pointer-events-auto fixed top-3 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-md bg-[#161224]/95 border border-[#4fd1c5]/60 rounded-xl p-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4fd1c5]">
                <Move className="w-4 h-4" />
                <span>ボタン配置カスタマイズ</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onResetHudLayout}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-bold text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>リセット</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetEditingLayout(false)}
                  className="flex items-center gap-1 px-3 py-1 rounded-md bg-[#4fd1c5] hover:bg-[#6ae0d5] text-slate-950 text-[11px] font-extrabold cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>完了</span>
                </button>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="text-[11px] text-slate-300 truncate">
                選択中:{' '}
                <span className="font-bold text-amber-300">
                  {HUD_CONTROL_LABELS[selectedControlId]}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] text-slate-400">サイズ</span>
                <input
                  type="range"
                  aria-label="ボタンサイズ"
                  min={0.7}
                  max={1.45}
                  step={0.05}
                  value={selectedPlacement.scale}
                  onChange={(e) =>
                    onUpdateControlPlacement(selectedControlId, {
                      scale: parseFloat(e.target.value),
                    })
                  }
                  className="w-24 accent-amber-400 cursor-pointer"
                />
                <span className="text-[11px] font-mono-tabular text-amber-300 w-9 text-right">
                  {Math.round(selectedPlacement.scale * 100)}%
                </span>
              </div>
            </div>
            <p className="mt-1 text-[10px] text-slate-400">
              各ボタンをドラッグして好きな位置に移動できます（下の武器切替バーも移動できます）
            </p>
          </div>
        </>
      )}

      {/* Right-Half Invisible Look Pad (active only during normal play) */}
      {!editingLayout && !showSettings && (
        <div
          className="pointer-events-auto fixed inset-y-0 right-0 left-[34%] z-[12]"
          onTouchStart={(e) => {
            if (lookTouchId.current !== null) return;
            const t = e.changedTouches[0];
            if (!t) return;
            lookTouchId.current = t.identifier;
            lookLastPos.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchMove={(e) => {
            if (lookTouchId.current === null) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
              const t = e.changedTouches[i];
              if (t.identifier === lookTouchId.current) {
                const dx = t.clientX - lookLastPos.current.x;
                const dy = t.clientY - lookLastPos.current.y;
                lookLastPos.current = { x: t.clientX, y: t.clientY };
                onLookDelta(dx, dy);
                break;
              }
            }
          }}
          onTouchEnd={(e) => {
            for (let i = 0; i < e.changedTouches.length; i++) {
              if (e.changedTouches[i].identifier === lookTouchId.current) {
                lookTouchId.current = null;
                break;
              }
            }
          }}
          onTouchCancel={() => {
            lookTouchId.current = null;
          }}
        />
      )}

      {/* Virtual Movement Thumbstick */}
      <div
        ref={stickRef}
        style={placementStyle('stick')}
        className={`pointer-events-auto fixed z-[16] w-28 h-28 rounded-full bg-zinc-950/45 border-2 border-white/20 flex items-center justify-center backdrop-blur-[2px] ${editHighlight('stick')}`}
        {...makeDragHandlers('stick')}
        onTouchStart={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                if (stickTouchId.current !== null) return;
                const t = e.changedTouches[0];
                if (!t) return;
                stickTouchId.current = t.identifier;
                updateStickFromTouch(t.clientX, t.clientY);
              }
        }
        onTouchMove={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                if (stickTouchId.current === null) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                  const t = e.changedTouches[i];
                  if (t.identifier === stickTouchId.current) {
                    updateStickFromTouch(t.clientX, t.clientY);
                    break;
                  }
                }
              }
        }
        onTouchEnd={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                for (let i = 0; i < e.changedTouches.length; i++) {
                  if (e.changedTouches[i].identifier === stickTouchId.current) {
                    stickTouchId.current = null;
                    setKnobPos({ x: 0, y: 0 });
                    onMove(0, 0);
                    break;
                  }
                }
              }
        }
        onTouchCancel={
          editingLayout
            ? undefined
            : () => {
                stickTouchId.current = null;
                setKnobPos({ x: 0, y: 0 });
                onMove(0, 0);
              }
        }
      >
        <div
          className="w-11 h-11 rounded-full bg-[#4fd1c5]/80 border-2 border-white/80 shadow-lg pointer-events-none"
          style={{
            transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          }}
        />
        {editingLayout && (
          <span className="pointer-events-none absolute -bottom-4 text-[9px] font-bold text-white bg-black/75 px-1.5 rounded">
            移動
          </span>
        )}
      </div>

      {/* Fire Button (supports drag-aiming while firing) */}
      <button
        type="button"
        aria-label="射撃"
        style={placementStyle('fire')}
        className={`pointer-events-auto fixed z-[16] w-[76px] h-[76px] rounded-full border-2 flex flex-col items-center justify-center font-display font-extrabold text-xs shadow-xl transition-transform ${
          firingActive
            ? 'bg-rose-500/90 border-rose-200 text-white'
            : 'bg-amber-400/85 border-amber-200 text-slate-950'
        } ${editHighlight('fire')}`}
        {...makeDragHandlers('fire')}
        onTouchStart={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                const t = e.changedTouches[0];
                if (t) {
                  fireTouchId.current = t.identifier;
                  fireLastPos.current = { x: t.clientX, y: t.clientY };
                }
                setFiringActive(true);
                onFiringChange(true);
              }
        }
        onTouchMove={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                if (fireTouchId.current === null) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                  const t = e.changedTouches[i];
                  if (t.identifier === fireTouchId.current) {
                    const dx = t.clientX - fireLastPos.current.x;
                    const dy = t.clientY - fireLastPos.current.y;
                    fireLastPos.current = { x: t.clientX, y: t.clientY };
                    onLookDelta(dx, dy);
                    break;
                  }
                }
              }
        }
        onTouchEnd={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                fireTouchId.current = null;
                setFiringActive(false);
                onFiringChange(false);
              }
        }
        onTouchCancel={
          editingLayout
            ? undefined
            : () => {
                fireTouchId.current = null;
                setFiringActive(false);
                onFiringChange(false);
              }
        }
      >
        <Crosshair className="w-6 h-6 pointer-events-none" />
        <span className="text-[10px] mt-0.5 pointer-events-none">FIRE</span>
      </button>

      {/* ADS Toggle */}
      <button
        type="button"
        style={placementStyle('ads')}
        className={`pointer-events-auto fixed z-[16] w-[52px] h-[52px] rounded-full border-2 flex flex-col items-center justify-center text-[10px] font-bold shadow-lg ${
          isAiming
            ? 'bg-[#4fd1c5] border-white text-slate-950'
            : 'bg-zinc-950/75 border-white/25 text-white'
        } ${editHighlight('ads')}`}
        {...makeDragHandlers('ads')}
        onTouchStart={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                onToggleAim();
              }
        }
      >
        <span className="pointer-events-none">ADS</span>
        <span className="text-[9px] opacity-80 pointer-events-none">覗く</span>
      </button>

      {/* Jump */}
      <button
        type="button"
        style={placementStyle('jump')}
        className={`pointer-events-auto fixed z-[16] w-[52px] h-[52px] rounded-full bg-zinc-950/75 border-2 border-white/25 text-white text-[11px] font-bold active:bg-white/20 flex items-center justify-center shadow-lg ${editHighlight('jump')}`}
        {...makeDragHandlers('jump')}
        onTouchStart={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                onJump();
              }
        }
      >
        <span className="pointer-events-none">JUMP</span>
      </button>

      {/* Slide */}
      <button
        type="button"
        style={placementStyle('slide')}
        className={`pointer-events-auto fixed z-[16] w-[52px] h-[52px] rounded-full bg-zinc-950/75 border-2 border-cyan-400/50 text-cyan-200 text-[10px] font-bold active:bg-cyan-400/30 flex items-center justify-center shadow-lg ${editHighlight('slide')}`}
        {...makeDragHandlers('slide')}
        onTouchStart={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                onSlide();
              }
        }
      >
        <span className="pointer-events-none">SLIDE</span>
      </button>

      {/* Reload */}
      <button
        type="button"
        aria-label="リロード"
        style={placementStyle('reload')}
        className={`pointer-events-auto fixed z-[16] w-11 h-11 rounded-full bg-zinc-950/75 border border-white/25 text-white text-[10px] font-bold active:bg-white/20 flex flex-col items-center justify-center ${editHighlight('reload')}`}
        {...makeDragHandlers('reload')}
        onTouchStart={
          editingLayout
            ? undefined
            : (e) => {
                e.stopPropagation();
                onReload();
              }
        }
      >
        <RotateCw className="w-4 h-4 pointer-events-none" />
      </button>

      {/* Quick In-Game Settings Modal (Sensitivity + Layout Editor Trigger) */}
      {showSettings && !editingLayout && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="w-full max-w-sm bg-[#161224]/95 border border-white/15 rounded-2xl p-4 sm:p-5 shadow-2xl text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <SlidersHorizontal className="w-4 h-4 text-[#4fd1c5]" />
                <span>ゲーム内設定</span>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sensitivity Slider */}
            <div className="mt-4 bg-[#100d1b] border border-white/10 rounded-xl p-3">
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span className="text-slate-300">視点感度</span>
                <span className="font-mono-tabular text-[#4fd1c5] text-sm">
                  {sensitivity.toFixed(2)}x
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSensitivityChange(Math.max(0.2, Math.round((sensitivity - 0.1) * 100) / 100))
                  }
                  className="w-8 h-8 rounded-lg bg-[#1d1730] border border-white/15 text-sm font-bold text-slate-200 active:bg-white/20 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="range"
                  aria-label="視点感度"
                  min={0.2}
                  max={3.0}
                  step={0.05}
                  value={sensitivity}
                  onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
                  className="flex-1 accent-[#4fd1c5] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    onSensitivityChange(Math.min(3.0, Math.round((sensitivity + 0.1) * 100) / 100))
                  }
                  className="w-8 h-8 rounded-lg bg-[#1d1730] border border-white/15 text-sm font-bold text-slate-200 active:bg-white/20 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-3 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowSettings(false);
                  onSetEditingLayout(true);
                }}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#4fd1c5] hover:bg-[#6ae0d5] text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                <Move className="w-4 h-4" />
                <span>ボタンの位置・サイズをカスタマイズ</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#211b34] border border-white/15 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{muted ? 'ミュート中' : '音声ON'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowSettings(false);
                    onToggleMobileControls();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#211b34] border border-white/15 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#4fd1c5]" />
                  <span>タッチ操作 OFF</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowSettings(false);
                  onOpenArmory();
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-amber-400/15 border border-amber-400/50 text-amber-200 font-bold text-xs cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>武器カスタマイズへ戻る</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
