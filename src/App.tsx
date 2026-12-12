/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { PlowGameEngine } from './game/PlowGameEngine';
import {
  ACTIVE_SHIFT_STORAGE_KEY,
  ActiveShiftSnapshot,
  CAREER_STORAGE_KEY,
  clearAllPersistedData,
  createFreshSave,
  GamePhase,
  getUpgradeCost,
  HudSnapshot,
  loadActiveShift,
  loadSave,
  PAINT_CATALOG,
  PaintId,
  PersistedSave,
  persistSave,
  UPGRADE_CATALOG,
  UpgradeId,
} from './game/types';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import { GarageShopModal } from './components/GarageShopModal';
import { ShiftModal } from './components/ShiftModal';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  shiftNumber: 1,
  shiftTitle: 'Alpenglow Morning',
  clearedPercent: 0,
  targetPercent: 36,
  timeRemaining: 185,
  coins: 0,
  shiftCoinsEarned: 0,
  recentCoinGain: null,
  treesFelledShift: 0,
  speedKmh: 0,
  boostCharge: 100,
  isBoosting: false,
  isDrifting: false,
  driftAngleDeg: 0,
  driftChargeRatio: 0,
  comboPoints: 0,
  comboMultiplier: 1,
  driftBonusPreview: 0,
  comboTimerRatio: 0,
  bestShiftCombo: 0,
  nearGarage: true,
  districtId: 'garage',
  districtName: 'Timberline Garage',
  truckX: 54,
  truckZ: 0,
  truckYaw: -Math.PI / 2,
  riotActive: false,
  angryMobCount: 0,
  overthrowProgress: 0,
  riotCalmTimer: 0,
  hornCooldownRatio: 0,
  angryMobPositions: [],
  activeMinigame: null,
  lastCallout: null,
  perfectBonusAwarded: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PlowGameEngine | null>(null);

  const [save, setSave] = useState<PersistedSave>(() => loadSave());
  const saveRef = useRef<PersistedSave>(save);
  saveRef.current = save;

  const [activeShift, setActiveShift] = useState<ActiveShiftSnapshot | null>(() =>
    loadActiveShift(),
  );
  const activeShiftRef = useRef<ActiveShiftSnapshot | null>(activeShift);
  activeShiftRef.current = activeShift;

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    coins: save.coins,
  }));
  const hudPhaseRef = useRef<GamePhase>('title');
  const phaseBeforeShopRef = useRef<GamePhase>('playing');

  const updateSave = useCallback((updater: (prev: PersistedSave) => PersistedSave) => {
    const next = updater(saveRef.current);
    saveRef.current = next;
    persistSave(next);
    setSave(next);
  }, []);

  const handleStartShift = useCallback((shiftNumber: number) => {
    engineRef.current?.audio.playUiClick();
    engineRef.current?.startShift(shiftNumber);
  }, []);

  const handleResumeShift = useCallback(() => {
    const snap = activeShiftRef.current;
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.playUiClick();
    if (!snap) {
      engine.startShift(saveRef.current.highestShift);
      return;
    }
    const ok = engine.resumeSavedShift(snap);
    if (!ok) {
      setActiveShift(null);
      engine.startShift(snap.shiftNumber);
    }
  }, []);

  const handleResetSave = useCallback(() => {
    const engine = engineRef.current;
    engine?.audio.playUiClick();
    engine?.clearSavedShiftSnapshot();
    const fresh = clearAllPersistedData(saveRef.current.muted);
    saveRef.current = fresh;
    activeShiftRef.current = null;
    setSave(fresh);
    setActiveShift(null);
    engine?.syncPlayerState(fresh.upgrades, fresh.paint, fresh.coins);
  }, []);

  const handleHonkHorn = useCallback(() => {
    engineRef.current?.honkHorn();
  }, []);

  const handleOpenShop = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.unlock();
    engine.audio.playUiClick();
    const cur = hudPhaseRef.current;
    if (cur !== 'shop') {
      phaseBeforeShopRef.current = cur === 'title' ? 'playing' : cur;
    }
    engine.setPhase('shop');
  }, []);

  const handleCloseShop = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.playUiClick();
    const back = phaseBeforeShopRef.current;
    if (back === 'shiftComplete' || back === 'timeUp') {
      engine.setPhase(back);
    } else {
      engine.setPhase('playing');
    }
  }, []);

  const handleToggleShopShortcut = useCallback(() => {
    const cur = hudPhaseRef.current;
    if (cur === 'shop') {
      handleCloseShop();
    } else if (cur === 'playing') {
      handleOpenShop();
    }
  }, [handleCloseShop, handleOpenShop]);

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.playUiClick();
    const cur = hudPhaseRef.current;
    if (cur === 'playing') {
      engine.setPhase('paused');
    } else if (cur === 'paused') {
      engine.setPhase('playing');
    } else if (cur === 'shop') {
      handleCloseShop();
    }
  }, [handleCloseShop]);

  const handleToggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (engine) engine.audio.unlock();
    updateSave((prev) => {
      const nextMuted = !prev.muted;
      engine?.audio.setMuted(nextMuted);
      if (!nextMuted) engine?.audio.playUiClick();
      return { ...prev, muted: nextMuted };
    });
  }, [updateSave]);

  const handleBuyUpgrade = useCallback(
    (id: UpgradeId) => {
      const cfg = UPGRADE_CATALOG.find((u) => u.id === id);
      if (!cfg) return;
      const current = saveRef.current;
      const lvl = current.upgrades[id];
      if (lvl >= cfg.maxLevel) return;
      const cost = getUpgradeCost(cfg, lvl);
      if (current.coins < cost) return;

      const nextUpgrades = { ...current.upgrades, [id]: lvl + 1 };
      const nextCoins = current.coins - cost;

      updateSave((prev) => ({
        ...prev,
        coins: nextCoins,
        upgrades: nextUpgrades,
      }));
      engineRef.current?.syncPlayerState(nextUpgrades, current.paint, nextCoins);
      engineRef.current?.audio.playUpgradeBuy();
    },
    [updateSave],
  );

  const handleSelectOrBuyPaint = useCallback(
    (id: PaintId) => {
      const opt = PAINT_CATALOG.find((p) => p.id === id);
      if (!opt) return;
      const current = saveRef.current;
      const owned = current.ownedPaints.includes(id);

      if (owned) {
        updateSave((prev) => ({ ...prev, paint: id }));
        engineRef.current?.syncPlayerState(current.upgrades, id, current.coins);
        engineRef.current?.audio.playUiClick();
        return;
      }

      if (current.coins < opt.cost) return;
      const nextCoins = current.coins - opt.cost;
      const nextOwned = [...current.ownedPaints, id];
      updateSave((prev) => ({
        ...prev,
        coins: nextCoins,
        paint: id,
        ownedPaints: nextOwned,
      }));
      engineRef.current?.syncPlayerState(current.upgrades, id, nextCoins);
      engineRef.current?.audio.playUpgradeBuy();
    },
    [updateSave],
  );

  const handleKeepClearing = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    engineRef.current?.enableKeepClearing();
  }, []);

  const handleReturnTitle = useCallback(() => {
    engineRef.current?.audio.playUiClick();
    engineRef.current?.setPhase('title');
  }, []);

  const callbackRefs = useRef({
    handleToggleShopShortcut,
    handleTogglePause,
    handleToggleMute,
    handleStartShift,
    handleResumeShift,
    updateSave,
  });
  callbackRefs.current = {
    handleToggleShopShortcut,
    handleTogglePause,
    handleToggleMute,
    handleStartShift,
    handleResumeShift,
    updateSave,
  };

  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === CAREER_STORAGE_KEY || e.key === null) {
        const reloaded = loadSave();
        saveRef.current = reloaded;
        setSave(reloaded);
        engineRef.current?.syncPlayerState(reloaded.upgrades, reloaded.paint, reloaded.coins);
      }
      if (e.key === ACTIVE_SHIFT_STORAGE_KEY || e.key === null) {
        const reloadedShift = loadActiveShift();
        activeShiftRef.current = reloadedShift;
        setActiveShift(reloadedShift);
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initial = saveRef.current;
    const engine = new PlowGameEngine(
      mount,
      initial.upgrades,
      initial.paint,
      initial.coins,
      initial.muted,
      {
        onHudUpdate: (snapshot) => {
          hudPhaseRef.current = snapshot.phase;
          setHud(snapshot);
        },
        onShiftCoinsBanked: (deltaCoins, bestCombo, clearedCells, minigameWon, treesFelledDelta) => {
          callbackRefs.current.updateSave((prev) => ({
            ...prev,
            coins: prev.coins + deltaCoins,
            bestCombo: Math.max(prev.bestCombo, bestCombo),
            totalSnowCleared: prev.totalSnowCleared + clearedCells,
            minigamesWon: prev.minigamesWon + (minigameWon ? 1 : 0),
            treesFelled: prev.treesFelled + (treesFelledDelta ?? 0),
          }));
        },
        onShiftCompleted: (shiftNumber, bonusCoins) => {
          callbackRefs.current.updateSave((prev) => ({
            ...prev,
            coins: prev.coins + bonusCoins,
            highestShift: Math.max(prev.highestShift, shiftNumber + 1),
          }));
        },
        onOverthrown: () => {
          const wiped = createFreshSave(saveRef.current.muted);
          saveRef.current = wiped;
          activeShiftRef.current = null;
          persistSave(wiped);
          setSave(wiped);
          setActiveShift(null);
          engineRef.current?.syncPlayerState(wiped.upgrades, wiped.paint, wiped.coins);
        },
        onActiveShiftChange: (snapshot) => {
          activeShiftRef.current = snapshot;
          setActiveShift(snapshot);
        },
        onToggleShopShortcut: () => callbackRefs.current.handleToggleShopShortcut(),
        onTogglePauseShortcut: () => callbackRefs.current.handleTogglePause(),
        onToggleMuteShortcut: () => callbackRefs.current.handleToggleMute(),
        onStartFromTitleShortcut: () => {
          if (activeShiftRef.current) {
            callbackRefs.current.handleResumeShift();
          } else {
            callbackRefs.current.handleStartShift(saveRef.current.highestShift);
          }
        },
      },
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#162433]">
      <div
        ref={canvasMountRef}
        className="fixed inset-0 w-full h-full"
        aria-label="Timberline Plow 3D mountain village"
      />

      {hud.phase === 'title' && (
        <TitleOverlay
          save={save}
          activeShift={activeShift}
          onStartShift={handleStartShift}
          onResumeShift={handleResumeShift}
          onResetSave={handleResetSave}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase !== 'title' && (
        <GameHud
          hud={hud}
          muted={save.muted}
          onOpenShop={handleOpenShop}
          onHonkHorn={handleHonkHorn}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase === 'shop' && (
        <GarageShopModal
          save={save}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrBuyPaint={handleSelectOrBuyPaint}
          onClose={handleCloseShop}
        />
      )}

      <ShiftModal
        hud={hud}
        onResume={handleTogglePause}
        onOpenShop={handleOpenShop}
        onNextShift={() => handleStartShift(hud.shiftNumber + 1)}
        onRetryShift={() => handleStartShift(hud.shiftNumber)}
        onStartFresh={() => handleStartShift(1)}
        onKeepClearing={handleKeepClearing}
        onReturnTitle={handleReturnTitle}
      />
    </main>
  );
}
