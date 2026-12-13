import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLoginMutation } from '../api/api';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { strings } from '../i18n/strings';
import { AuthStackParamList } from '../navigation/types';
import { AppDispatch } from '../store';
import { sessionStarted } from '../store/authSlice';
import { apiUrlChanged, selectApiUrl } from '../store/settingsSlice';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { apiErrorMessage } from '../utils/errors';
import { normalizeApiUrl } from '../utils/url';

export const LoginScreen: React.FC = () => {
  const { colors } = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const apiUrl = useSelector(selectApiUrl);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showServer, setShowServer] = useState(false);
  const [serverDraft, setServerDraft] = useState(apiUrl);

  const [login, { isLoading }] = useLoginMutation();

  const submit = async () => {
    if (!username.trim() || !password) {
      setError(strings.auth.errors.emptyFields);
      return;
    }
    setError(null);
    try {
      const session = await login({
        username: username.trim(),
        password,
      }).unwrap();
      dispatch(sessionStarted(session));
    } catch (err) {
      setError(apiErrorMessage(err, strings.auth.errors.network));
    }
  };

  const saveServer = () => {
    const next = normalizeApiUrl(serverDraft);
    if (!next) {
      return;
    }
    dispatch(apiUrlChanged(next));
    setServerDraft(next);
    setShowServer(false);
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <View style={[styles.mark, { backgroundColor: colors.accent }]}>
              <Text
                allowFontScaling={false}
                style={[styles.markText, { color: colors.onAccent }]}
              >
                П
              </Text>
            </View>
            <Text style={[styles.brand, { color: colors.text }]}>
              {strings.appName}
            </Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>
              {strings.tagline}
            </Text>
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            {strings.auth.loginTitle}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {strings.auth.loginSubtitle}
          </Text>

          <View style={styles.form}>
            <TextField
              label={strings.auth.username}
              value={username}
              onChangeText={setUsername}
              placeholder="anna"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              returnKeyType="next"
            />
            <TextField
              label={strings.auth.password}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />

            {error ? (
              <Text style={[styles.error, { color: colors.danger }]}>
                {error}
              </Text>
            ) : null}

            <Button
              title={strings.auth.login}
              onPress={submit}
              loading={isLoading}
            />

            <Text style={[styles.demo, { color: colors.textFaint }]}>
              {strings.auth.demoLogin}
            </Text>

            <View style={styles.switchRow}>
              <Text style={[styles.switchText, { color: colors.textMuted }]}>
                {strings.auth.noAccount}
              </Text>
              <Pressable onPress={() => navigation.navigate('Register')}>
                <Text style={[styles.switchLink, { color: colors.accent }]}>
                  {strings.auth.goRegister}
                </Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={() => setShowServer(value => !value)}
            style={styles.serverToggle}
          >
            <Text style={[styles.serverToggleText, { color: colors.textFaint }]}>
              {showServer ? '− ' : '+ '}
              {strings.auth.server}
            </Text>
          </Pressable>

          {showServer ? (
            <View
              style={[
                styles.serverCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TextField
                label={strings.auth.server}
                hint={strings.auth.serverHint}
                value={serverDraft}
                onChangeText={setServerDraft}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <Button
                title={strings.common.save}
                variant="secondary"
                onPress={saveServer}
                compact
              />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  hero: { alignItems: 'center', marginBottom: spacing.xxl },
  mark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  markText: { fontSize: 32, fontWeight: '800' },
  brand: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  tagline: { fontSize: fontSize.small, marginTop: 4 },
  title: { fontSize: fontSize.h2, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: fontSize.small + 0.5, marginTop: 4, marginBottom: spacing.xl },
  form: {},
  error: {
    fontSize: fontSize.small,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  demo: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
    gap: 6,
  },
  switchText: { fontSize: fontSize.body },
  switchLink: { fontSize: fontSize.body, fontWeight: '700' },
  serverToggle: { alignSelf: 'center', marginTop: spacing.xl, padding: spacing.sm },
  serverToggleText: { fontSize: fontSize.small, fontWeight: '600' },
  serverCard: {
    marginTop: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
