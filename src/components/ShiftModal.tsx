import React from 'react';
import { HudSnapshot } from '../game/types';
import {
  MobUprisingEmblem,
  PineTimberEmblem,
  SnowCoinEmblem,
  TimberlineCrestEmblem,
} from './AlpineEmblems';

interface ShiftModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenShop: () => void;
  onNextShift: () => void;
  onRetryShift: () => void;
  onStartFresh: () => void;
  onKeepClearing: () => void;
  onReturnTitle: () => void;
}

export const ShiftModal: React.FC<ShiftModalProps> = ({
  hud,
  onResume,
  onOpenShop,
  onNextShift,
  onRetryShift,
  onStartFresh,
  onKeepClearing,
  onReturnTitle,
}) => {
  const isPaused = hud.phase === 'paused';
  const isComplete = hud.phase === 'shiftComplete';
  const isTimeUp = hud.phase === 'timeUp';
  const isOverthrown = hud.phase === 'overthrown';

  if (!isPaused && !isComplete && !isTimeUp && !isOverthrown) return null;

  const title = isOverthrown
    ? 'Overthrown by the Village'
    : isPaused
    ? 'Shift Paused'
    : isComplete
    ? `Shift ${hud.shiftNumber} Complete`
    : 'Commute Bell Rang';

  const subtitle = isOverthrown
    ? 'The townsfolk surrounded your cab, emptied your Snow Coin vault, stripped every upgrade off your rig, and sent you back to Shift 1.'
    : isPaused
    ? `${hud.shiftTitle} · ${hud.districtName} · ${Math.floor(hud.clearedPercent)}% cleared`
    : isComplete
    ? 'The valley boulevards, Winter Market, and Theater Square are gleaming.'
    : 'Every live Snow Coin you collected stays in your vault. Upgrade your rig and roll out again.';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#101e1c]/74">
      <div
        className={`w-full max-w-[450px] rounded-2xl p-6 ${
          isOverthrown
            ? 'bg-[#f7f1e3] border-[3px] border-[#9e231a] shadow-[0_8px_0_#162a24]'
            : 'alpine-sign'
        }`}
      >
        {/* Direct H2 heading (zero pre-heading eyebrow kicker) */}
        <div className="flex items-center gap-3.5">
          {isOverthrown ? (
            <MobUprisingEmblem size={46} />
          ) : (
            <TimberlineCrestEmblem size={46} />
          )}
          <h2
            className={`font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] ${
              isOverthrown ? 'text-[#8c1810]' : 'text-[#162a24]'
            }`}
          >
            {title}
          </h2>
        </div>

        <p className="mt-3 text-sm text-[#355047] leading-relaxed">{subtitle}</p>

        {/* Clean typographic 3-column ledger separated by 1px hairlines (zero nested card cages) */}
        {isOverthrown ? (
          <div className="mt-5 py-3.5 border-y border-[#9e231a]/25 grid grid-cols-3 divide-x divide-[#9e231a]/25">
            <div className="pr-3">
              <div className="text-[13px] font-semibold text-[#7c261d]">Snow Coins</div>
              <div className="mt-1 font-mono-num text-lg font-extrabold text-[#b52217]">0 SC</div>
            </div>
            <div className="px-3">
              <div className="text-[13px] font-semibold text-[#7c261d]">All 10 parts</div>
              <div className="mt-1 font-mono-num text-lg font-extrabold text-[#b52217]">Lv 1</div>
            </div>
            <div className="pl-3">
              <div className="text-[13px] font-semibold text-[#7c261d]">Rank</div>
              <div className="mt-1 font-mono-num text-lg font-extrabold text-[#b52217]">Shift 1</div>
            </div>
          </div>
        ) : (
          <div className="mt-5 py-3.5 border-y border-[#162a24]/18 grid grid-cols-3 divide-x divide-[#162a24]/18">
            <div className="pr-3">
              <div className="text-[13px] font-semibold text-[#4c665d]">Cleared</div>
              <div className="mt-1 font-mono-num text-lg font-extrabold text-[#24664e]">
                {Math.floor(hud.clearedPercent)}%
              </div>
            </div>
            <div className="px-3">
              <div className="text-[13px] font-semibold text-[#4c665d] flex items-center gap-1">
                <SnowCoinEmblem size={14} />
                Earned
              </div>
              <div className="mt-1 font-mono-num text-lg font-extrabold text-[#b87414]">
                +{hud.shiftCoinsEarned.toLocaleString()}
              </div>
            </div>
            <div className="pl-3">
              <div className="text-[13px] font-semibold text-[#4c665d] flex items-center gap-1">
                {hud.treesFelledShift > 0 && <PineTimberEmblem size={14} />}
                {hud.treesFelledShift > 0 ? 'Pines' : 'Best drift'}
              </div>
              <div className="mt-1 font-mono-num text-lg font-extrabold text-[#c43b2b]">
                {hud.treesFelledShift > 0 ? hud.treesFelledShift : hud.bestShiftCombo}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          {isOverthrown && (
            <>
              <button
                type="button"
                onClick={onStartFresh}
                className="alpine-btn cursor-pointer w-full py-3 rounded-xl bg-[#c43b2b] hover:bg-[#a92f20] text-[#f7f1e3] border-2 border-[#162a24] shadow-[0_3px_0_#162a24] font-display font-bold text-sm"
              >
                Start over from Shift 1
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="ui-pop cursor-pointer w-full py-2 text-[13px] text-[#4b645c] hover:text-[#162a24] font-bold"
              >
                Return to title
              </button>
            </>
          )}

          {isPaused && (
            <>
              <button
                type="button"
                onClick={onResume}
                className="alpine-btn cursor-pointer w-full py-3 rounded-xl bg-[#c43b2b] hover:bg-[#b03223] text-[#f7f1e3] border-2 border-[#162a24] shadow-[0_3px_0_#162a24] font-display font-bold text-sm"
              >
                Resume shift
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="alpine-btn cursor-pointer py-2.5 rounded-xl bg-[#f2b84b] hover:bg-[#e5a835] border-2 border-[#162a24] shadow-[0_2px_0_#162a24] text-[#162a24] text-sm font-bold"
                >
                  Garage shop
                </button>
                <button
                  type="button"
                  onClick={onRetryShift}
                  className="alpine-btn cursor-pointer py-2.5 rounded-xl bg-[#e9dfcb] hover:bg-[#ded2b8] border-2 border-[#162a24] shadow-[0_2px_0_#162a24] text-[#162a24] text-sm font-bold"
                >
                  Restart shift
                </button>
              </div>
              <button
                type="button"
                onClick={onReturnTitle}
                className="ui-pop cursor-pointer w-full py-2 text-[13px] text-[#4b645c] hover:text-[#162a24] font-bold"
              >
                Return to title
              </button>
            </>
          )}

          {isComplete && (
            <>
              <button
                type="button"
                onClick={onNextShift}
                className="alpine-btn cursor-pointer w-full py-3 rounded-xl bg-[#c43b2b] hover:bg-[#b03223] text-[#f7f1e3] border-2 border-[#162a24] shadow-[0_3px_0_#162a24] font-display font-bold text-sm"
              >
                Start Shift {hud.shiftNumber + 1}
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="alpine-btn cursor-pointer py-2.5 rounded-xl bg-[#f2b84b] hover:bg-[#e5a835] border-2 border-[#162a24] shadow-[0_2px_0_#162a24] text-[#162a24] text-sm font-bold"
                >
                  Garage shop
                </button>
                <button
                  type="button"
                  onClick={onKeepClearing}
                  className="alpine-btn cursor-pointer py-2.5 rounded-xl bg-[#24664e] hover:bg-[#1e5742] border-2 border-[#162a24] shadow-[0_2px_0_#162a24] text-[#f7f1e3] text-sm font-bold"
                >
                  Free plow 100%
                </button>
              </div>
            </>
          )}

          {isTimeUp && (
            <>
              <button
                type="button"
                onClick={onOpenShop}
                className="alpine-btn cursor-pointer w-full py-3 rounded-xl bg-[#f2b84b] hover:bg-[#e5a835] border-2 border-[#162a24] shadow-[0_3px_0_#162a24] text-[#162a24] font-display font-bold text-sm"
              >
                Upgrade at garage shop
              </button>
              <button
                type="button"
                onClick={onRetryShift}
                className="alpine-btn cursor-pointer w-full py-2.5 rounded-xl bg-[#c43b2b] hover:bg-[#b03223] text-[#f7f1e3] border-2 border-[#162a24] shadow-[0_3px_0_#162a24] font-display font-bold text-sm"
              >
                Retry Shift {hud.shiftNumber}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="ui-pop cursor-pointer w-full py-2 text-[13px] text-[#4b645c] hover:text-[#162a24] font-bold"
              >
                Return to title
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
