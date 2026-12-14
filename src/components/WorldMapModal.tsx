import React, { useRef } from 'react';
import { CheckCircle2, Compass, Crown, Lock, MapPin, X } from 'lucide-react';
import {
  canTravelToWorldStage,
  getWorld1Stage1CompletionProgress,
  type TycoonSaveExtension,
} from '../game/tycoon';
import type { LanguageCode, WorldStageId } from '../game/types';
import type { WorldMapNodeId } from '../game/worldMapStage';
import { ArcadeProgressBar } from './ArcadeUI';

export interface WorldMapModalProps {
  visible: boolean;
  tycoon: TycoonSaveExtension | undefined;
  language: LanguageCode;
  selectedNode: WorldMapNodeId;
  onSelectNode: (nodeId: WorldMapNodeId) => void;
  onPan: (dxPx: number, dyPx: number) => void;
  onPickNode: (clientX: number, clientY: number) => void;
  onTravel: (stageId: WorldStageId) => void;
  onClose: () => void;
}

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
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  if (!visible) return null;

  const isAr = language === 'ar';
  const completion = tycoon ? getWorld1Stage1CompletionProgress(tycoon) : null;
  const stage1Done = Boolean(tycoon?.world1Stage1Completed || completion?.completed);
  const activeStage: WorldStageId =
    tycoon?.activeWorldStage === 'stage2_market' && stage1Done ? 'stage2_market' : 'stage1';
  const canEnterGrandMarket = tycoon ? canTravelToWorldStage(tycoon, 'stage2_market') : false;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6) {
      d.moved = true;
    }
    if (d.moved) {
      onPan(dx, dy);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    if (!d.moved) {
      onPickNode(e.clientX, e.clientY);
    }
  };

  const renderNodeTitle = () => {
    if (selectedNode === 'stage1') {
      return isAr ? 'الورشة الملكية — المرحلة ١' : 'Royal Workshop — Stage 1';
    }
    if (selectedNode === 'stage2_market') {
      return isAr ? 'السوق الكبير — المرحلة ٢' : 'The Grand Market — Stage 2';
    }
    return isAr ? 'العالم الثاني — قريباً' : 'World 2 — Coming Soon';
  };

  const renderNodeSubtitle = () => {
    if (selectedNode === 'stage1') {
      return isAr
        ? 'متجر الأسلحة الأساسي، القاعة الملكية ٢، وإمداد الجيش.'
        : 'Core weapon shop, Hall 2 Royal Wing, and Army Drive-Thru.';
    }
    if (selectedNode === 'stage2_market') {
      return stage1Done
        ? isAr
          ? 'ساحة القلعة الملكية مفتوحة الآن — انتقل لاستكشاف السوق الكبير!'
          : 'The Royal Citadel Plaza is open — travel to explore the Grand Market!'
        : isAr
          ? 'أكمل متطلبات المرحلة الأولى لفتح بوابة السوق الكبير.'
          : 'Complete Stage 1 milestones to unlock the Grand Market Gate.';
    }
    return isAr
      ? 'ممالك جديدة وأسلحة أسطورية قادمة في التحديثات القادمة.'
      : 'New realms and legendary weapon crafts arriving in future updates.';
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between select-none"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Interactive transparent layer over the 3D World Map diorama */}
      <div
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
      />

      {/* Top Header Bar */}
      <div className="pointer-events-none relative z-10 flex items-center justify-between p-3 sm:p-4">
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-[2.5px] border-[#1d2747] bg-[#fff7e2] px-3.5 py-2 shadow-[0_4px_0_rgba(29,39,71,0.3)]">
          <Compass className="h-5 w-5 text-[#d97706]" />
          <span className="font-game text-sm font-extrabold text-[#1d2747] sm:text-base">
            {isAr ? 'خريطة العالم الأول' : 'World 1 Kingdom Map'}
          </span>
          {completion && (
            <span className="rounded-lg bg-[#1d2747] px-2 py-0.5 text-xs font-extrabold text-[#ffe27a]">
              {completion.percent}%
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? 'إغلاق الخريطة' : 'Close Map'}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-2xl border-[2.5px] border-[#1d2747] bg-[#fff7e2] text-[#1d2747] shadow-[0_4px_0_rgba(29,39,71,0.3)] transition-transform active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom Floating Stage Selector & Travel Card */}
      <div className="pointer-events-none relative z-10 flex justify-center p-3 sm:p-4">
        <div className="pointer-events-auto flex w-full max-w-lg flex-col gap-3 rounded-[22px] border-[3px] border-[#1d2747] bg-[#fff7e2] p-3.5 shadow-[0_8px_0_rgba(29,39,71,0.35)]">
          {/* Quick Node Switcher Tabs */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                {
                  id: 'stage1' as const,
                  label: isAr ? 'الورشة ١' : 'Workshop 1',
                  locked: false,
                },
                {
                  id: 'stage2_market' as const,
                  label: isAr ? 'السوق الكبير' : 'Grand Market',
                  locked: !stage1Done,
                },
                {
                  id: 'world2_desert' as const,
                  label: isAr ? 'العالم ٢' : 'World 2',
                  locked: true,
                },
              ] as const
            ).map((tab) => {
              const active = selectedNode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectNode(tab.id)}
                  className={`flex items-center justify-center gap-1 rounded-xl border-2 border-[#1d2747] px-2 py-1.5 text-xs font-extrabold transition-transform active:scale-95 ${
                    active
                      ? 'bg-[#ffd84d] text-[#1d2747]'
                      : 'bg-[#f4e7c8] text-[#4b3b24]'
                  }`}
                >
                  {tab.locked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Stage Details */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {selectedNode === 'stage2_market' && (
                  <Crown className="h-4 w-4 shrink-0 text-[#d97706]" />
                )}
                <h3 className="font-game truncate text-base font-extrabold text-[#1d2747]">
                  {renderNodeTitle()}
                </h3>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-[#5d4a2f]">
                {renderNodeSubtitle()}
              </p>
            </div>
          </div>

          {/* Stage 1 Completion Milestones when inspecting locked Grand Market or Stage 1 */}
          {completion && selectedNode !== 'world2_desert' && (
            <div className="flex flex-col gap-1.5 rounded-xl border-2 border-[#e3d2ab] bg-[#fbf1d6] p-2.5">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#1d2747]">
                <span>{isAr ? 'تقدم المرحلة الأولى' : 'Stage 1 Mastery'}</span>
                <span>{completion.percent}%</span>
              </div>
              <ArcadeProgressBar
                value01={completion.progress01}
                tone={stage1Done ? 'gold' : 'green'}
                className="h-2.5"
              />
              {!stage1Done && (
                <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {completion.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-[#4a3a22]"
                    >
                      <span className="flex items-center gap-1 truncate">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            m.done ? 'text-[#22a03c]' : 'text-[#b5a382]'
                          }`}
                        />
                        <span className="truncate">{isAr ? m.labelAr : m.labelEn}</span>
                      </span>
                      <span className="shrink-0 font-extrabold text-[#1d2747]">
                        {m.current}/{m.target}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Primary Travel Action */}
          <div className="flex items-center gap-2">
            {selectedNode === 'stage1' && (
              <button
                type="button"
                disabled={activeStage === 'stage1'}
                onClick={() => onTravel('stage1')}
                className={`abtn flex-1 rounded-xl border-2 border-[#1d2747] py-2.5 text-sm font-extrabold ${
                  activeStage === 'stage1'
                    ? 'abtn-gray text-[#4a5568]'
                    : 'abtn-green text-white'
                }`}
              >
                {activeStage === 'stage1'
                  ? isAr
                    ? 'أنت هنا حالياً'
                    : 'Currently Here'
                  : isAr
                    ? 'الانتقال إلى الورشة ١'
                    : 'Travel to Workshop 1'}
              </button>
            )}

            {selectedNode === 'stage2_market' && (
              <button
                type="button"
                disabled={!canEnterGrandMarket || activeStage === 'stage2_market'}
                onClick={() => onTravel('stage2_market')}
                className={`abtn flex-1 rounded-xl border-2 border-[#1d2747] py-2.5 text-sm font-extrabold ${
                  activeStage === 'stage2_market'
                    ? 'abtn-gray text-[#4a5568]'
                    : canEnterGrandMarket
                      ? 'abtn-gold text-[#1d2747]'
                      : 'abtn-gray text-[#64748b]'
                }`}
              >
                {activeStage === 'stage2_market'
                  ? isAr
                    ? 'أنت في السوق الكبير'
                    : 'Inside Grand Market'
                  : canEnterGrandMarket
                    ? isAr
                      ? 'الانتقال إلى السوق الكبير'
                      : 'Travel to Grand Market'
                    : isAr
                      ? `مغلق (${completion?.percent ?? 0}%)`
                      : `Locked (${completion?.percent ?? 0}%)`}
              </button>
            )}

            {selectedNode === 'world2_desert' && (
              <button
                type="button"
                disabled
                className="abtn abtn-gray flex-1 rounded-xl border-2 border-[#1d2747] py-2.5 text-sm font-extrabold text-[#64748b]"
              >
                {isAr ? 'قريباً في التحديث القادم' : 'Coming Soon'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
