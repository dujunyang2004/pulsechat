import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RootNavigator } from './src/navigation/RootNavigator';
import { SplashScreen } from './src/screens/SplashScreen';
import { storage } from './src/storage';
import { store, useAppDispatch, useAppSelector } from './src/store';
import { authHydrated, selectBootstrapped } from './src/store/authSlice';
import { settingsHydrated } from './src/store/settingsSlice';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { ThemeMode, User } from './src/types';

const AppShell: React.FC = () => {
  const dispatch = useAppDispatch();
  const bootstrapped = useAppSelector(selectBootstrapped);
  const { isDark } = useTheme();

  useEffect(() => {
    let alive = true;

    const hydrate = async () => {
      const [token, rawUser, apiUrl, themeMode] = await Promise.all([
        storage.getToken(),
        storage.getUser(),
        storage.getApiUrl(),
        storage.getThemeMode(),
      ]);
      if (!alive) {
        return;
      }

      let user: User | null = null;
      if (rawUser) {
        try {
          user = JSON.parse(rawUser) as User;
        } catch {
          user = null;
        }
      }

      dispatch(
        settingsHydrated({
          apiUrl,
          themeMode: (themeMode as ThemeMode | null) ?? null,
        }),
      );
      dispatch(authHydrated({ token, user }));
    };

    hydrate();
    return () => {
      alive = false;
    };
  }, [dispatch]);

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {bootstrapped ? <RootNavigator /> : <SplashScreen />}
    </>
  );
};

const App: React.FC = () => (
  <Provider store={store}>
    <SafeAreaProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </SafeAreaProvider>
  </Provider>
);

export default App;
