import { Box, Check, Copy, Crosshair, Layers, LogOut, Move, SlidersHorizontal, Smartphone, Users, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { WeaponSilhouette } from './WeaponSilhouette';
import type {
  AttachmentSlot,
  GripId,
  HudSnapshot,
  MagId,
  MuzzleId,
  OpticId,
  SkinId,
  StageId,
  StockId,
  WeaponId,
  WeaponLoadout,
} from '../game/types';
import {
  getEffectiveMagSize,
  GRIP_ORDER,
  GRIPS,
  MAG_ORDER,
  MAGAZINES,
  MUZZLE_ORDER,
  MUZZLES,
  OPTIC_ORDER,
  OPTICS,
  SKIN_ORDER,
  SKINS,
  SLOT_ORDER,
  STOCK_ORDER,
  STOCKS,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/weaponsData';

interface ArmoryMenuProps {
  hud: HudSnapshot;
  activeSlot: AttachmentSlot;
  onSelectSlot: (slot: AttachmentSlot) => void;
  sensitivity: number;
  muted: boolean;
  onToggleMute: () => void;
  onSensitivityChange: (val: number) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onSetEquippedSlot: (slotIndex: 0 | 1, id: WeaponId) => void;
  onSelectStage: (stage: StageId) => void;
  onSetAttachment: (
    weaponId: WeaponId,
    slot: keyof WeaponLoadout,
    value: SkinId | OpticId | StockId | GripId | MagId | MuzzleId
  ) => void;
  onToggleExplodedView: () => void;
  onEnterRange: () => void;
  onLeaveRoom?: () => void;
  onOpenLobby?: () => void;
  mobileControlsEnabled: boolean;
  onToggleMobileControls: () => void;
  onOpenHudCustomizer: () => void;
}

const SLOT_META: Record<AttachmentSlot, { jp: string; en: string }> = {
  skin: { jp: 'スキン', en: 'SKINS' },
  optic: { jp: 'スコープ', en: 'SCOPE' },
  stock: { jp: 'ストック', en: 'STOCK' },
  grip: { jp: 'グリップ', en: 'GRIP' },
  mag: { jp: 'マガジン', en: 'MAGAZINE' },
  muzzle: { jp: 'マズル', en: 'MUZZLE' },
};

function AttachmentGlyph({ slot, id }: { slot: AttachmentSlot; id: string }) {
  const c = '#67e8f9';
  if (slot === 'optic') {
    if (id === 'none') {
      return (
        <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
          <path d="M4 14h20v2H4zM7 9h3v5H7zM18 9h3v5h-3zM13.5 10h1v4h-1z" fill="#94a3b8" />
        </svg>
      );
    }
    if (id === 'reddot') {
      return (
        <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
          <rect x="6" y="13" width="16" height="3" rx="1" fill="#cbd5e1" />
          <path d="M8 13V7c0-2 12-2 12 0v6" stroke="#cbd5e1" strokeWidth="2" fill="none" />
          <circle cx="14" cy="9.5" r="1.5" fill="#f43f5e" />
        </svg>
      );
    }
    if (id === 'acog') {
      return (
        <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
          <path d="M4 7h15l4-1.5v8L19 12H4V7z" fill={c} />
          <rect x="8" y="12" width="10" height="3.5" fill="#94a3b8" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        <path d="M2 8h18l5-2v8l-5-2H2V8z" fill={c} />
        <rect x="12" y="5" width="3" height="3" fill="#facc15" />
        <rect x="7" y="12" width="2.5" height="4" fill="#94a3b8" />
        <rect x="16" y="12" width="2.5" height="4" fill="#94a3b8" />
      </svg>
    );
  }
  if (slot === 'stock') {
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        <path
          d={
            id === 'lightweight'
              ? 'M4 6h18v10h-2V8H4V6zm0 4h14v2H4v-2z'
              : id === 'heavy'
                ? 'M4 6h19v11h-5l-6-4H4V6zm5-2h9v2H9V4z'
                : 'M4 6h18v10h-4l-6-4H4V6z'
          }
          fill={id === 'standard' ? '#94a3b8' : c}
        />
      </svg>
    );
  }
  if (slot === 'grip') {
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        {id === 'none' ? (
          <rect x="4" y="8" width="20" height="3" rx="1" fill="#94a3b8" />
        ) : id === 'vertical' ? (
          <path d="M6 5h16v3H16.5v9h-5V8H6V5z" fill={c} />
        ) : (
          <path d="M4 5h20v3l-6 5H7l-3-5V5z" fill={c} />
        )}
      </svg>
    );
  }
  if (slot === 'mag') {
    return (
      <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
        {id === 'drum' ? (
          <>
            <rect x="11" y="3" width="6" height="7" fill={c} />
            <circle cx="9.5" cy="13" r="4.5" fill={c} />
            <circle cx="18.5" cy="13" r="4.5" fill={c} />
          </>
        ) : (
          <path
            d={id === 'extended' ? 'M10 2h7l-2 16H8l2-16z' : 'M10 4h7l-1.5 11H8.5L10 4z'}
            fill={id === 'standard' ? '#94a3b8' : c}
          />
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 20" className="w-8 h-6 shrink-0" aria-hidden="true">
      {id === 'suppressor' ? (
        <rect x="3" y="6.5" width="22" height="7" rx="1.5" fill={c} />
      ) : id === 'compensator' ? (
        <path d="M5 6.5h17v7H5v-7zm4 2v3h2v-3H9zm5 0v3h2v-3h-2z" fill={c} />
      ) : (
        <rect x="7" y="7.5" width="14" height="5" rx="1" fill="#94a3b8" />
      )}
    </svg>
  );
}

export function ArmoryMenu({
  hud,
  activeSlot,
  onSelectSlot,
  sensitivity,
  muted,
  onToggleMute,
  onSensitivityChange,
  onSelectWeapon,
  onSetEquippedSlot,
  onSelectStage,
  onSetAttachment,
  onToggleExplodedView,
  onEnterRange,
  onLeaveRoom,
  onOpenLobby,
  mobileControlsEnabled,
  onToggleMobileControls,
  onOpenHudCustomizer,
}: ArmoryMenuProps) {
  const [copiedInvite, setCopiedInvite] = useState(false);

  const handleCopyInvite = () => {
    if (!hud.room) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', hud.room.roomCode);
    void navigator.clipboard?.writeText(url.toString());
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };
  const activeSpec = WEAPONS[hud.weaponId];
  const activeOptic = OPTICS[hud.loadout.optic];
  const activeStock = STOCKS[hud.loadout.stock];
  const activeGrip = GRIPS[hud.loadout.grip];
  const activeMag = MAGAZINES[hud.loadout.mag];
  const activeMuzzle = MUZZLES[hud.loadout.muzzle];
  const activeSkin = SKINS[hud.loadout.skin];

  const effectiveMag = getEffectiveMagSize(activeSpec, hud.loadout.mag);
  const totalRecoilPct = Math.round(
    activeGrip.recoilMult * activeStock.recoilMult * activeMuzzle.recoilMult * 100
  );
  const totalAdsPct = Math.round(activeGrip.adsSpeedMult * activeStock.adsSpeedMult * 100);

  const isSlotCustomized = (slot: AttachmentSlot): boolean => {
    switch (slot) {
      case 'skin':
        return hud.loadout.skin !== 'standard';
      case 'optic':
        return hud.loadout.optic !== 'none';
      case 'stock':
        return hud.loadout.stock !== 'standard';
      case 'grip':
        return hud.loadout.grip !== 'none';
      case 'mag':
        return hud.loadout.mag !== 'standard';
      case 'muzzle':
        return hud.loadout.muzzle !== 'standard';
    }
  };

  const activeSlotDescription = (() => {
    switch (activeSlot) {
      case 'skin':
        return activeSkin.description;
      case 'optic':
        return activeOptic.description;
      case 'stock':
        return activeStock.description;
      case 'grip':
        return activeGrip.description;
      case 'mag':
        return activeMag.description;
      case 'muzzle':
        return activeMuzzle.description;
    }
  })();

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 md:p-5 select-none overflow-hidden">
      {/* TOP BAR: Mode Tabs + Center Weapon Title + Right Studio Controls */}
      <div className="flex flex-wrap items-start justify-between gap-2 md:gap-4">
        {/* Top Left brand + Room Status + Stage Selector */}
        <div className="order-1 pointer-events-auto flex flex-col gap-1.5 sm:gap-2 bg-[#1a1529]/95 border border-white/15 rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 max-w-[60vw] sm:max-w-[270px]">
          {hud.room ? (
            <div className="flex flex-col gap-1.5 pb-1.5 border-b border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-extrabold tracking-widest text-[#4fd1c5]">
                  ROOM {hud.room.roomCode}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#231c38] hover:bg-[#2d2448] border border-white/15 text-[10px] font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    {copiedInvite ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">コピー完了</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#4fd1c5]" />
                        <span>招待URL</span>
                      </>
                    )}
                  </button>
                  {onLeaveRoom && (
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      title="ルームを退出"
                      className="p-1 rounded bg-red-500/15 hover:bg-red-500/30 border border-red-400/30 text-red-300 cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-300 flex-wrap">
                <Users className="w-3 h-3 text-amber-400 shrink-0" />
                <span>
                  {hud.room.players.length}/{hud.room.maxPlayers}人
                </span>
                {hud.room.players.map((p) => (
                  <span
                    key={p.id}
                    className="px-1.5 py-0.5 rounded bg-black/30 border border-white/10 text-[10px] font-semibold truncate max-w-[82px]"
                    style={{ borderLeftColor: p.color, borderLeftWidth: 3 }}
                  >
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="hidden lg:block font-display text-xs font-bold tracking-wider text-white">
                TACTICAL ARMORY 3D
              </span>
              {onOpenLobby && (
                <button
                  type="button"
                  onClick={onOpenLobby}
                  className="px-2 py-0.5 rounded bg-[#4fd1c5]/15 hover:bg-[#4fd1c5]/25 border border-[#4fd1c5]/50 text-[10px] font-bold text-[#4fd1c5] cursor-pointer whitespace-nowrap"
                >
                  対戦ロビーへ
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-1">
            {(
              [
                { id: 'factory', label: '工場' },
                { id: 'urban', label: '市街地' },
                { id: 'flat', label: 'フラット' },
              ] as const
            ).map((stage) => {
              const active = hud.stageId === stage.id;
              const disabled = Boolean(hud.room && !hud.room.isHost);
              return (
                <button
                  key={stage.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectStage(stage.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#4fd1c5] text-slate-950'
                      : 'bg-[#141020] text-slate-300 hover:text-white hover:bg-white/10'
                  } ${disabled ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {stage.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Header: Mode Tabs + Weapon Title + Ballistic Summary */}
        <div className="order-3 md:order-2 w-full md:w-auto mx-auto flex flex-col items-center">
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-[#1a1529]/95 border border-white/15 rounded-xl p-1 sm:p-1.5 shadow-lg">
            <div className="px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg bg-[#4fd1c5] text-slate-950 text-[11px] sm:text-xs font-extrabold tracking-wide whitespace-nowrap">
              武器カスタマイズ
            </div>
            <button
              type="button"
              onClick={onEnterRange}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-amber-400" />
              <span>{hud.room ? '戦闘へ出撃' : '射撃場へ出撃'}</span>
            </button>
          </div>

          <div className="mt-1.5 md:mt-3 text-center">
            <div className="flex items-center justify-center gap-2">
              <h1 className="font-display text-lg sm:text-2xl md:text-3xl font-extrabold tracking-wide text-white drop-shadow">
                {activeSpec.japaneseName}
              </h1>
              <span className="px-1.5 sm:px-2 py-0.5 rounded border border-emerald-400/50 bg-emerald-500/10 text-[9px] sm:text-[10px] font-mono-tabular font-bold text-emerald-300 uppercase whitespace-nowrap">
                {activeSpec.category}
              </span>
            </div>

            <div className="mt-0.5 sm:mt-1 flex flex-wrap items-center justify-center gap-x-2.5 sm:gap-x-4 gap-y-0.5 text-[10px] sm:text-xs font-mono-tabular text-amber-300">
              <span>{activeSpec.caliber}</span>
              <span>装弾 {effectiveMag}発</span>
              <span>反動 {totalRecoilPct}%</span>
              <span className="hidden sm:inline">ADS {totalAdsPct}%</span>
              <span>倍率 {activeOptic.zoomLabel}</span>
              {activeMuzzle.suppressed && <span className="text-cyan-300">消音化</span>}
            </div>
          </div>
        </div>

        {/* Top Right: Exploded Toggle + Touch Toggle + Layout + Sensitivity + Mute */}
        <div className="order-2 md:order-3 pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-w-[40vw] sm:max-w-none">
          <button
            type="button"
            onClick={onToggleExplodedView}
            className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              hud.explodedView
                ? 'bg-[#4fd1c5]/15 border-[#4fd1c5] text-[#4fd1c5]'
                : 'bg-[#1a1529]/95 border-white/15 text-slate-200 hover:border-white/30'
            }`}
          >
            {hud.explodedView ? <Layers className="w-3.5 h-3.5" /> : <Box className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{hud.explodedView ? '分解プレビュー' : '組立プレビュー'}</span>
            <span className="sm:hidden">{hud.explodedView ? '分解' : '組立'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMobileControls}
            aria-label="タッチ操作切替"
            title="モバイル用タッチ操作のON/OFF"
            className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              mobileControlsEnabled
                ? 'bg-[#4fd1c5]/15 border-[#4fd1c5] text-[#4fd1c5]'
                : 'bg-[#1a1529]/95 border-white/15 text-slate-300 hover:border-white/30'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{mobileControlsEnabled ? 'タッチON' : 'タッチOFF'}</span>
          </button>

          {mobileControlsEnabled && (
            <button
              type="button"
              onClick={onOpenHudCustomizer}
              aria-label="ボタン配置編集"
              title="モバイルボタンの位置・サイズをカスタマイズ"
              className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border bg-[#1a1529]/95 border-amber-400/45 text-amber-300 hover:bg-amber-400/15 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Move className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">配置</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 bg-[#1a1529]/95 border border-white/15 rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#4fd1c5] shrink-0" />
            <span className="text-[10px] text-slate-400 hidden sm:inline">感度</span>
            <input
              type="range"
              aria-label="マウス・視点感度"
              min={0.2}
              max={3.0}
              step={0.05}
              value={sensitivity}
              onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
              className="w-14 sm:w-20 accent-[#4fd1c5] cursor-pointer"
            />
            <span className="text-[10px] sm:text-[11px] font-mono-tabular text-slate-200 w-7 sm:w-8 text-right">
              {sensitivity.toFixed(1)}x
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '音声オン' : 'ミュート'}
            className="bg-[#1a1529]/95 hover:bg-[#241d38] border border-white/15 rounded-lg p-1.5 sm:p-2 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* MIDDLE SECTION: Left Weapon List + Open Center 3D Viewport + Right Options Drawer */}
      <div className="my-auto flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4 py-1 md:py-2 min-h-0 flex-1">
        {/* Left Vertical 5-Weapon List + 2-Slot Range Loadout (Horizontal strip on mobile) */}
        <div className="pointer-events-auto flex flex-col gap-1.5 md:gap-2 w-full md:w-56 shrink-0">
          <div className="bg-[#1a1529]/95 border border-white/15 rounded-lg p-2">
            <div className="text-[10px] font-bold tracking-wider text-slate-400 mb-1.5">
              射撃場への持ち込み（2丁）
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {([0, 1] as const).map((slotIdx) => {
                const eqId = hud.equippedWeapons[slotIdx];
                const eqSpec = WEAPONS[eqId];
                const isCustomizing = hud.weaponId === eqId;
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    onClick={() => onSelectWeapon(eqId)}
                    className={`flex items-center gap-1 px-2 py-1 rounded border text-left transition-colors cursor-pointer min-w-0 ${
                      isCustomizing
                        ? 'bg-amber-400/15 border-amber-400/70 text-amber-200'
                        : 'bg-[#141020] border-white/10 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <span className="font-mono-tabular text-[10px] font-extrabold text-amber-400 shrink-0">
                      {slotIdx + 1}
                    </span>
                    <span className="text-[11px] font-bold truncate">{eqSpec.japaneseName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex md:flex-col gap-1.5 md:gap-2 overflow-x-auto md:overflow-x-visible md:max-h-[46vh] md:overflow-y-auto touch-pan-x md:touch-pan-y pb-0.5 md:pb-1 md:pr-1">
            {WEAPON_ORDER.map((id) => {
              const w = WEAPONS[id];
              const selected = hud.weaponId === id;
              const slotIdx = hud.equippedWeapons.indexOf(id);
              return (
                <div
                  key={id}
                  className={`group shrink-0 md:shrink min-w-[144px] md:min-w-0 flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg border transition-all -skew-x-6 ${
                    selected
                      ? 'bg-[#4fd1c5] border-[#99f6e4] text-slate-950 shadow-[0_4px_0_#0f766e] md:translate-x-1'
                      : 'bg-[#1a1529]/95 border-white/12 text-slate-200 hover:border-white/30 hover:bg-[#231d37]'
                  }`}
                >
                <button
                  type="button"
                  onClick={() => onSelectWeapon(id)}
                  className="skew-x-6 flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <WeaponSilhouette id={id} active={selected} />
                  <div className="min-w-0">
                    <div
                      className={`font-display text-sm font-extrabold truncate ${
                        selected ? 'text-slate-950' : 'text-white'
                      }`}
                    >
                      {w.japaneseName}
                    </div>
                    <div
                      className={`text-[10px] font-mono-tabular truncate ${
                        selected ? 'text-slate-800 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {w.caliber}
                    </div>
                  </div>
                </button>

                <div className="skew-x-6 flex items-center gap-1 shrink-0">
                  {([0, 1] as const).map((idx) => {
                    const isAssigned = slotIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onSetEquippedSlot(idx, id)}
                        title={`持ち込み枠${idx + 1}にセット`}
                        className={`w-5 h-5 rounded text-[10px] font-mono-tabular font-extrabold transition-colors cursor-pointer ${
                          isAssigned
                            ? selected
                              ? 'bg-slate-950 text-amber-300'
                              : 'bg-amber-400 text-slate-950'
                            : selected
                              ? 'bg-slate-950/20 text-slate-900 hover:bg-slate-950/35'
                              : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                </div>
              );
            })}
          </div>

          <div className="mt-0.5 px-1.5 text-[11px] text-slate-400 leading-relaxed hidden md:block">
            {activeSpec.description}
          </div>
        </div>

        {/* Center stays completely open (pointer-events-none) so user can orbit/zoom/click 3D gun parts */}
        <div className="flex-1 min-h-[120px] flex flex-col items-center justify-end self-stretch pb-1">
          <div className="text-[10px] sm:text-[11px] text-slate-400 tracking-wide text-center px-2">
            <span className="hidden md:inline">
              ドラッグで360°回転 · ホイールでズーム · 3Dパーツをクリックして部位選択
            </span>
            <span className="md:hidden">
              スワイプで360°回転 · ピンチでズーム · パーツをタップで選択
            </span>
          </div>
        </div>

        {/* Right Vertical Slot Options Drawer (Compact grid drawer on mobile) */}
        <div className="pointer-events-auto w-full md:w-64 shrink-0 bg-[#1a1529]/95 border border-white/15 rounded-xl p-2 sm:p-3 flex flex-col max-h-[22vh] sm:max-h-[28vh] md:max-h-[60vh]">
          <div className="flex items-center justify-between pb-1.5 sm:pb-2 mb-1.5 sm:mb-2 border-b border-white/10">
            <span className="font-display text-[11px] sm:text-xs font-extrabold tracking-widest text-[#4fd1c5]">
              {SLOT_META[activeSlot].en} / {SLOT_META[activeSlot].jp}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:flex md:flex-col gap-1.5 sm:gap-2 overflow-y-auto touch-pan-y pr-0.5">
            {activeSlot === 'skin' &&
              SKIN_ORDER.map((skinId) => {
                const skin = SKINS[skinId];
                const active = hud.loadout.skin === skinId;
                return (
                  <button
                    key={skinId}
                    type="button"
                    onClick={() => onSetAttachment(hud.weaponId, 'skin', skinId)}
                    className={`flex items-center gap-3 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202d3c] border-[#4fd1c5] text-white'
                        : 'bg-[#141020] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div
                      className="w-11 h-9 rounded-md border border-white/25 shrink-0"
                      style={{ background: skin.swatchCss }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{skin.name}</div>
                      <div className="text-[10px] font-mono-tabular text-slate-400 truncate">
                        {skin.englishName}
                      </div>
                    </div>
                    {active && (
                      <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                    )}
                  </button>
                );
              })}

            {activeSlot === 'optic' &&
              OPTIC_ORDER.map((optId) => {
                const opt = OPTICS[optId];
                const active = hud.loadout.optic === optId;
                return (
                  <button
                    key={optId}
                    type="button"
                    onClick={() => onSetAttachment(hud.weaponId, 'optic', optId)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202d3c] border-[#4fd1c5] text-white'
                        : 'bg-[#141020] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <AttachmentGlyph slot="optic" id={optId} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{opt.name}</div>
                      <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                        倍率 {opt.zoomLabel}
                      </div>
                    </div>
                    {active && (
                      <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                    )}
                  </button>
                );
              })}

            {activeSlot === 'stock' &&
              STOCK_ORDER.map((stockId) => {
                const stock = STOCKS[stockId];
                const active = hud.loadout.stock === stockId;
                const recPct = Math.round((stock.recoilMult - 1) * 100);
                const adsPct = Math.round((stock.adsSpeedMult - 1) * 100);
                return (
                  <button
                    key={stockId}
                    type="button"
                    onClick={() => onSetAttachment(hud.weaponId, 'stock', stockId)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202d3c] border-[#4fd1c5] text-white'
                        : 'bg-[#141020] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <AttachmentGlyph slot="stock" id={stockId} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{stock.name}</div>
                      <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                        {stockId === 'standard'
                          ? '標準バランス'
                          : `${recPct < 0 ? `反動${recPct}%` : `ADS+${adsPct}%`}`}
                      </div>
                    </div>
                    {active && (
                      <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                    )}
                  </button>
                );
              })}

            {activeSlot === 'grip' &&
              GRIP_ORDER.map((gripId) => {
                const grip = GRIPS[gripId];
                const active = hud.loadout.grip === gripId;
                const redPct = Math.round((1 - grip.recoilMult) * 100);
                return (
                  <button
                    key={gripId}
                    type="button"
                    onClick={() => onSetAttachment(hud.weaponId, 'grip', gripId)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202d3c] border-[#4fd1c5] text-white'
                        : 'bg-[#141020] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <AttachmentGlyph slot="grip" id={gripId} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{grip.name}</div>
                      <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                        {redPct > 0 ? `反動-${redPct}%` : '標準'}
                      </div>
                    </div>
                    {active && (
                      <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                    )}
                  </button>
                );
              })}

            {activeSlot === 'mag' &&
              MAG_ORDER.map((magId) => {
                const mag = MAGAZINES[magId];
                const cap = getEffectiveMagSize(activeSpec, magId);
                const active = hud.loadout.mag === magId;
                return (
                  <button
                    key={magId}
                    type="button"
                    onClick={() => onSetAttachment(hud.weaponId, 'mag', magId)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202d3c] border-[#4fd1c5] text-white'
                        : 'bg-[#141020] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <AttachmentGlyph slot="mag" id={magId} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{mag.name}</div>
                      <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">{cap}発</div>
                    </div>
                    {active && (
                      <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                    )}
                  </button>
                );
              })}

            {activeSlot === 'muzzle' &&
              MUZZLE_ORDER.map((muzzleId) => {
                const muzzle = MUZZLES[muzzleId];
                const active = hud.loadout.muzzle === muzzleId;
                const redPct = Math.round((1 - muzzle.recoilMult) * 100);
                return (
                  <button
                    key={muzzleId}
                    type="button"
                    onClick={() => onSetAttachment(hud.weaponId, 'muzzle', muzzleId)}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202d3c] border-[#4fd1c5] text-white'
                        : 'bg-[#141020] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <AttachmentGlyph slot="muzzle" id={muzzleId} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">{muzzle.name}</div>
                      <div className="text-[10px] font-mono-tabular text-[#4fd1c5]">
                        {muzzle.suppressed
                          ? `消音 · 反動-${redPct}%`
                          : redPct > 0
                            ? `反動-${redPct}%`
                            : '標準'}
                      </div>
                    </div>
                    {active && (
                      <span className="text-[10px] font-bold text-[#4fd1c5] shrink-0">装備中</span>
                    )}
                  </button>
                );
              })}
          </div>

          <div className="hidden md:block mt-2.5 pt-2 border-t border-white/10 text-[11px] text-slate-400 leading-snug">
            {activeSlotDescription}
          </div>
        </div>
      </div>

      {/* BOTTOM BAR: Bottom-Left Deploy Button + Bottom-Center Horizontal 6-Slot Category Tabs */}
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onEnterRange}
          className="hidden sm:flex pointer-events-auto items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-200 text-slate-950 font-extrabold text-sm shadow-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Crosshair className="w-4 h-4" />
          <span>{hud.room ? '戦闘へ出撃' : '射撃場へ出撃'}</span>
        </button>

        <div className="pointer-events-auto mx-auto flex items-center gap-1 sm:gap-1.5 overflow-x-auto max-w-full touch-pan-x bg-[#1a1529]/95 border border-white/15 rounded-xl p-1 sm:p-1.5 shadow-xl">
          {SLOT_ORDER.map((slot) => {
            const active = activeSlot === slot;
            const customized = isSlotCustomized(slot);
            return (
              <button
                key={slot}
                type="button"
                onClick={() => onSelectSlot(slot)}
                className={`shrink-0 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs tracking-wide transition-colors cursor-pointer whitespace-nowrap -skew-x-6 ${
                  active
                    ? 'bg-[#4fd1c5] text-slate-950 font-extrabold'
                    : 'text-slate-200 hover:bg-white/10 font-semibold'
                }`}
              >
                <span className="skew-x-6 flex items-center gap-1.5">
                  <span>{SLOT_META[slot].jp}</span>
                  {customized && (
                    <span
                      className={`w-1.5 h-1.5 rounded-xs ${
                        active ? 'bg-slate-950' : 'bg-emerald-400'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden lg:block w-52 text-right text-[11px] font-mono-tabular text-slate-400">
          1/2・Q 切替 · Shift スライド · Tab 射撃場
        </div>
      </div>
    </div>
  );
}
