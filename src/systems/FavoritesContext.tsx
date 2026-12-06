import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'gamehub.favorites.v1';

type FavoritesContextType = {
  favorites: string[];
  isFavorite: (gameId: string) => boolean;
  toggleFavorite: (gameId: string) => void;
};

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

async function readStored(): Promise<string[]> {
  try {
    const mod = require('@react-native-async-storage/async-storage');
    const AsyncStorage = mod.default ?? mod;
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string') : [];
    }
  } catch {
    // Storage package missing, or this platform cannot use it.
  }
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    try {
      const raw = globalThis.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(id => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function writeStored(ids: string[]): Promise<void> {
  const raw = JSON.stringify(ids);
  try {
    const mod = require('@react-native-async-storage/async-storage');
    const AsyncStorage = mod.default ?? mod;
    await AsyncStorage.setItem(STORAGE_KEY, raw);
    return;
  } catch {
    // Fall through to localStorage on web.
  }
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    try {
      globalThis.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      // Ignore quota or private-mode failures.
    }
  }
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    readStored().then(ids => {
      if (active) {
        setFavorites(ids);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleFavorite = useCallback((gameId: string) => {
    setFavorites(current => {
      const next = current.includes(gameId)
        ? current.filter(id => id !== gameId)
        : [...current, gameId];
      writeStored(next);
      return next;
    });
  }, []);

  const isFavorite = useCallback((gameId: string) => favorites.includes(gameId), [favorites]);

  return (
    <FavoritesContext.Provider value={{ favorites, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextType {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within FavoritesProvider');
  }
  return context;
}
