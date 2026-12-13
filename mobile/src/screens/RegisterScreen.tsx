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
import { useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRegisterMutation } from '../api/api';
import { Button } from '../components/Button';
import { ScreenHeader } from '../components/ScreenHeader';
import { TextField } from '../components/TextField';
import { strings } from '../i18n/strings';
import { AuthStackParamList } from '../navigation/types';
import { AppDispatch } from '../store';
import { sessionStarted } from '../store/authSlice';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';
import { apiErrorMessage } from '../utils/errors';

const USERNAME_RE = /^[A-Za-z0-9_.]{3,32}$/;

export const RegisterScreen: React.FC = () => {
  const { colors } = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList>>();

  const [username, setUsername] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [register, { isLoading }] = useRegisterMutation();

  const submit = async () => {
    if (!username.trim() || !password || !confirm) {
      setError(strings.auth.errors.emptyFields);
      return;
    }
    if (!USERNAME_RE.test(username.trim())) {
      setError(strings.auth.errors.badUsername);
      return;
    }
    if (password.length < 8) {
      setError(strings.auth.errors.shortPassword);
      return;
    }
    if (password !== confirm) {
      setError(strings.auth.errors.passwordsMismatch);
      return;
    }

    setError(null);
    try {
      const session = await register({
        username: username.trim(),
        password,
        nickname: nickname.trim(),
      }).unwrap();
      dispatch(sessionStarted(session));
    } catch (err) {
      setError(apiErrorMessage(err, strings.auth.errors.network));
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={strings.auth.registerTitle} onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {strings.auth.registerSubtitle}
          </Text>

          <TextField
            label={strings.auth.username}
            hint={strings.auth.usernameHint}
            value={username}
            onChangeText={setUsername}
            placeholder="ivan_petrov"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
          />
          <TextField
            label={strings.auth.nickname}
            hint={strings.auth.nicknameHint}
            value={nickname}
            onChangeText={setNickname}
            placeholder="Иван Петров"
            returnKeyType="next"
          />
          <TextField
            label={strings.auth.password}
            hint={strings.auth.passwordHint}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            returnKeyType="next"
          />
          <TextField
            label={strings.auth.confirmPassword}
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={submit}
          />

          {error ? (
            <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
          ) : null}

          <Button
            title={strings.auth.register}
            onPress={submit}
            loading={isLoading}
          />

          <View style={styles.switchRow}>
            <Text style={[styles.switchText, { color: colors.textMuted }]}>
              {strings.auth.hasAccount}
            </Text>
            <Pressable onPress={() => navigation.goBack()}>
              <Text style={[styles.switchLink, { color: colors.accent }]}>
                {strings.auth.goLogin}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  subtitle: {
    fontSize: fontSize.small + 0.5,
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  error: {
    fontSize: fontSize.small,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.xl,
    gap: 6,
  },
  switchText: { fontSize: fontSize.body },
  switchLink: { fontSize: fontSize.body, fontWeight: '700' },
});
