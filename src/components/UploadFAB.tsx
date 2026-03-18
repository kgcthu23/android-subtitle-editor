import React, { useState, useRef } from 'react';
import { StyleSheet, View, TouchableOpacity, Text, Animated, TouchableWithoutFeedback } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

interface UploadFABProps {
  onLoadVideo: () => void;
  onLoadOriginal: () => void;
  onLoadTranslated: () => void;
}

export const UploadFAB: React.FC<UploadFABProps> = ({ onLoadVideo, onLoadOriginal, onLoadTranslated }) => {
  const [isOpen, setIsOpen] = useState(false);
  const animation = useRef(new Animated.Value(0)).current;

  const toggleMenu = () => {
    const toValue = isOpen ? 0 : 1;
    Animated.spring(animation, {
      toValue,
      friction: 5,
      useNativeDriver: true,
    }).start();
    setIsOpen(!isOpen);
  };

  const rotation = animation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg']
  });

  const getAnimatedStyle = (index: number) => ({
    transform: [
      { scale: animation },
      {
        translateY: animation.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -60 * index]
        })
      }
    ],
    opacity: animation
  });

  return (
    <View style={styles.container} pointerEvents="box-none">
      {isOpen && (
        <TouchableWithoutFeedback onPress={toggleMenu}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
      )}

      {/* Translated Subtitle Action */}
      <Animated.View style={[styles.actionButtonContainer, getAnimatedStyle(3)]}>
        <View style={styles.actionLabel}>
          <Text style={styles.actionLabelText}>Trans SRT</Text>
        </View>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#4CAF50' }]} onPress={() => { toggleMenu(); onLoadTranslated(); }}>
          <MaterialIcons name="translate" size={24} color="#fff" />
        </TouchableOpacity>
      </Animated.View>

      {/* Original Subtitle Action */}
      <Animated.View style={[styles.actionButtonContainer, getAnimatedStyle(2)]}>
        <View style={styles.actionLabel}>
          <Text style={styles.actionLabelText}>Orig SRT</Text>
        </View>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#9C27B0' }]} onPress={() => { toggleMenu(); onLoadOriginal(); }}>
          <MaterialIcons name="subtitles" size={24} color="#fff" />
        </TouchableOpacity>
      </Animated.View>

      {/* Video Action */}
      <Animated.View style={[styles.actionButtonContainer, getAnimatedStyle(1)]}>
        <View style={styles.actionLabel}>
          <Text style={styles.actionLabelText}>Video</Text>
        </View>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#555' }]} onPress={() => { toggleMenu(); onLoadVideo(); }}>
          <MaterialIcons name="video-library" size={24} color="#fff" />
        </TouchableOpacity>
      </Animated.View>

      {/* Main FAB */}
      <TouchableOpacity style={styles.mainFab} onPress={toggleMenu} activeOpacity={0.8}>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <MaterialIcons name="add" size={32} color="#fff" />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 30, // Elevated above bottom content
    right: 20,
    alignItems: 'center',
    zIndex: 1000,
    elevation: 10,
  },
  overlay: {
    position: 'absolute', // Fixed width/height hack for touchable without feedback since absolute fill spans whole screen
    width: 1000,
    height: 1000,
    top: -500,
    right: -500,
    backgroundColor: 'transparent',
  },
  mainFab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  actionButtonContainer: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    right: 5,
  },
  actionButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  actionLabel: {
    backgroundColor: '#1E1E1E',
    borderColor: '#444',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 10,
    elevation: 4,
  },
  actionLabelText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  }
});
