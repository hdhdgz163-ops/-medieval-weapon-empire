import React, { useRef } from 'react';
import {
  CheckCircle2,
  Compass,
  Crown,
  Lock,
  MapPin,
  Navigation,
  Sparkles,
  Sun,
  Trees,
} from 'lucide-react';
import {
  getWorld1Stage1CompletionProgress,
  TycoonSaveExtension,
} from '../game/tycoon';
import { WorldStageId } from '../game/types';
import { WorldMapNodeId } from '../game/worldMapStage';
import { ArcadeProgressBar, CloseButton, IconTile } from './ArcadeUI';

interface WorldMapModalProps {
  visible: boolean;
  tycoon?: TycoonSaveExtension;
  language: 'ar' | 'en';
  selectedNode: WorldMapNodeId;
  onSelectNode: (nodeId: WorldMapNodeId) => void;
  onPan: (dxPx: number, dyPx: number) => void;
  onPickNode: (clientX: number, clientY: number) => void;
  onTravel: (stageId: WorldStageId) => void;
  onClose: () => void;
}

/**
 * Clean UI chrome layered above the live Three.js 2.5D World Map diorama.
 * Zero CSS/SVG drawn scenery — only drag/tap hit handling, region pills,
 * close button, and the compact bottom stage-info card.
 */
export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  visible,
  tycoon,
  language,
  selectedNode,
  onSelectNode,
  onPan,
  onPickNode,
  onTravel,
  onClose,
}) => {
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  if (!visible || !tycoon) return null;

  const isAr = language === 'ar';
  const completion = getWorld1Stage1CompletionProgress(tycoon);
  const stage1Done = Boolean(tycoon.world1Stage1Completed);
  const activeStage: WorldStageId =
    tycoon.activeWorldStage === 'stage2_market' && stage1Done ? 'stage2_market' : 'stage1';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 7) {
      d.moved = true;
    }
    if (d.moved) {
      onPan(dx, dy);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!d.moved) {
      onPickNode(e.clientX, e.clientY);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (d.pointerId === e.pointerId) {
      d.active = false;
    }
  };

  const regionButtons: Array<{
    id: WorldMapNodeId;
    labelAr: string;
    labelEn: string;
    icon: React.ReactNode;
    locked: boolean;
    isHere: boolean;
  }> = [
    {
      id: 'stage1',
      labelAr: 'القرى',
      labelEn: 'Villages',
      icon: <Trees className="h-3.5 w-3.5" strokeWidth={2.8} />,
      locked: false,
      isHere: activeStage === 'stage1',
    },
    {
      id: 'stage2_market',
      labelAr: 'المملكة',
      labelEn: 'Kingdom',
      icon: <Crown className="h-3.5 w-3.5" strokeWidth={2.8} />,
      locked: !stage1Done,
      isHere: activeStage === 'stage2_market',
    },
    {
      id: 'world2_desert',
      labelAr: 'الصحراء',
      labelEn: 'Desert',
      icon: <Sun className="h-3.5 w-3.5" strokeWidth={2.8} />,
      locked: true,
      isHere: false,
    },
  ];

  const isHereOnSelected =
    (selectedNode === 'stage1' && activeStage === 'stage1') ||
    (selectedNode === 'stage2_market' && activeStage === 'stage2_market');

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      data-testid="world-map-modal"
      className="fixed inset-0 z-40 flex flex-col justify-between safe-hud-padding font-game select-none"
    >
      {/* Full-screen transparent drag/tap hit layer over live 3D WorldMapStage canvas */}
      <div
        data-testid="world-map-pan-layer"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="absolute inset-0 z-0 touch-none cursor-grab active:cursor-grabbing"
      />

      {/* ===================== TOP BAR: Title, Progress Pill, Region Jumpers, Close ===================== */}
      <div className="pointer-events-none relative z-10 flex flex-col gap-2 px-2.5 pt-2.5 sm:px-4 sm:pt-3">
        <div className="flex items-center justify-between gap-2">
          {/* Royal World Map Title + Stage 1 Road Progress */}
          <div className="pointer-events-auto flex items-center gap-2 rounded-[16px] border-[2.5px] border-[#1d2747] bg-[#1e2d56]/92 px-3 py-1.5 shadow-[0_3px_0_#111a36,0_6px_16px_rgba(0,0,0,0.3)]">
            <span className="flex h-7 w-7 items-center justify-center rounded-[9px] border-2 border-[#fff3a6] bg-gradient-to-b from-[#ffe27a] to-[#e6980c]">
              <Compass className="h-4 w-4 text-white drop-shadow-[0_1px_0_#7a4200]" strokeWidth={2.8} />
            </span>
            <div className="flex flex-col">
              <span className="txt-stroke-sm text-[14px] sm:text-[15px] font-extrabold leading-none text-white">
                {isAr ? 'خريطة العوالم' : 'World Map'}
              </span>
              <span className="mt-0.5 text-[10px] font-bold leading-none text-[#ffe27a]">
                {stage1Done
                  ? isAr
                    ? 'السوق الكبير مفتوح — 100%'
                    : 'Grand Market Open — 100%'
                  : isAr
                    ? `مسار المملكة: ${completion.percent}%`
                    : `Kingdom Road: ${completion.percent}%`}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto">
            <CloseButton
              onClose={onClose}
              testId="world-map-close"
              className="relative"
            />
          </div>
        </div>

        {/* Region quick-pan pills */}
        <div className="flex items-center justify-center gap-1.5">
          {regionButtons.map((btn) => {
            const isSelected = selectedNode === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                data-testid={`world-map-jump-${btn.id}`}
                onClick={() => onSelectNode(btn.id)}
                className={`pointer-events-auto flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-[11.5px] font-extrabold transition-transform active:scale-95 cursor-pointer ${
                  isSelected
                    ? 'border-[#fff3a6] bg-gradient-to-b from-[#ffcf3e] to-[#e6920c] text-[#1d2747] shadow-[0_2.5px_0_#8a5200]'
                    : 'border-[#1d2747] bg-[#1e2d56]/88 text-white shadow-[0_2px_0_#101830]'
                }`}
              >
                {btn.icon}
                <span>{isAr ? btn.labelAr : btn.labelEn}</span>
                {btn.isHere && (
                  <span
                    className={`rounded-full px-1.5 py-[1px] text-[9.5px] font-extrabold ${
                      isSelected ? 'bg-[#1d2747] text-[#ffe27a]' : 'bg-[#3fbb33] text-white'
                    }`}
                  >
                    {isAr ? 'أنت' : 'You'}
                  </span>
                )}
                {btn.locked && !btn.isHere && (
                  <Lock className="h-3 w-3 opacity-80" strokeWidth={3} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================== BOTTOM COMPACT STAGE DETAILS CARD ===================== */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center px-2.5 pb-2.5 sm:px-4 sm:pb-3.5">
        {/* Subtle pan hint chip */}
        <div className="mb-1.5 rounded-full border border-white/30 bg-[#182445]/72 px-2.5 py-0.5 text-[10px] font-bold text-[#e6efff] backdrop-blur-[2px]">
          {isAr
            ? 'اسحب لاستكشاف الخريطة • اضغط على القواعد للتفاصيل'
            : 'Drag to pan the map • Tap pedestals for stage details'}
        </div>

        <div
          data-testid={`world-map-card-${selectedNode}`}
          className="pointer-events-auto anim-sheet-in apanel-sheet relative w-full max-w-[404px] rounded-[20px] px-3 py-2.5"
        >
          {/* ---- STAGE 1: Outer Villages / First Workshop ---- */}
          {selectedNode === 'stage1' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <IconTile tone={stage1Done ? 'gold' : 'green'} size="md">
                  <Trees className="h-5 w-5 text-white" strokeWidth={2.7} />
                </IconTile>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-[14px] font-extrabold leading-tight text-[#1e2747]">
                      {isAr ? 'المرحلة ١: المتجر الأول' : 'Stage 1: First Workshop'}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        stage1Done
                          ? 'bg-[#fff0b3] text-[#8a5200] border border-[#e6a800]'
                          : 'bg-[#e3f5df] text-[#1f6e1c] border border-[#7ad46b]'
                      }`}
                    >
                      {stage1Done
                        ? isAr
                          ? 'مختومة ✓'
                          : 'Mastered ✓'
                        : `${completion.percent}%`}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold text-[#5a627a]">
                    {isAr
                      ? 'القرى والأطراف الخارجية — ورشة بداية إمبراطوريتك'
                      : 'Outer Villages — Where your weapon empire begins'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ArcadeProgressBar
                  value01={stage1Done ? 1 : completion.progress01}
                  tone={stage1Done ? 'gold' : 'green'}
                  className="flex-1"
                />
                <span
                  dir="ltr"
                  className="text-[11.5px] font-extrabold tabular-nums text-[#26304d]"
                >
                  {stage1Done ? '100%' : `${completion.percent}%`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1">
                {completion.milestones.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between gap-1 rounded-[9px] border px-2 py-1 text-[10.5px] font-bold ${
                      m.done
                        ? 'border-[#84d975] bg-[#ecfaea] text-[#1f6a1c]'
                        : 'border-[#e0d2b6] bg-[#faf4e6] text-[#4c5369]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1 truncate">
                      {m.done ? (
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-[#2e9c27]" strokeWidth={3} />
                      ) : (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#e6a428]" />
                      )}
                      <span className="truncate">{isAr ? m.labelAr : m.labelEn}</span>
                    </span>
                    <span dir="ltr" className="shrink-0 tabular-nums font-extrabold">
                      {m.current}/{m.target}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-0.5">
                {isHereOnSelected ? (
                  <div
                    data-testid="world-map-here-badge"
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] border-2 border-[#b9c4d8] bg-[#e6ecf6] text-[12.5px] font-extrabold text-[#475370]"
                  >
                    <MapPin className="h-4 w-4 text-[#2f73e6]" strokeWidth={2.8} />
                    <span>{isAr ? 'أنت هنا الآن' : 'You Are Here'}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="world-map-travel-stage1"
                    onClick={() => onTravel('stage1')}
                    className="abtn abtn-green h-10 w-full !rounded-[12px] !border-2"
                  >
                    <Navigation className="h-4 w-4 text-white drop-shadow-[0_1px_0_#237a1f]" strokeWidth={2.8} />
                    <span className="txt-stroke-sm stroke-green text-[13.5px] font-extrabold">
                      {isAr ? 'الانتقال إلى المتجر الأول' : 'Travel to First Workshop'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ---- STAGE 2: The Kingdom / Grand Market ---- */}
          {selectedNode === 'stage2_market' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <IconTile tone={stage1Done ? 'gold' : 'gray'} size="md">
                  {stage1Done ? (
                    <Crown className="h-5 w-5 text-white" strokeWidth={2.7} />
                  ) : (
                    <Lock className="h-5 w-5 text-white" strokeWidth={2.7} />
                  )}
                </IconTile>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-[14px] font-extrabold leading-tight text-[#1e2747]">
                      {isAr ? 'المرحلة ٢: السوق الكبير' : 'Stage 2: The Grand Market'}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        stage1Done
                          ? 'bg-[#fff0b3] text-[#8a5200] border border-[#e6a800]'
                          : 'bg-[#eceff5] text-[#5c6478] border border-[#cbd2e0]'
                      }`}
                    >
                      {stage1Done
                        ? isAr
                          ? 'مفتوح ✓'
                          : 'Unlocked ✓'
                        : isAr
                          ? `مقفل (${completion.percent}%)`
                          : `Locked (${completion.percent}%)`}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold text-[#5a627a]">
                    {stage1Done
                      ? isAr
                        ? 'ساحة التجارة الملكية داخل أسوار المملكة — يمكنك العودة لمتجرك بأي وقت'
                        : 'Royal commercial plaza inside Kingdom walls — return anytime'
                      : isAr
                        ? 'أكمل طريق المرحلة الأولى الذهبي بنسبة 100% لفتح أبواب المملكة'
                        : 'Fill the golden Stage 1 road to 100% to unlock the Kingdom gates'}
                  </p>
                </div>
              </div>

              {!stage1Done && (
                <>
                  <div className="flex items-center gap-2">
                    <ArcadeProgressBar
                      value01={completion.progress01}
                      tone="gold"
                      className="flex-1"
                    />
                    <span
                      dir="ltr"
                      className="text-[11.5px] font-extrabold tabular-nums text-[#8a5200]"
                    >
                      {completion.percent}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {completion.milestones.map((m) => (
                      <div
                        key={m.id}
                        className={`flex items-center justify-between gap-1 rounded-[9px] border px-2 py-1 text-[10.5px] font-bold ${
                          m.done
                            ? 'border-[#84d975] bg-[#ecfaea] text-[#1f6a1c]'
                            : 'border-[#e0d2b6] bg-[#faf4e6] text-[#4c5369]'
                        }`}
                      >
                        <span className="truncate">{isAr ? m.labelAr : m.labelEn}</span>
                        <span dir="ltr" className="shrink-0 tabular-nums font-extrabold">
                          {m.current}/{m.target}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="pt-0.5">
                {!stage1Done ? (
                  <div
                    data-testid="world-map-stage2-locked"
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] border-2 border-[#c7cedc] bg-[#e6eaf2] text-[12px] font-extrabold text-[#626b80]"
                  >
                    <Lock className="h-3.5 w-3.5" strokeWidth={3} />
                    <span>
                      {isAr
                        ? `يفتح عند ختم المرحلة ١ (${completion.percent}%)`
                        : `Unlocks at 100% Stage 1 (${completion.percent}%)`}
                    </span>
                  </div>
                ) : isHereOnSelected ? (
                  <div
                    data-testid="world-map-here-badge"
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] border-2 border-[#e6be53] bg-[#fff5d1] text-[12.5px] font-extrabold text-[#7d4c00]"
                  >
                    <MapPin className="h-4 w-4 text-[#d48700]" strokeWidth={2.8} />
                    <span>{isAr ? 'أنت في السوق الكبير حالياً' : 'Currently in Grand Market'}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="world-map-travel-stage2"
                    onClick={() => onTravel('stage2_market')}
                    className="abtn abtn-gold h-10 w-full !rounded-[12px] !border-2"
                  >
                    <Sparkles className="h-4 w-4 text-white drop-shadow-[0_1px_0_#7a4a00]" strokeWidth={2.8} />
                    <span className="txt-stroke-sm stroke-gold text-[13.5px] font-extrabold">
                      {isAr ? 'انتقال إلى السوق الكبير' : 'Travel to Grand Market'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ---- WORLD 2: Desert (Coming Soon Teaser) ---- */}
          {selectedNode === 'world2_desert' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <IconTile tone="orange" size="md">
                  <Sun className="h-5 w-5 text-white" strokeWidth={2.7} />
                </IconTile>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-[14px] font-extrabold leading-tight text-[#1e2747]">
                      {isAr ? 'العالم الثاني: الصحراء' : 'World 2: The Desert'}
                    </h3>
                    <span className="rounded-full border border-[#e0a748] bg-[#fff2d6] px-2 py-0.5 text-[10px] font-extrabold text-[#9c5a00]">
                      {isAr ? 'قريباً' : 'Coming Soon'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold text-[#5a627a]">
                    {isAr
                      ? 'كثبان ذهبية، واحات وقوافل تجارية وأسلحة صحراوية أسطورية في التوسعة القادمة!'
                      : 'Golden dunes, oases, trade caravans, and desert weaponry coming soon!'}
                  </p>
                </div>
              </div>

              <div
                data-testid="world-map-desert-locked"
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] border-2 border-[#dfc38e] bg-[#f7ebd4] text-[12px] font-extrabold text-[#8a5d17]"
              >
                <Lock className="h-3.5 w-3.5" strokeWidth={3} />
                <span>{isAr ? 'الصحراء — قريباً' : 'The Desert — Coming Soon'}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
