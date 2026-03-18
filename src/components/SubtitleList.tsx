import React, { useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, FlatList, Platform } from 'react-native';
import { SubtitleLine } from '../types';
import { SubtitleItem } from './SubtitleItem';
import { useStore } from '../store/useStore';

interface SubtitleListProps {
    onSubtitlePress: (item: SubtitleLine) => void;
}


export const SubtitleList = React.memo(function SubtitleList({ onSubtitlePress }: SubtitleListProps) {
    const subtitles = useStore(state => state.subtitles);
    const activeId = useStore(state => state.activeSubtitleId);
    const onTextChange = useStore(state => state.updateSubtitleText);
    const captureSnapshot = useStore(state => state.captureSnapshot);

    const listRef = React.useRef<FlatList>(null);
    const lastScrolledId = React.useRef<string | null>(null);
    const [isAutoScrollPaused, setIsAutoScrollPaused] = React.useState(false);
    const [visibleIds, setVisibleIds] = React.useState<Set<string>>(new Set());

    const viewabilityConfig = React.useRef({ itemVisiblePercentThreshold: 10 }).current;
    const onViewableItemsChanged = React.useRef(({ viewableItems }: any) => {
        setVisibleIds(new Set(viewableItems.map((item: any) => item.item.id)));
    }).current;

    React.useEffect(() => {
        if (!isAutoScrollPaused && activeId && listRef.current && activeId !== lastScrolledId.current) {
            const index = subtitles.findIndex(s => s.id === activeId);
            if (index >= 0) {
                try {
                    listRef.current.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
                    lastScrolledId.current = activeId;
                } catch (e) { }
            }
        }
    }, [activeId, subtitles, isAutoScrollPaused]);

    const handleSyncPress = () => {
        setIsAutoScrollPaused(false);
        if (activeId && listRef.current) {
            const index = subtitles.findIndex(s => s.id === activeId);
            if (index >= 0) {
                try {
                    listRef.current.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
                    lastScrolledId.current = activeId;
                } catch (e) { }
            }
        }
    };

    const showSyncButton = activeId && isAutoScrollPaused && !visibleIds.has(activeId);

    const renderItem = useCallback(({ item }: { item: SubtitleLine }) => (
        <SubtitleItem
            item={item}
            isActive={item.id === activeId}
            onTextChange={onTextChange}
            onPress={onSubtitlePress}
            onFocus={captureSnapshot}
        />
    ), [activeId, onTextChange, onSubtitlePress, captureSnapshot]);

    const keyExtractor = useCallback((item: SubtitleLine) => item.id, []);

    return (
        <View style={styles.container}>
            <FlatList
                ref={listRef}
                data={subtitles}
                extraData={activeId}
                keyExtractor={keyExtractor}
                onScrollBeginDrag={() => setIsAutoScrollPaused(true)}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={viewabilityConfig}
                onScrollToIndexFailed={(info: any) => {
                    setTimeout(() => {
                        try {
                            listRef.current?.scrollToIndex({ index: info.index, animated: true, viewPosition: 0.5 });
                        } catch (e) { }
                    }, 500);
                }}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                removeClippedSubviews={Platform.OS === 'android'}
                maxToRenderPerBatch={20}
                windowSize={11}
                initialNumToRender={20}
            />
            {showSyncButton && (
                <View style={styles.syncButtonWrapper}>
                    <TouchableOpacity style={styles.syncButton} onPress={handleSyncPress}>
                        <Text style={styles.syncButtonText}>↓ Go to current</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    listContent: {
        paddingBottom: 80, // Extra padding for button
    },
    syncButtonWrapper: {
        position: 'absolute',
        bottom: 20,
        alignSelf: 'center',
    },
    syncButton: {
        backgroundColor: '#2196F3',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    syncButtonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 14,
    }
});
