import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type IconProps = { color: string; size?: number };

/** Chat bubble outline used in the tab bar and empty states. */
export const ChatsIcon: React.FC<IconProps> = ({ color, size = 22 }) => (
  <View style={{ width: size, height: size }}>
    <View
      style={{
        position: 'absolute',
        left: 1,
        top: 2,
        width: size - 2,
        height: size - 7,
        borderRadius: 6,
        borderWidth: 1.8,
        borderColor: color,
      }}
    />
    <View
      style={{
        position: 'absolute',
        left: 6,
        top: size - 6,
        width: 0,
        height: 0,
        borderLeftWidth: 5,
        borderTopWidth: 5,
        borderLeftColor: color,
        borderTopColor: 'transparent',
        transform: [{ rotate: '-15deg' }],
      }}
    />
  </View>
);

export const ContactsIcon: React.FC<IconProps> = ({ color, size = 22 }) => (
  <View style={{ width: size, height: size, alignItems: 'center' }}>
    <View
      style={{
        width: size * 0.4,
        height: size * 0.4,
        borderRadius: size * 0.2,
        borderWidth: 1.8,
        borderColor: color,
        marginBottom: 2,
      }}
    />
    <View
      style={{
        width: size * 0.78,
        height: size * 0.4,
        borderTopLeftRadius: size * 0.4,
        borderTopRightRadius: size * 0.4,
        borderWidth: 1.8,
        borderBottomWidth: 0,
        borderColor: color,
      }}
    />
  </View>
);

export const SettingsIcon: React.FC<IconProps> = ({ color, size = 22 }) => {
  const knobs = [0.32, 0.68, 0.45];
  return (
    <View style={{ width: size, height: size, justifyContent: 'space-evenly' }}>
      {knobs.map((left, index) => (
        <View
          key={index}
          style={{ width: size, height: 6, justifyContent: 'center' }}
        >
          <View
            style={{ height: 1.8, borderRadius: 1, backgroundColor: color }}
          />
          <View
            style={{
              position: 'absolute',
              left: size * left - 3,
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: color,
            }}
          />
        </View>
      ))}
    </View>
  );
};

export const SearchIcon: React.FC<IconProps> = ({ color, size = 18 }) => (
  <View style={{ width: size, height: size }}>
    <View
      style={{
        position: 'absolute',
        left: 1,
        top: 1,
        width: size * 0.62,
        height: size * 0.62,
        borderRadius: size * 0.31,
        borderWidth: 1.8,
        borderColor: color,
      }}
    />
    <View
      style={{
        position: 'absolute',
        right: 2,
        bottom: 2,
        width: size * 0.38,
        height: 1.8,
        borderRadius: 1,
        backgroundColor: color,
        transform: [{ rotate: '45deg' }],
      }}
    />
  </View>
);

/** Paper plane used by the send button. */
export const SendIcon: React.FC<IconProps> = ({ color, size = 18 }) => (
  <Text
    allowFontScaling={false}
    style={[styles.send, { color, fontSize: size }]}
  >
    ➤
  </Text>
);

const styles = StyleSheet.create({
  send: {
    lineHeight: 22,
  },
});
