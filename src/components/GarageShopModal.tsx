import React, { useState } from 'react';
import {
  getUpgradeCost,
  MAX_UPGRADE_LEVEL,
  PAINT_CATALOG,
  PaintId,
  PersistedSave,
  UPGRADE_CATALOG,
  UpgradeCategory,
  UpgradeId,
} from '../game/types';
import { GarageEmblem, SnowCoinEmblem, UpgradeEmblem } from './AlpineEmblems';

interface GarageShopModalProps {
  save: PersistedSave;
  onBuyUpgrade: (id: UpgradeId) => void;
  onSelectOrBuyPaint: (id: PaintId) => void;
  onClose: () => void;
}

type ShopTab = 'all' | UpgradeCategory | 'paint';

export const GarageShopModal: React.FC<GarageShopModalProps> = ({
  save,
  onBuyUpgrade,
  onSelectOrBuyPaint,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>('all');

  const filteredUpgrades =
    tab === 'all'
      ? UPGRADE_CATALOG
      : tab === 'paint'
      ? []
      : UPGRADE_CATALOG.filter((u) => u.category === tab);

  const totalUpgradeLevels = UPGRADE_CATALOG.reduce((acc, u) => acc + save.upgrades[u.id], 0);
  const maxTotalLevels = UPGRADE_CATALOG.length * MAX_UPGRADE_LEVEL;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 md:p-6 bg-[#101e1c]/74">
      <div className="alpine-sign w-full max-w-[920px] max-h-[90vh] rounded-2xl flex flex-col overflow-hidden">
        {/* Header Bar (direct H2, zero eyebrow kicker) */}
        <div className="px-5 py-4 bg-[#162a24] text-[#f7f1e3] border-b-2 border-[#d49a3a] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <GarageEmblem size={34} />
            <div>
              <h2 className="font-display text-xl md:text-2xl font-extrabold leading-tight tracking-[-0.02em]">
                Alpine Plow Garage
              </h2>
              <div className="text-[13px] font-medium text-[#c9d9d3] font-mono-num">
                {totalUpgradeLevels} of {maxTotalLevels} upgrade tiers installed
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#203d34]">
              <SnowCoinEmblem size={22} />
              <span className="font-mono-num text-base font-extrabold text-[#f5c451]">
                {save.coins.toLocaleString()} SC
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="alpine-btn cursor-pointer px-4 py-2 rounded-xl bg-[#c43b2b] hover:bg-[#b03223] text-[#f7f1e3] border-2 border-[#f7f1e3]/25 font-display font-bold text-sm"
            >
              Roll out (B)
            </button>
          </div>
        </div>

        {/* Connected Segmented Tab Control */}
        <div className="px-5 py-3 bg-[#efe7d3] border-b border-[#162a24]/18">
          <div
            role="tablist"
            aria-label="Garage upgrade categories"
            className="inline-flex flex-wrap rounded-xl border-2 border-[#162a24] bg-[#f7f1e3] overflow-hidden divide-x divide-[#162a24]/25"
          >
            {(
              [
                ['all', 'All systems'],
                ['plow', 'Plow & timber'],
                ['chassis', 'Engine & armor'],
                ['utility', 'Town & utility'],
                ['paint', 'Enamel livery'],
              ] as Array<[ShopTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                type="button"
                onClick={() => setTab(id)}
                className={`ui-pop cursor-pointer px-3.5 py-2 text-[13px] font-bold whitespace-nowrap ${
                  tab === id
                    ? 'bg-[#162a24] text-[#f5c451]'
                    : 'bg-transparent hover:bg-[#e7dcc3] text-[#162a24]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content Grid (separated with tint & 1px hairlines, zero decorative chip boxes) */}
        <div className="p-5 overflow-y-auto flex-1">
          {tab !== 'paint' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredUpgrades.map((cfg) => {
                const lvl = save.upgrades[cfg.id];
                const isMax = lvl >= cfg.maxLevel;
                const cost = getUpgradeCost(cfg, lvl);
                const canAfford = !isMax && save.coins >= cost;
                const currentStat = cfg.statLabel(lvl);
                const nextStat = isMax ? null : cfg.statLabel(lvl + 1);

                return (
                  <div
                    key={cfg.id}
                    className={`rounded-xl p-4 flex flex-col justify-between gap-3 border ${
                      isMax
                        ? 'bg-[#e7efe9] border-[#24664e]/45'
                        : 'bg-[#fbf7ee] border-[#162a24]/16'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <UpgradeEmblem id={cfg.id} size={42} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-base font-extrabold text-[#162a24] truncate">
                            {cfg.name}
                          </h3>
                          <span
                            className={`font-mono-num text-[13px] font-extrabold shrink-0 ${
                              isMax ? 'text-[#24664e]' : 'text-[#546e65]'
                            }`}
                          >
                            Lv {lvl}/{cfg.maxLevel}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[13px] text-[#3b574d] leading-snug">
                          {cfg.tagline}
                        </p>
                      </div>
                    </div>

                    {/* 10-Level Segmented Precision Brass Bar */}
                    <div>
                      <div className="flex items-center justify-between text-[13px] font-mono-num mb-1.5">
                        <span className="font-bold text-[#24664e]">
                          {currentStat}
                          {nextStat ? (
                            <span className="text-[#9c3024]"> → {nextStat}</span>
                          ) : (
                            <span className="text-[#24664e]"> · Master tier</span>
                          )}
                        </span>
                      </div>

                      <div
                        className="grid grid-cols-10 gap-1"
                        aria-label={`Level ${lvl} of ${cfg.maxLevel}`}
                      >
                        {Array.from({ length: cfg.maxLevel }).map((_, i) => {
                          const filled = i < lvl;
                          const isNext = i === lvl;
                          return (
                            <div
                              key={i}
                              className={`h-2 rounded-sm border ${
                                filled
                                  ? i >= 7
                                    ? 'bg-[#d49228] border-[#162a24]'
                                    : 'bg-[#24664e] border-[#162a24]'
                                  : isNext
                                  ? 'bg-[#f2d699] border-[#b87414]'
                                  : 'bg-[#e3d7be] border-[#162a24]/20'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Purchase Action */}
                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={() => onBuyUpgrade(cfg.id)}
                      className={`alpine-btn w-full py-2.5 px-3.5 rounded-xl border-2 text-[13px] font-extrabold flex items-center justify-between ${
                        isMax
                          ? 'bg-[#24664e] text-[#f7f1e3] border-[#162a24] cursor-default'
                          : canAfford
                          ? 'cursor-pointer bg-[#f2b84b] hover:bg-[#e5a835] text-[#162a24] border-[#162a24] shadow-[0_2px_0_#162a24]'
                          : 'bg-[#e6decb] text-[#7c8882] border-[#162a24]/25 cursor-not-allowed'
                      }`}
                    >
                      <span>{isMax ? 'Max level reached' : `Upgrade to Level ${lvl + 1}`}</span>
                      {!isMax && (
                        <span className="inline-flex items-center gap-1.5 font-mono-num">
                          <SnowCoinEmblem size={16} />
                          {cost.toLocaleString()} SC
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {PAINT_CATALOG.map((p) => {
                const owned = save.ownedPaints.includes(p.id);
                const selected = save.paint === p.id;
                const canAfford = owned || save.coins >= p.cost;

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onSelectOrBuyPaint(p.id)}
                    className={`alpine-btn text-left rounded-xl p-4 border-2 flex flex-col gap-3 ${
                      selected
                        ? 'bg-[#e7efe9] border-[#24664e] shadow-[0_3px_0_#162a24]'
                        : canAfford
                        ? 'cursor-pointer bg-[#fbf7ee] hover:bg-[#f2ebd9] border-[#162a24]/25'
                        : 'bg-[#e9e1cf] border-[#162a24]/20 opacity-70 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-8 h-8 rounded-lg border-2 border-[#162a24] inline-block"
                          style={{ backgroundColor: p.hex }}
                        />
                        <span
                          className="w-4 h-8 rounded-md border-2 border-[#162a24] inline-block"
                          style={{ backgroundColor: p.accentHex }}
                        />
                      </div>
                      <span className="font-mono-num text-[13px] font-extrabold text-[#162a24]">
                        {selected ? 'Equipped' : owned ? 'Owned' : `${p.cost} SC`}
                      </span>
                    </div>
                    <div>
                      <div className="font-display text-base font-extrabold text-[#162a24]">
                        {p.name}
                      </div>
                      <div className="text-[13px] text-[#4c665d]">
                        {selected
                          ? 'Active alpine enamel finish'
                          : owned
                          ? 'Click to apply finish'
                          : 'Custom municipal enamel coat'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
