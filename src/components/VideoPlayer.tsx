import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { VideoView, useVideoPlayer, VideoPlayer as ExpoVideoPlayer } from 'expo-video';

interface VideoPlayerProps {
    videoSource?: string; // a URL or local uri
    currentSubtitle?: string; // The text to display over the video
    onTimeUpdate?: (timeSec: number) => void;
    playerRef?: React.MutableRefObject<ExpoVideoPlayer | null>;
    initialTime?: number;
}

export const VideoPlayer = React.memo(function VideoPlayer({ videoSource, currentSubtitle, onTimeUpdate, playerRef, initialTime }: VideoPlayerProps) {
    const player = useVideoPlayer(videoSource || null, (player) => {
        player.loop = true;
    });

    // Attach to ref if provided
    React.useEffect(() => {
        if (playerRef) {
            playerRef.current = player;
        }
    }, [player, playerRef]);

    React.useEffect(() => {
        if (player && initialTime !== undefined) {
            player.currentTime = initialTime;
        }
    }, [player, initialTime]);

    React.useEffect(() => {
        if (!player) return;
        player.timeUpdateEventInterval = 0.2; // Update every 200ms for smooth highlighting
        const subscription = player.addListener('timeUpdate', (event) => {
            if (onTimeUpdate) {
                onTimeUpdate(event.currentTime);
            }
        });
        return () => {
            subscription.remove();
        };
    }, [player, onTimeUpdate]);

    return (
        <View style={styles.container}>
            <VideoView
                player={player}
                style={styles.video}
                nativeControls={true}
            />
            {!!currentSubtitle && (
                <View style={styles.subtitleOverlay}>
                    <Text style={styles.subtitleText}>{currentSubtitle}</Text>
                </View>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        width: '100%',
        aspectRatio: 16 / 9, // Standard video aspect ratio
        backgroundColor: 'black',
        position: 'relative', // ensure absolute children position relative to this
    },
    video: {
        width: '100%',
        height: '100%',
    },
    subtitleOverlay: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20,
        alignItems: 'center',
        justifyContent: 'center',
        // Optional backdrop for better readability
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 4,
    },
    subtitleText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        textShadowColor: 'black',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 2,
    },
});
