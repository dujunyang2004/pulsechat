import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useSelector } from 'react-redux';

import { selectThemeMode } from '../store/settingsSlice';
import { darkPalette, lightPalette, Palette } from './palettes';

type ThemeValue = { colors: Palette; isDark: boolean };

const fallback: ThemeValue = { colors: lightPalette, isDark: false };
const ThemeContext = createContext<ThemeValue>(fallback);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const mode = useSelector(selectThemeMode);

  const value = useMemo<ThemeValue>(() => {
    const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';
    return { colors: isDark ? darkPalette : lightPalette, isDark };
  }, [mode, systemScheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeValue => useContext(ThemeContext);
