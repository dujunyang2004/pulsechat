import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

type AvatarProps = {
  initials: string;
  color: string;
  size?: number;
  online?: boolean;
  ringColor?: string;
  showPresence?: boolean;
};

/**
 * Initials avatar: a coloured disc, optional presence dot with a ring that
 * matches the surrounding surface so the dot reads as "cut out".
 */
export const Avatar: React.FC<AvatarProps> = ({
  initials,
  color,
  size = 48,
  online,
  ringColor,
  showPresence = true,
}) => {
  const { colors } = useTheme();
  const dotSize = Math.max(10, Math.min(22, Math.round(size * 0.24)));
  // The ring must match whatever is behind the avatar (page background by
  // default, card surface when the avatar sits on a card).
  const ring = ringColor ?? colors.bg;

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.disc,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
        ]}
      >
        <Text
          allowFontScaling={false}
          style={[styles.initials, { fontSize: Math.round(size * 0.36) }]}
        >
          {initials}
        </Text>
      </View>

      {showPresence && online !== undefined ? (
        <View
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: online ? colors.success : colors.textFaint,
              borderColor: ring,
            },
          ]}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    borderWidth: 2.5,
  },
});
