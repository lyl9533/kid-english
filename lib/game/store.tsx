"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { systemNow, type Now } from "./daily.ts";
import type { Rng } from "./random.ts";
import { gameActions, gameReducer, type GameAction, type GameState } from "./reducer.ts";
import { createSave, createWriter, loadSave, type SaveV3 } from "./save.ts";

type GameContextValue = GameState & {
  dispatch: (action: GameAction) => void;
  actions: ReturnType<typeof gameActions>;
  legacy: boolean;
  storageError: boolean;
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children, now = systemNow, rng = Math.random }: {
  children: ReactNode;
  now?: Now;
  rng?: Rng;
}) {
  const [state, dispatch] = useReducer(gameReducer, now, clock => ({ save: createSave(clock) }));
  const [legacy, setLegacy] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [ready, setReady] = useState(false);
  const clock = useRef(now);
  const previous = useRef<SaveV3 | null>(null);
  const [writer] = useState(() => createWriter(ok => setStorageError(!ok)));
  const actions = useMemo(() => gameActions(dispatch, now, rng), [now, rng]);

  useEffect(() => {
    const data = loadSave(clock.current);
    previous.current = data.save;
    dispatch({ type: "load", save: data.save });
    setLegacy(data.legacy);
    setStorageError(data.storageError);
    setReady(true);
    window.addEventListener("pagehide", writer.flush);
    return () => {
      window.removeEventListener("pagehide", writer.flush);
      writer.flush();
    };
  }, [writer]);

  useEffect(() => {
    if (ready && previous.current !== state.save) {
      previous.current = state.save;
      writer.schedule(state.save);
    }
  }, [ready, state.save, writer]);

  if (!ready) return null;
  return (
    <GameContext.Provider value={{ ...state, dispatch, actions, legacy, storageError }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error("useGame must be called inside GameProvider");
  return game;
}
