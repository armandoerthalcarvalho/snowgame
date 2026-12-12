import React from 'react';
import { HudSnapshot } from '../game/types';
import {
  GARAGE_PAD,
  GRAND_THEATER,
  INNER_LOOP_OFFSET,
  MID_LOOP_OFFSET,
  OUTER_LOOP_OFFSET,
  PLAYABLE_HALF,
  SKATING_POND,
  WINTER_MARKET_CENTER,
} from '../game/townLayout';
import {
  DistrictEmblem,
  DriftSparkEmblem,
  FavorEmblem,
  GarageEmblem,
  HornEmblem,
  MobUprisingEmblem,
  PauseEmblem,
  PineTimberEmblem,
  SnowCoinEmblem,
  SoundEmblem,
} from './AlpineEmblems';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onOpenShop: () => void;
  onHonkHorn: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function coinSourceLabel(source: NonNullable<HudSnapshot['recentCoinGain']>['source']): string {
  switch (source) {
    case 'star':
      return 'Star';
    case 'drift':
      return 'Drift';
    case 'timber':
      return 'Timber';
    case 'favor':
      return 'Favor';
    case 'bonus':
      return 'Drift bonus';
    default:
      return '';
  }
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onOpenShop,
  onHonkHorn,
  onTogglePause,
  onToggleMute,
}) => {
  const clearPct = Math.min(100, Math.floor(hud.clearedPercent));
  const progressRatio = Math.min(100, (hud.clearedPercent / Math.max(1, hud.targetPercent)) * 100);
  const lowTime = hud.timeRemaining <= 22 && hud.phase === 'playing';
  const hornReady = hud.hornCooldownRatio <= 0.01;

  // 3-ring minimap coordinate helper (maps -190..+190m to 6..114 inside 120×120 viewBox)
  const toMap = (v: number) => 60 + (v / PLAYABLE_HALF) * 54;
  const innerHalf = (INNER_LOOP_OFFSET / PLAYABLE_HALF) * 54;
  const midHalf = (MID_LOOP_OFFSET / PLAYABLE_HALF) * 54;
  const outerHalf = (OUTER_LOOP_OFFSET / PLAYABLE_HALF) * 54;
  const playerMapX = toMap(hud.truckX);
  const playerMapZ = toMap(hud.truckZ);
  const playerArrowDeg = 180 - (hud.truckYaw * 180) / Math.PI;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3.5 md:p-5">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Shift Progress & Active District */}
        <div className="alpine-sign rounded-2xl px-4 py-3 min-w-[252px] md:min-w-[280px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <DistrictEmblem district={hud.districtId} size={22} />
              <div className="min-w-0">
                <div className="text-[13px] font-extrabold text-[#162a24] truncate leading-tight">
                  {hud.districtName}
                </div>
                <div className="text-xs font-semibold text-[#566f66] truncate">
                  Shift {hud.shiftNumber} · {hud.shiftTitle}
                </div>
              </div>
            </div>

            <div
              className={`font-mono-num text-base font-extrabold px-2 py-0.5 rounded-lg shrink-0 ${
                lowTime ? 'bg-[#c43b2b] text-[#f7f1e3]' : 'bg-[#efe7d3] text-[#162a24]'
              }`}
            >
              {formatClock(hud.timeRemaining)}
            </div>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between text-xs font-mono-num">
            <span className="font-extrabold text-[#162a24]">
              {clearPct}%{' '}
              <span className="font-semibold text-[#4c665d]">cleared</span>
            </span>
            <span className="font-bold text-[#9c3024]">Goal {hud.targetPercent}%</span>
          </div>

          <div className="mt-1.5 h-2.5 w-full rounded-full bg-[#e3d7be] border border-[#162a24]/30 overflow-hidden">
            <div
              className="h-full bg-[#24664e] transition-[width] duration-150 ease-out"
              style={{ width: `${progressRatio}%` }}
            />
          </div>
        </div>

        {/* Top-Center: Mob Uprising Alert, Active Village Favor, or Event Callout */}
        <div className="hidden lg:flex flex-col items-center gap-2 max-w-[390px] w-full">
          {hud.riotActive ? (
            <div className="w-full rounded-2xl bg-[#9e231a] text-[#f7f1e3] border-2 border-[#162a24] shadow-[0_4px_0_#162a24] px-4 py-2.5">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MobUprisingEmblem size={28} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-extrabold leading-tight">
                      Village uprising · {hud.angryMobCount} chasing
                    </div>
                    <div className="text-xs text-[#fde09b] font-semibold">
                      Honk (H) or evade for {Math.ceil(hud.riotCalmTimer)}s. At 100% you lose all.
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-sm font-extrabold text-[#f5c451] shrink-0">
                  {Math.round(hud.overthrowProgress)}%
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full rounded-full bg-[#470f0b] border border-[#f7f1e3]/35 overflow-hidden">
                <div
                  className="h-full bg-[#f5c451] transition-[width] duration-100 ease-out"
                  style={{ width: `${Math.min(100, hud.overthrowProgress)}%` }}
                />
              </div>
            </div>
          ) : hud.activeMinigame ? (
            <div className="alpine-sign-dark rounded-2xl px-4 py-2.5 w-full">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FavorEmblem kind={hud.activeMinigame.kind} size={24} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-extrabold text-[#f7f1e3] truncate leading-tight">
                      {hud.activeMinigame.title}
                    </div>
                    <div className="text-xs font-semibold text-[#f2c96b]">
                      Village favor · +{hud.activeMinigame.rewardCoins} SC
                    </div>
                  </div>
                </div>
                <div className="font-mono-num text-[13px] font-extrabold text-[#7ed6fa] shrink-0">
                  {Math.ceil(hud.activeMinigame.timeRemaining)}s
                </div>
              </div>
              <div className="mt-1 text-xs text-[#d8e3dd]">{hud.activeMinigame.detail}</div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#244038] overflow-hidden">
                <div
                  className="h-full bg-[#f2c96b] transition-[width] duration-150 ease-out"
                  style={{
                    width: `${Math.min(
                      100,
                      (hud.activeMinigame.timeRemaining / Math.max(1, hud.activeMinigame.maxTime)) *
                        100,
                    )}%`,
                  }}
                />
              </div>
            </div>
          ) : null}

          {hud.lastCallout && (
            <div
              key={hud.lastCallout.id}
              className={`coin-pop rounded-xl px-3.5 py-1.5 text-[13px] font-extrabold border-2 border-[#162a24] shadow-[0_3px_0_#162a24] whitespace-nowrap ${
                hud.lastCallout.tone === 'warn'
                  ? 'bg-[#c43b2b] text-[#f7f1e3]'
                  : hud.lastCallout.tone === 'gold'
                  ? 'bg-[#f2b84b] text-[#162a24]'
                  : 'bg-[#f7f1e3] text-[#162a24]'
              }`}
            >
              {hud.lastCallout.text}
            </div>
          )}
        </div>

        {/* Top-Right: Live Snow Coin Treasury + Action Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Live Snow Coin Vault */}
            <div className="alpine-sign rounded-xl px-3.5 py-2 flex items-center gap-2.5 relative">
              <SnowCoinEmblem size={24} />
              <div className="leading-tight">
                <div className="font-mono-num text-base font-extrabold text-[#162a24]">
                  {hud.coins.toLocaleString()}
                </div>
                <div className="text-xs font-semibold text-[#6e5220]">Snow Coins</div>
              </div>

              {hud.treesFelledShift > 0 && (
                <div className="pl-2.5 ml-0.5 border-l border-[#162a24]/18 flex items-center gap-1 font-mono-num text-[13px] font-extrabold text-[#24664e]">
                  <PineTimberEmblem size={16} />
                  <span>{hud.treesFelledShift}</span>
                </div>
              )}

              {/* Live Instant Pickup Ticker Pop */}
              {hud.recentCoinGain && hud.recentCoinGain.amount > 0 && (
                <div
                  key={hud.recentCoinGain.id}
                  className="coin-pop absolute -bottom-8 right-0 rounded-lg bg-[#162a24] text-[#f5c451] border border-[#d49a3a] px-2.5 py-0.5 font-mono-num text-xs font-extrabold shadow-md whitespace-nowrap pointer-events-none"
                >
                  +{hud.recentCoinGain.amount} SC
                  {coinSourceLabel(hud.recentCoinGain.source)
                    ? ` · ${coinSourceLabel(hud.recentCoinGain.source)}`
                    : ''}
                </div>
              )}
            </div>

            {/* Airhorn Button */}
            <button
              type="button"
              onClick={onHonkHorn}
              disabled={!hornReady}
              title="Alpine Brass Airhorn (H)"
              className={`alpine-btn cursor-pointer rounded-xl px-3 py-2 border-2 border-[#162a24] shadow-[0_3px_0_#162a24] flex items-center gap-1.5 text-[13px] font-extrabold whitespace-nowrap ${
                hud.riotActive && hornReady
                  ? 'bg-[#c43b2b] hover:bg-[#ad3021] text-[#f7f1e3]'
                  : hornReady
                  ? 'bg-[#f7f1e3] hover:bg-[#efe6d2] text-[#162a24]'
                  : 'bg-[#d8cfc0] text-[#6d7a74] cursor-not-allowed'
              }`}
            >
              <HornEmblem size={19} />
              <span className="hidden sm:inline">Horn (H)</span>
            </button>

            {/* Garage Shop Button */}
            <button
              type="button"
              onClick={onOpenShop}
              title="Timberline Garage Shop (B)"
              className={`alpine-btn cursor-pointer rounded-xl px-3 py-2 border-2 border-[#162a24] shadow-[0_3px_0_#162a24] flex items-center gap-1.5 text-[13px] font-extrabold whitespace-nowrap ${
                hud.nearGarage
                  ? 'bg-[#f2b84b] hover:bg-[#e5a835] text-[#162a24]'
                  : 'bg-[#f7f1e3] hover:bg-[#efe6d2] text-[#162a24]'
              }`}
            >
              <GarageEmblem size={19} />
              <span className="hidden sm:inline">Garage (B)</span>
            </button>

            {/* Audio Toggle */}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="alpine-sign alpine-btn cursor-pointer p-2 rounded-xl"
            >
              <SoundEmblem muted={muted} size={18} />
            </button>

            {/* Pause Toggle */}
            <button
              type="button"
              onClick={onTogglePause}
              aria-label="Pause shift"
              className="alpine-sign alpine-btn cursor-pointer p-2 rounded-xl"
            >
              <PauseEmblem size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Active Drift Combo Bonus Gauge + Mobile Riot */}
        <div className="flex flex-col items-start gap-2 max-w-[310px]">
          {hud.riotActive && (
            <div className="lg:hidden rounded-xl bg-[#9e231a] text-[#f7f1e3] border-2 border-[#162a24] px-3 py-2 text-[13px] font-extrabold shadow-[0_3px_0_#162a24]">
              Uprising {Math.round(hud.overthrowProgress)}% · Honk (H) &amp; escape
            </div>
          )}

          {hud.comboPoints > 0 ? (
            <div className="alpine-sign-dark rounded-2xl px-4 py-3 min-w-[236px]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <DriftSparkEmblem size={20} />
                  <span className="text-xs font-extrabold text-[#7ed6fa]">
                    {hud.isDrifting ? `Drift ${hud.driftAngleDeg}°` : 'Chain bonus'}
                  </span>
                </div>
                <span className="font-mono-num text-lg font-extrabold text-[#f5c451]">
                  ×{hud.comboMultiplier.toFixed(1)}
                </span>
              </div>

              <div className="mt-1 flex items-baseline justify-between gap-2 font-mono-num">
                <span className="text-xs text-[#c7d6d0]">Extra bank bonus</span>
                <span className="text-sm font-extrabold text-[#f7f1e3]">
                  +{hud.driftBonusPreview.toLocaleString()} SC
                </span>
              </div>

              <div className="mt-2 h-2 w-full rounded-full bg-[#244038] overflow-hidden">
                <div
                  className="h-full bg-[#f5c451] transition-[width] duration-75 ease-out"
                  style={{ width: `${Math.min(100, hud.comboTimerRatio * 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="hidden md:flex alpine-sign-dark rounded-xl px-3.5 py-2 text-xs text-[#d5e0db] items-center gap-2">
              <span className="font-bold text-[#f2c96b]">WASD</span> Drive
              <span className="text-[#d49a3a]">·</span>
              <span className="font-bold text-[#f2c96b]">Space</span> Drift
              <span className="text-[#d49a3a]">·</span>
              <span className="font-bold text-[#f2c96b]">Shift</span> Nitro
              <span className="text-[#d49a3a]">·</span>
              <span className="font-bold text-[#f2c96b]">H</span> Horn
            </div>
          )}
        </div>

        {/* Bottom-Right: Speedometer + Nitro Gauge + 3-Ring Swiss Alpine Minimap */}
        <div className="flex items-end gap-2.5">
          {/* Enamel Speed & Nitro Gauge */}
          <div className="alpine-sign rounded-2xl px-3.5 py-2.5 w-[138px]">
            <div className="flex items-baseline justify-between">
              <span className="font-mono-num text-2xl font-extrabold text-[#162a24] leading-none">
                {hud.speedKmh}
              </span>
              <span className="text-xs font-bold text-[#546e65]">km/h</span>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs font-bold">
              <span className={hud.isBoosting ? 'text-[#c43b2b]' : 'text-[#265e94]'}>
                {hud.isBoosting ? 'Nitro on' : 'Nitro'}
              </span>
              <span className="font-mono-num text-[#162a24]">{Math.round(hud.boostCharge)}%</span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-[#e3d7be] border border-[#162a24]/30 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ease-out ${
                  hud.isBoosting ? 'bg-[#c43b2b]' : 'bg-[#265e94]'
                }`}
                style={{ width: `${Math.min(100, hud.boostCharge)}%` }}
              />
            </div>

            {hud.driftChargeRatio > 0.08 && (
              <div className="mt-1.5">
                <div className="h-1.5 w-full rounded-full bg-[#e3d7be] overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-75 ease-out ${
                      hud.driftChargeRatio >= 0.72 ? 'bg-[#f2a61d]' : 'bg-[#4ea9d6]'
                    }`}
                    style={{ width: `${Math.min(100, hud.driftChargeRatio * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 120×120 3-Ring Swiss Alpine Valley Minimap */}
          <div className="alpine-sign-dark rounded-2xl p-2 relative">
            <svg
              width="120"
              height="120"
              viewBox="0 0 120 120"
              className="block rounded-xl bg-[#1a332b]"
              aria-label="Timberline 380m valley minimap"
            >
              <rect
                x="2"
                y="2"
                width="116"
                height="116"
                rx="8"
                fill="#173028"
                stroke="#d49a3a"
                strokeWidth="1"
                strokeOpacity="0.45"
              />

              {/* Concentric 3-ring road network */}
              <rect
                x={60 - outerHalf}
                y={60 - outerHalf}
                width={outerHalf * 2}
                height={outerHalf * 2}
                rx="2"
                fill="none"
                stroke="#426158"
                strokeWidth="2.4"
              />
              <rect
                x={60 - midHalf}
                y={60 - midHalf}
                width={midHalf * 2}
                height={midHalf * 2}
                rx="2"
                fill="none"
                stroke="#5b7c72"
                strokeWidth="2.8"
              />
              <rect
                x={60 - innerHalf}
                y={60 - innerHalf}
                width={innerHalf * 2}
                height={innerHalf * 2}
                rx="2"
                fill="none"
                stroke="#85a69b"
                strokeWidth="3.2"
              />

              {/* Four Grand Cardinal Boulevards */}
              <line
                x1={60 - outerHalf}
                y1="60"
                x2={60 + outerHalf}
                y2="60"
                stroke="#75948a"
                strokeWidth="2.6"
              />
              <line
                x1="60"
                y1={60 - outerHalf}
                x2="60"
                y2={60 + outerHalf}
                stroke="#75948a"
                strokeWidth="2.6"
              />

              {/* Town Square Hub */}
              <circle cx="60" cy="60" r="5.2" fill="#d9c6a3" stroke="#162a24" strokeWidth="1" />
              <circle cx="60" cy="60" r="1.7" fill="#24664e" />

              {/* Central Alpine Park Pond (NW) */}
              <ellipse
                cx={toMap(SKATING_POND.x)}
                cy={toMap(SKATING_POND.z)}
                rx="4.2"
                ry="3.1"
                fill="#7ed6fa"
                stroke="#162a24"
                strokeWidth="0.9"
              />

              {/* Alpine Winter Market (NE) */}
              <rect
                x={toMap(WINTER_MARKET_CENTER.x) - 4.2}
                y={toMap(WINTER_MARKET_CENTER.z) - 3.6}
                width="8.4"
                height="7.2"
                rx="1.5"
                fill="#f2b84b"
                stroke="#162a24"
                strokeWidth="0.9"
              />

              {/* Grand Alpine Theater (SW) */}
              <rect
                x={toMap(GRAND_THEATER.x) - 3.6}
                y={toMap(GRAND_THEATER.z) - 4.2}
                width="7.2"
                height="8.4"
                rx="1.5"
                fill="#c43b2b"
                stroke="#f5c451"
                strokeWidth="0.9"
              />

              {/* Timberline Garage Pin (East) */}
              <circle
                cx={toMap(GARAGE_PAD.x)}
                cy={toMap(GARAGE_PAD.z)}
                r="3.2"
                fill="#f5c451"
                stroke="#162a24"
                strokeWidth="1"
              />

              {/* Active Village Favor Target Ring */}
              {hud.activeMinigame && (
                <circle
                  cx={toMap(hud.activeMinigame.targetX)}
                  cy={toMap(hud.activeMinigame.targetZ)}
                  r="4.5"
                  fill="none"
                  stroke="#f5c451"
                  strokeWidth="1.8"
                />
              )}

              {/* Angry Mob Villager Dots */}
              {hud.angryMobPositions.map(([mx, mz], idx) => (
                <circle
                  key={idx}
                  cx={toMap(mx)}
                  cy={toMap(mz)}
                  r="1.9"
                  fill="#ff453a"
                  stroke="#162a24"
                  strokeWidth="0.6"
                />
              ))}

              {/* Player Snowplow Directional Arrow */}
              <g transform={`translate(${playerMapX}, ${playerMapZ}) rotate(${playerArrowDeg})`}>
                <path
                  d="M0 -5.2L3.8 4.2L0 2.2L-3.8 4.2Z"
                  fill="#f7f1e3"
                  stroke="#c43b2b"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </g>
            </svg>

            <div className="mt-1 flex items-center justify-between px-1 text-[11px] font-bold text-[#c8d8d2]">
              <span className="text-[#f2b84b]">Mkt</span>
              <span className="text-[#7ed6fa]">Park</span>
              <span className="text-[#f2786a]">Theater</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
