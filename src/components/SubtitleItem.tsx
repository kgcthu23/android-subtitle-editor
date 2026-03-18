import React from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { SubtitleLine } from '../types';
import { formatTime } from '../utils/time';

interface SubtitleItemProps {
    item: SubtitleLine;
    isActive?: boolean;
    onTextChange: (id: string, newText: string) => void;
    onPress: (item: SubtitleLine) => void;
    onFocus: () => void;
}

export const SubtitleItem = React.memo(({ item, isActive, onTextChange, onPress, onFocus }: SubtitleItemProps) => {
    return (
        <TouchableOpacity
            style={[styles.container, isActive && styles.activeContainer]}
            onPress={() => onPress(item)}
            activeOpacity={0.7}
        >
            <View style={styles.leftColumn}>
                <Text style={styles.indexText}>{item.index}</Text>
            </View>
            <View style={styles.rightColumn}>
                <Text style={styles.timeText}>
                    {formatTime(item.startTime)} {'-->'} {formatTime(item.endTime)}
                </Text>
                {!!item.originalText && (
                    <Text style={styles.originalText}>{item.originalText}</Text>
                )}
                <TextInput
                    style={styles.textInput}
                    value={item.translatedText}
                    onChangeText={(text) => onTextChange(item.id, text)}
                    multiline
                    placeholder="Enter translated subtitle here..."
                    onFocus={onFocus}
                />
            </View>
        </TouchableOpacity>
    );
});

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        padding: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#2b2b2b',
        backgroundColor: '#1e1e1e',
    },
    activeContainer: {
        backgroundColor: '#2c3e50', // Soft blueish dark out
        borderLeftWidth: 4,
        borderLeftColor: '#4fc3f7',
    },
    leftColumn: {
        width: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    rightColumn: {
        flex: 1,
        paddingLeft: 10,
    },
    indexText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#e0e0e0',
    },
    timeText: {
        fontSize: 12,
        color: '#9e9e9e',
        marginBottom: 4,
    },
    originalText: {
        fontSize: 14,
        color: '#bdbdbd',
        marginBottom: 8,
        fontStyle: 'italic',
    },
    textInput: {
        borderWidth: 1,
        borderColor: '#424242',
        borderRadius: 6,
        padding: 8,
        minHeight: 60,
        fontSize: 16,
        color: '#fff',
        textAlignVertical: 'top',
        backgroundColor: '#2a2a2a',
    },
});
