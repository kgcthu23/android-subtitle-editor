import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, KeyboardAvoidingView, Platform, Button, Alert, Text, AppState, BackHandler, TouchableOpacity } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useState, useRef, useEffect, useCallback } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { VideoPlayer } from './src/components/VideoPlayer';
import { SubtitleList } from './src/components/SubtitleList';
import { SubtitleLine } from './src/types';
import { parseSrt, generateSrt } from './src/utils/srtParser';
import { VideoPlayer as ExpoVideoPlayer } from 'expo-video';
import { MaterialIcons } from '@expo/vector-icons';
import { SidebarMenu } from './src/components/SidebarMenu';
import { useStore } from './src/store/useStore';
import { UploadFAB } from './src/components/UploadFAB';
import Toast from 'react-native-toast-message';

export default function App() {
  const {
    subtitles, videoUri, activeSubtitleId, initialTime, isSidebarOpen,
    setSubtitles, setVideoUri, setActiveSubtitleId, setInitialTime, setIsSidebarOpen,
    updateSubtitleText, loadAutosaveData, resetApp: storeResetApp,
    undo, redo, pastSubtitles, futureSubtitles
  } = useStore();

  const playerRef = useRef<ExpoVideoPlayer | null>(null);
  const currentTimeRef = useRef<number>(0);

  const AUTOSAVE_PATH = `${FileSystem.documentDirectory}autosave.json`;

  useEffect(() => {
    const loadAutosave = async () => {
      try {
        const fileInfo = await FileSystem.getInfoAsync(AUTOSAVE_PATH);
        if (fileInfo.exists) {
          const content = await FileSystem.readAsStringAsync(AUTOSAVE_PATH);
          const data = JSON.parse(content);
          loadAutosaveData(data);
        }
      } catch (e) {
        console.log('Failed to load autosave', e);
      }
    };
    loadAutosave();
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        try {
          const dataToSave = JSON.stringify({
            subtitles,
            videoUri,
            currentTime: currentTimeRef.current
          });
          await FileSystem.writeAsStringAsync(AUTOSAVE_PATH, dataToSave);
        } catch (e) {
          console.log('Failed to autosave', e);
        }
      }
    });
    return () => subscription.remove();
  }, [subtitles, videoUri]);

  useEffect(() => {
    const backAction = () => {
      Alert.alert('Exit App', 'Are you sure you want to exit?', [
        {
          text: 'Cancel',
          onPress: () => null,
          style: 'cancel',
        },
        {
          text: 'Save and Exit',
          onPress: async () => {
            const success = await saveSubtitle();
            if (success) {
              BackHandler.exitApp();
            }
          },
        },
        {
          text: 'Exit without saving',
          onPress: () => BackHandler.exitApp(),
          style: 'destructive',
        },
      ]);
      return true; // prevents default behavior (exit app)
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [subtitles]);

  const handleSubtitlePress = useCallback((item: SubtitleLine) => {
    if (playerRef.current) {
      playerRef.current.currentTime = item.startTime / 1000;
      playerRef.current.play();
    }
  }, []);

  const handleTimeUpdate = useCallback((timeSec: number) => {
    currentTimeRef.current = timeSec;
    const timeMs = timeSec * 1000;
    const activeSub = subtitles.find(sub => timeMs >= sub.startTime && timeMs <= sub.endTime);

    setActiveSubtitleId(prev => {
      const newId = activeSub ? activeSub.id : undefined;
      if (prev !== newId) return newId;
      return prev;
    });
  }, [subtitles]);

  const loadVideo = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'video/*' });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setVideoUri(result.assets[0].uri);
      }
    } catch (err: any) {
      console.log('Error picking video:', err);
      Alert.alert('Error picking video', err?.message || String(err));
    }
  };

  const loadTranslated = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        const srtString = await FileSystem.readAsStringAsync(uri);
        const parsedSubs = parseSrt(srtString);
        if (parsedSubs.length > 0) {
          setSubtitles(prev => {
            if (prev.length === 0) return parsedSubs;
            return prev.map(sub => {
              const match = parsedSubs.find(ps => ps.index === sub.index || Math.abs(ps.startTime - sub.startTime) < 500);
              return match ? { ...sub, translatedText: match.translatedText } : sub;
            });
          });
        } else {
          Alert.alert('Invalid format', 'Could not parse the selected subtitle file.');
        }
      }
    } catch (err: any) {
      console.log('Error picking subtitle:', err);
      Alert.alert('Error picking subtitle', err?.message || String(err));
    }
  };

  const loadOriginal = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        const srtString = await FileSystem.readAsStringAsync(uri);
        const parsedSubs = parseSrt(srtString);
        if (parsedSubs.length > 0) {
          setSubtitles(prev => {
            if (prev.length === 0) {
              return parsedSubs.map(sub => ({ ...sub, translatedText: '' }));
            }
            return prev.map(sub => {
              const match = parsedSubs.find(ps => ps.index === sub.index || Math.abs(ps.startTime - sub.startTime) < 500);
              return match ? { ...sub, originalText: match.originalText } : sub;
            });
          });
        } else {
          Alert.alert('Invalid format', 'Could not parse the selected subtitle file.');
        }
      }
    } catch (err: any) {
      console.log('Error picking original subtitle:', err);
      Alert.alert('Error picking subtitle', err?.message || String(err));
    }
  };

  const saveSubtitle = async (): Promise<boolean> => {
    if (subtitles.length === 0) {
      Alert.alert('No Subtitles', 'There are no subtitles to save.');
      return false;
    }
    try {
      const srtContent = generateSrt(subtitles);

      if (Platform.OS === 'android') {
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (permissions.granted) {
          const directoryUri = permissions.directoryUri;
          const newFileUri = await FileSystem.StorageAccessFramework.createFileAsync(directoryUri, 'translated.srt', 'application/x-subrip');
          await FileSystem.writeAsStringAsync(newFileUri, srtContent, { encoding: FileSystem.EncodingType.UTF8 });
          Alert.alert('Success', 'File saved successfully.');
          return true;
        }
        return false;
      } else {
        const fileUri = `${FileSystem.documentDirectory}translated.srt`;
        await FileSystem.writeAsStringAsync(fileUri, srtContent, { encoding: FileSystem.EncodingType.UTF8 });
        Alert.alert('Success', `Subtitle saved to document directory.`);
        return true;
      }
    } catch (err) {
      console.log('Error saving subtitle:', err);
      Alert.alert('Error', 'Could not save subtitle.');
      return false;
    }
  };

  const resetApp = async () => {
    Alert.alert('Reset State', 'Are you sure you want to clear your current work?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          storeResetApp();
          currentTimeRef.current = 0;
          if (playerRef.current) {
            playerRef.current.pause();
          }
        }
      }
    ]);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Header Bar */}
          <View style={styles.headerBar}>
            <TouchableOpacity onPress={() => setIsSidebarOpen(true)} style={styles.hamburger}>
              <MaterialIcons name="menu" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Subtitle Edit</Text>
          </View>

          {/* Top Video Player */}
          <View style={styles.topSection}>
            <VideoPlayer
              playerRef={playerRef}
              videoSource={videoUri}
              onTimeUpdate={handleTimeUpdate}
              currentSubtitle={activeSubtitleId ? subtitles.find(s => s.id === activeSubtitleId)?.translatedText : undefined}
              initialTime={initialTime}
            />
          </View>

          {/* Primary Controls: Editing Actions */}
          <View style={styles.primaryControlsRow}>
            <TouchableOpacity onPress={undo} disabled={pastSubtitles.length === 0} style={[styles.actionButton, pastSubtitles.length === 0 && styles.disabledButton]}>
              <MaterialIcons name="undo" size={24} color={pastSubtitles.length === 0 ? "#777" : "#FF9800"} />
              <Text style={[styles.actionButtonText, pastSubtitles.length === 0 && styles.disabledText]}>Undo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={saveSubtitle} style={[styles.actionButton, styles.saveButton]}>
              <MaterialIcons name="save" size={24} color="#fff" />
              <Text style={styles.actionButtonText}>Save</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={redo} disabled={futureSubtitles.length === 0} style={[styles.actionButton, futureSubtitles.length === 0 && styles.disabledButton]}>
               <MaterialIcons name="redo" size={24} color={futureSubtitles.length === 0 ? "#777" : "#FF9800"} />
               <Text style={[styles.actionButtonText, futureSubtitles.length === 0 && styles.disabledText]}>Redo</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Subtitle List */}
          <View style={styles.bottomSection}>
            {subtitles.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No subtitles loaded.</Text>
                <Text style={styles.emptyText}>Tap 'Load SRT' to begin.</Text>
              </View>
            ) : (
              <SubtitleList
                onSubtitlePress={handleSubtitlePress}
              />
            )}
          </View>
          
          <UploadFAB 
             onLoadVideo={loadVideo}
             onLoadOriginal={loadOriginal}
             onLoadTranslated={loadTranslated}
          />
        </KeyboardAvoidingView>

        {/* Sidebar Overlay Modal */}
        <SidebarMenu
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onHomePress={resetApp}
        />
      </SafeAreaView>
      <Toast />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // Softer dark background
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: '#1E1E1E',
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2C',
  },
  hamburger: {
    padding: 5,
    marginRight: 15,
  },
  headerTitle: {
    color: '#E0E0E0',
    fontSize: 18,
    fontWeight: 'bold',
  },
  topSection: {
    width: '100%',
    backgroundColor: '#121212',
  },
  primaryControlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#333',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#444',
  },
  saveButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 30, // Make save slightly more prominent
  },
  disabledButton: {
    backgroundColor: '#2a2a2a',
  },
  actionButtonText: {
    color: '#fff',
    marginLeft: 6,
    fontWeight: 'bold',
    fontSize: 16
  },
  disabledText: {
    color: '#777'
  },
  bottomSection: {
    flex: 1,
    backgroundColor: '#1E1E1E', // Slightly lighter dark for list
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    fontSize: 16,
    marginBottom: 8,
  }
});
