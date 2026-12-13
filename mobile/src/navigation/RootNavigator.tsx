import { NavigationContainer, DefaultTheme, DarkTheme, Theme } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { selectToken } from '../store/authSlice';
import { useTheme } from '../theme/ThemeProvider';
import { AppStack } from './AppStack';
import { AuthStack } from './AuthStack';

export const RootNavigator: React.FC = () => {
  const token = useSelector(selectToken);
  const { colors, isDark } = useTheme();

  const navigationTheme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.bg,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        primary: colors.accent,
        notification: colors.accent,
      },
    };
  }, [colors, isDark]);

  return (
    <NavigationContainer theme={navigationTheme}>
      {token ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
};
