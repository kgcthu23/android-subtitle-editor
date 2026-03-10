import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, KeyboardAvoidingView, Platform, Button, Alert, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useState, useRef } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { VideoPlayer } from './src/components/VideoPlayer';
import { SubtitleList } from './src/components/SubtitleList';
import { SubtitleLine } from './src/types';
import { parseSrt, generateSrt } from './src/utils/srtParser';
import { VideoPlayer as ExpoVideoPlayer } from 'expo-video';

export default function App() {
  const [subtitles, setSubtitles] = useState<SubtitleLine[]>([]);
  const [videoUri, setVideoUri] = useState<string | undefined>();
  const [activeSubtitleId, setActiveSubtitleId] = useState<string | undefined>();
  const playerRef = useRef<ExpoVideoPlayer | null>(null);

  const handleTextChange = (id: string, newText: string) => {
    setSubtitles(prev => prev.map(sub => sub.id === id ? { ...sub, translatedText: newText } : sub));
  };

  const handleSubtitlePress = (item: SubtitleLine) => {
    if (playerRef.current) {
      playerRef.current.currentTime = item.startTime / 1000;
      playerRef.current.play();
    }
  };

  const handleTimeUpdate = (timeSec: number) => {
    const timeMs = timeSec * 1000;
    const activeSub = subtitles.find(sub => timeMs >= sub.startTime && timeMs <= sub.endTime);

    if (activeSub) {
      if (activeSubtitleId !== activeSub.id) {
        setActiveSubtitleId(activeSub.id);
      }
    } else {
      if (activeSubtitleId !== undefined) {
        setActiveSubtitleId(undefined);
      }
    }
  };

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

  const saveSubtitle = async () => {
    if (subtitles.length === 0) {
      Alert.alert('No Subtitles', 'There are no subtitles to save.');
      return;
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
        }
      } else {
        const fileUri = `${FileSystem.documentDirectory}translated.srt`;
        await FileSystem.writeAsStringAsync(fileUri, srtContent, { encoding: FileSystem.EncodingType.UTF8 });
        Alert.alert('Success', `Subtitle saved to document directory.`);
      }
    } catch (err) {
      console.log('Error saving subtitle:', err);
      Alert.alert('Error', 'Could not save subtitle.');
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Top Video Player */}
          <View style={styles.topSection}>
            <VideoPlayer
              playerRef={playerRef}
              videoSource={videoUri}
              onTimeUpdate={handleTimeUpdate}
              currentSubtitle={activeSubtitleId ? subtitles.find(s => s.id === activeSubtitleId)?.translatedText : undefined}
            />
          </View>

          {/* Controls */}
          <View style={styles.controlsRow}>
            <Button title="Video" onPress={loadVideo} color="#888" />
            <Button title="Orig SRT" onPress={loadOriginal} color="#BB86FC" />
            <Button title="Trans SRT" onPress={loadTranslated} color="#81C784" />
            <Button title="Save" onPress={saveSubtitle} color="#64B5F6" />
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
                subtitles={subtitles}
                activeId={activeSubtitleId}
                onTextChange={handleTextChange}
                onSubtitlePress={handleSubtitlePress}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // Video area dark
  },
  topSection: {
    width: '100%',
    backgroundColor: '#121212',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 10,
    backgroundColor: '#1e1e1e',
  },
  bottomSection: {
    flex: 1,
    backgroundColor: '#121212',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#aaa',
    fontSize: 16,
    marginBottom: 8,
  }
});
