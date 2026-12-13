import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useChangePasswordMutation } from '../api/api';
import { Button } from '../components/Button';
import { ScreenHeader } from '../components/ScreenHeader';
import { TextField } from '../components/TextField';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { AppDispatch } from '../store';
import { selectCurrentUser, sessionStarted } from '../store/authSlice';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';
import { apiErrorMessage } from '../utils/errors';

type Props = NativeStackScreenProps<AppStackParamList, 'ChangePassword'>;

export const ChangePasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector(selectCurrentUser);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [changePassword, { isLoading }] = useChangePasswordMutation();

  const submit = async () => {
    if (!current || !next || !repeat) {
      setError(strings.auth.errors.emptyFields);
      return;
    }
    if (next.length < 8) {
      setError(strings.password.tooShort);
      return;
    }
    if (next !== repeat) {
      setError(strings.password.mismatch);
      return;
    }
    if (next === current) {
      setError(strings.password.sameAsOld);
      return;
    }

    setError(null);
    try {
      const result = await changePassword({
        oldPassword: current,
        newPassword: next,
      }).unwrap();
      if (user) {
        // The backend rotates the token; keep the session alive with it.
        dispatch(sessionStarted({ token: result.token, user }));
      }
      Alert.alert(strings.password.success, undefined, [
        { text: strings.common.done, onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      setError(apiErrorMessage(err, strings.errors.unknown));
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScreenHeader
        title={strings.password.title}
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {strings.password.subtitle}
          </Text>

          <TextField
            label={strings.password.old}
            value={current}
            onChangeText={setCurrent}
            secureTextEntry
            autoCapitalize="none"
          />
          <TextField
            label={strings.password.next}
            value={next}
            onChangeText={setNext}
            secureTextEntry
            autoCapitalize="none"
            hint={strings.auth.passwordHint}
          />
          <TextField
            label={strings.password.repeat}
            value={repeat}
            onChangeText={setRepeat}
            secureTextEntry
            autoCapitalize="none"
          />

          {error ? (
            <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
          ) : null}

          <Button
            title={strings.password.submit}
            onPress={submit}
            loading={isLoading}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: spacing.xl },
  subtitle: {
    fontSize: fontSize.small + 0.5,
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  error: { fontSize: fontSize.small, marginBottom: spacing.md },
});
