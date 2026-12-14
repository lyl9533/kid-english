"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { systemNow, type Now } from "./daily.ts";
import type { Rng } from "./random.ts";
import {
  gameActions,
  gameReducer,
  type GameAction,
  type GameState,
} from "./reducer.ts";
import { createSave, createWriter, loadSave, type SaveV3 } from "./save.ts";

import { photoStore } from "../storage/photo";
type GameContextValue = GameState & {
  dispatch: (action: GameAction) => void;
  actions: ReturnType<typeof gameActions>;
  legacy: boolean;
  photoUrl?: string;
  photoError: boolean;
  changePhoto: (blob: Blob | null) => Promise<void>;
  clearData: () => Promise<void>;
  storageError: boolean;
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({
  children,
  now = systemNow,
  rng = Math.random,
}: {
  children: ReactNode;
  now?: Now;
  rng?: Rng;
}) {
  const [state, dispatch] = useReducer(gameReducer, now, (clock) => ({
    save: createSave(clock),
  }));
  const [legacy, setLegacy] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [ready, setReady] = useState(false);
  const [photo, setPhoto] = useState<Blob>();
  const [photoUrl, url] = useState<string>();
  const [photoError, fail] = useState(false);
  const generation = useRef(0);
  const clearing = useRef(false);
  useEffect(() => {
    const token = ++generation.current;
    photoStore()
      .then((blob) => {
        if (token === generation.current) setPhoto(blob);
      })
      .catch(() => fail(true));
    return () => {
      generation.current++;
    };
  }, []);
  useEffect(() => {
    const path = photo ? URL.createObjectURL(photo) : undefined;
    url(path);
    return () => {
      if (path) URL.revokeObjectURL(path);
    };
  }, [photo]);
  async function changePhoto(blob: Blob | null) {
    generation.current++;
    await photoStore(blob);
    fail(false);
    setPhoto(blob ?? undefined);
    actions.updateProfile({ hasPhoto: !!blob });
  }
  async function clearData() {
    generation.current++;
    try {
      await photoStore(null);
    } catch {
      if (
        photo ||
        state.save.profile.hasPhoto ||
        typeof indexedDB !== "undefined"
      )
        throw Error("photo");
    }
    setPhoto(undefined);
    writer.clear();
    clearing.current = true;
    actions.resetAll();
    setLegacy(false);
    setStorageError(false);
  }
  const clock = useRef(now);
  const previous = useRef<SaveV3 | null>(null);
  const [writer] = useState(() => createWriter((ok) => setStorageError(!ok)));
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
      if (clearing.current) clearing.current = false;
      else writer.schedule(state.save);
    }
  }, [ready, state.save, writer]);

  // Render the welcome screen in the static HTML. Remount navigation after loading a local profile.
  return (
    <GameContext.Provider
      key={ready ? "loaded" : "initial"}
      value={{
        ...state,
        dispatch,
        actions,
        legacy,
        storageError,
        photoUrl,
        photoError,
        changePhoto,
        clearData,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error("useGame must be called inside GameProvider");
  return game;
}
