import React, { useState } from 'react';
import { ActiveShiftSnapshot, PersistedSave } from '../game/types';
import {
  PineTimberEmblem,
  SnowCoinEmblem,
  SoundEmblem,
  TimberlineCrestEmblem,
} from './AlpineEmblems';

interface TitleOverlayProps {
  save: PersistedSave;
  activeShift: ActiveShiftSnapshot | null;
  onStartShift: (shiftNumber: number) => void;
  onResumeShift: () => void;
  onResetSave: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  save,
  activeShift,
  onStartShift,
  onResumeShift,
  onResetSave,
  onToggleMute,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const hasProgress =
    Boolean(activeShift) ||
    save.highestShift > 1 ||
    save.coins > 0 ||
    save.treesFelled > 0 ||
    save.totalSnowCleared > 0;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 md:p-9">
      {/* Top row: Handcrafted Swiss Alpine Plaque + Sound Control */}
      <div className="flex items-start justify-between gap-6">
        <div className="alpine-sign pointer-events-auto rounded-2xl p-6 md:p-7 max-w-[440px] relative">
          {/* Corner brass rivets */}
          <span
            className="absolute top-3 left-3 w-2 h-2 rounded-full bg-[#d49a3a] border border-[#162a24]"
            aria-hidden="true"
          />
          <span
            className="absolute top-3 right-3 w-2 h-2 rounded-full bg-[#d49a3a] border border-[#162a24]"
            aria-hidden="true"
          />
          <span
            className="absolute bottom-3 left-3 w-2 h-2 rounded-full bg-[#d49a3a] border border-[#162a24]"
            aria-hidden="true"
          />
          <span
            className="absolute bottom-3 right-3 w-2 h-2 rounded-full bg-[#d49a3a] border border-[#162a24]"
            aria-hidden="true"
          />

          {/* Direct H1 heading (zero pre-heading eyebrow kicker) */}
          <div className="flex items-center gap-4">
            <TimberlineCrestEmblem size={64} />
            <div>
              <h1 className="font-display text-3xl md:text-[40px] font-extrabold tracking-[-0.03em] text-[#162a24] leading-[0.98] text-balance">
                Timberline Plow
              </h1>
            </div>
          </div>

          <div className="my-4 h-px bg-[#162a24]/15" />

          <p className="text-sm leading-relaxed text-[#2c443c]">
            Plow the 380m alpine valley, earn live Snow Coins for 10-level upgrades, and honk to clear crowds before villagers revolt.
          </p>

          {/* Primary Stamped Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {activeShift ? (
              <>
                <button
                  type="button"
                  onClick={onResumeShift}
                  className="alpine-btn cursor-pointer px-5 py-3 rounded-xl bg-[#c43b2b] hover:bg-[#b13223] text-[#f7f1e3] border-2 border-[#162a24] shadow-[0_3px_0_#162a24] font-display font-bold text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c43b2b] whitespace-nowrap shrink-0"
                >
                  Resume Shift {activeShift.shiftNumber} ({Math.floor(activeShift.clearedPercent)}%)
                </button>
                <button
                  type="button"
                  onClick={() => onStartShift(save.highestShift)}
                  className="ui-pop cursor-pointer px-2 py-1 text-sm font-bold text-[#355047] hover:text-[#162a24] underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  New Shift {save.highestShift}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onStartShift(save.highestShift)}
                  className="alpine-btn cursor-pointer px-5 py-3 rounded-xl bg-[#c43b2b] hover:bg-[#b13223] text-[#f7f1e3] border-2 border-[#162a24] shadow-[0_3px_0_#162a24] font-display font-bold text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c43b2b] whitespace-nowrap shrink-0"
                >
                  {save.highestShift > 1 ? `Start Shift ${save.highestShift}` : 'Start Morning Shift'}
                </button>

                {save.highestShift > 1 && (
                  <button
                    type="button"
                    onClick={() => onStartShift(1)}
                    className="ui-pop cursor-pointer px-2 py-1 text-sm font-bold text-[#355047] hover:text-[#162a24] underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Replay Shift 1
                  </button>
                )}
              </>
            )}
          </div>

          {/* Clean typographic ledger & inline reset save control */}
          {hasProgress && (
            <div className="mt-4 pt-3 border-t border-[#162a24]/14 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#355047] font-mono-num">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#9c3024]">
                  <SnowCoinEmblem size={16} />
                  {save.coins.toLocaleString()} SC
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold">Shift {save.highestShift}</span>
                {save.treesFelled > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <PineTimberEmblem size={15} />
                      {save.treesFelled} pines
                    </span>
                  </>
                )}
                {save.minigamesWon > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{save.minigamesWon} favors</span>
                  </>
                )}
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetSave();
                    }}
                    className="cursor-pointer text-xs font-extrabold text-[#c43b2b] hover:underline"
                  >
                    Confirm reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="cursor-pointer text-xs font-bold text-[#4c665d] hover:text-[#162a24]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="cursor-pointer text-xs font-bold text-[#5a736a] hover:text-[#9c3024] underline underline-offset-2"
                >
                  Reset save
                </button>
              )}
            </div>
          )}
        </div>

        {/* Enamel Sound Toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
          className="alpine-sign alpine-btn pointer-events-auto cursor-pointer flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-[13px] font-bold whitespace-nowrap shrink-0"
        >
          <SoundEmblem muted={save.muted} size={18} />
          <span>{save.muted ? 'Sound off' : 'Sound on'}</span>
        </button>
      </div>

      {/* Bottom single flat control bar (>= 13px above the fold) */}
      <div className="flex items-center justify-center">
        <div className="alpine-sign-dark px-4 py-2 rounded-xl text-[13px] tracking-normal whitespace-nowrap">
          <span className="font-bold text-[#f2c96b]">WASD</span> Drive
          <span className="mx-2 text-[#d49a3a]">·</span>
          <span className="font-bold text-[#f2c96b]">Space</span> Drift
          <span className="mx-2 text-[#d49a3a]">·</span>
          <span className="font-bold text-[#f2c96b]">Shift</span> Nitro
          <span className="mx-2 text-[#d49a3a]">·</span>
          <span className="font-bold text-[#f2c96b]">H</span> Airhorn
          <span className="mx-2 text-[#d49a3a]">·</span>
          <span className="font-bold text-[#f2c96b]">B</span> Garage
          <span className="mx-2 text-[#d49a3a]">·</span>
          <span className="font-bold text-[#f2c96b]">Esc</span> Pause
        </div>
      </div>
    </div>
  );
};
