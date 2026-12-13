import { NativeStackScreenProps } from '@react-navigation/native-stack';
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

import { useUpdateProfileMutation } from '../api/api';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ScreenHeader } from '../components/ScreenHeader';
import { TextField } from '../components/TextField';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { AppDispatch } from '../store';
import { selectCurrentUser, userUpdated } from '../store/authSlice';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { apiErrorMessage } from '../utils/errors';

type Props = NativeStackScreenProps<AppStackParamList, 'EditProfile'>;

const COLORS = [
  '#4C6FFF',
  '#7C5CFF',
  '#E45C9A',
  '#D96C5F',
  '#F2994A',
  '#2FA98C',
  '#3B9AE1',
  '#C25BD1',
];

const initialsOf = (value: string): string =>
  value
    .split(' ')
    .filter(part => part.length > 0)
    .slice(0, 2)
    .map(part => part.charAt(0))
    .join('')
    .toUpperCase();

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector(selectCurrentUser);

  const [nickname, setNickname] = useState(user?.nickname ?? '');  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarColor, setAvatarColor] = useState(
    user?.avatarColor ?? colors.accent,
  );
  const [error, setError] = useState<string | null>(null);

  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  const save = async () => {
    setError(null);
    try {
      const result = await updateProfile({
        nickname: nickname.trim(),
        bio: bio.trim(),
        avatarColor,
      }).unwrap();
      dispatch(userUpdated(result.user));
      navigation.goBack();
    } catch (err) {
      setError(apiErrorMessage(err, strings.errors.unknown));
    }
  };

  const previewInitials = initialsOf(
    nickname.trim() || user?.name || user?.username || '?',
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScreenHeader
        title={strings.profile.edit}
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
          <View style={styles.preview}>
            <Avatar
              initials={previewInitials || '?'}
              color={avatarColor}
              size={92}
              showPresence={false}
            />
            <Text style={[styles.username, { color: colors.textMuted }]}>
              @{user?.username}
            </Text>
          </View>

          <Text style={[styles.label, { color: colors.textMuted }]}>
            {strings.profile.photo}
          </Text>
          <View style={styles.swatches}>
            {COLORS.map(color => {
              const selected = color === avatarColor;
              return (
                <Pressable
                  key={color}
                  onPress={() => setAvatarColor(color)}
                  accessibilityRole="button"
                  style={[
                    styles.swatch,
                    { backgroundColor: color, borderColor: colors.bg },
                    selected && { borderColor: colors.text, borderWidth: 2.5 },
                  ]}
                />
              );
            })}
          </View>

          <TextField
            label={strings.profile.nickname}
            value={nickname}
            onChangeText={setNickname}
            placeholder="Иван Петров"
            maxLength={40}
          />
          <TextField
            label={strings.profile.bio}
            value={bio}
            onChangeText={setBio}
            placeholder={strings.profile.bioPlaceholder}
            multiline
            maxLength={160}
            hint={`${bio.length}/160`}
          />

          {error ? (
            <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
          ) : null}

          <Button
            title={strings.common.save}
            onPress={save}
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
  preview: { alignItems: 'center', marginBottom: spacing.xxl },
  username: { marginTop: spacing.md, fontSize: fontSize.body },
  label: {
    fontSize: fontSize.small,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 2,
  },
  error: { fontSize: fontSize.small, marginBottom: spacing.md },
});
