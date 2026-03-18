import { create } from 'zustand';
import { SubtitleLine } from '../types';
import * as FileSystem from 'expo-file-system/legacy';
import Toast from 'react-native-toast-message';

interface AppState {
    subtitles: SubtitleLine[];
    videoUri: string | undefined;
    activeSubtitleId: string | undefined;
    initialTime: number | undefined;
    isSidebarOpen: boolean;

    // History for Undo/Redo
    pastSubtitles: SubtitleLine[][];
    futureSubtitles: SubtitleLine[][];
    subtitlesSnapshot: SubtitleLine[] | null;

    // Actions
    setSubtitles: (subtitles: SubtitleLine[] | ((prev: SubtitleLine[]) => SubtitleLine[])) => void;
    setVideoUri: (uri: string | undefined) => void;
    setActiveSubtitleId: (id: string | undefined | ((prev: string | undefined) => string | undefined)) => void;
    setInitialTime: (time: number | undefined) => void;
    setIsSidebarOpen: (isOpen: boolean) => void;
    
    updateSubtitleText: (id: string, newText: string) => void;
    
    // Undo/Redo Actions
    captureSnapshot: () => void;
    undo: () => void;
    redo: () => void;

    resetApp: () => void;
    loadAutosaveData: (data: { subtitles?: SubtitleLine[], videoUri?: string, currentTime?: number }) => void;
}

export const useStore = create<AppState>((set) => ({
    subtitles: [],
    videoUri: undefined,
    activeSubtitleId: undefined,
    initialTime: undefined,
    isSidebarOpen: false,

    pastSubtitles: [],
    futureSubtitles: [],
    subtitlesSnapshot: null,

    setSubtitles: (subtitles) => set((state) => ({
        subtitles: typeof subtitles === 'function' ? subtitles(state.subtitles) : subtitles
    })),
    
    setVideoUri: (videoUri) => set({ videoUri }),
    
    setActiveSubtitleId: (id) => set((state) => ({
        activeSubtitleId: typeof id === 'function' ? id(state.activeSubtitleId) : id
    })),
    
    setInitialTime: (initialTime) => set({ initialTime }),
    
    setIsSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),

    updateSubtitleText: (id, newText) => set((state) => {
        let newPast = state.pastSubtitles;
        let newFuture = state.futureSubtitles;
        let newSnapshot = state.subtitlesSnapshot;

        // If we have a snapshot (from onFocus or a recent undo/redo),
        // and this is the FIRST edit, push the snapshot to pastSubtitles.
        if (newSnapshot) {
            newPast = [...state.pastSubtitles, newSnapshot];
            newSnapshot = null; // consume snapshot
            newFuture = []; // clear future on new edits
        }

        const newSubtitles = state.subtitles.map(sub => 
            sub.id === id ? { ...sub, translatedText: newText } : sub
        );

        return {
            subtitles: newSubtitles,
            pastSubtitles: newPast,
            futureSubtitles: newFuture,
            subtitlesSnapshot: newSnapshot
        };
    }),

    captureSnapshot: () => set((state) => ({
        subtitlesSnapshot: [...state.subtitles]
    })),

    undo: () => set((state) => {
        if (state.pastSubtitles.length === 0) return state;
        const newPast = [...state.pastSubtitles];
        const previousState = newPast.pop()!;
        
        // Find which subtitle changed
        let changedId = state.activeSubtitleId;
        let changedIndex = -1;
        for (let i = 0; i < state.subtitles.length; i++) {
            if (state.subtitles[i].translatedText !== previousState[i]?.translatedText) {
                changedId = state.subtitles[i].id;
                changedIndex = state.subtitles[i].index;
                break;
            }
        }
        
        if (changedIndex !== -1) {
            Toast.show({
                type: 'info',
                text1: 'Undo',
                text2: `Line ${changedIndex} was undone`,
                position: 'bottom',
                visibilityTime: 2000,
            });
        }
        
        return {
            pastSubtitles: newPast,
            futureSubtitles: [state.subtitles, ...state.futureSubtitles],
            subtitles: previousState,
            subtitlesSnapshot: previousState,
            activeSubtitleId: changedId
        };
    }),

    redo: () => set((state) => {
        if (state.futureSubtitles.length === 0) return state;
        const newFuture = [...state.futureSubtitles];
        const nextState = newFuture.shift()!;
        
        // Find which subtitle changed
        let changedId = state.activeSubtitleId;
        let changedIndex = -1;
        for (let i = 0; i < state.subtitles.length; i++) {
            if (state.subtitles[i].translatedText !== nextState[i]?.translatedText) {
                changedId = state.subtitles[i].id;
                changedIndex = state.subtitles[i].index;
                break;
            }
        }
        
        if (changedIndex !== -1) {
            Toast.show({
                type: 'info',
                text1: 'Redo',
                text2: `Line ${changedIndex} was redone`,
                position: 'bottom',
                visibilityTime: 2000,
            });
        }
        
        return {
            pastSubtitles: [...state.pastSubtitles, state.subtitles],
            futureSubtitles: newFuture,
            subtitles: nextState,
            subtitlesSnapshot: nextState,
            activeSubtitleId: changedId
        };
    }),

    resetApp: () => {
        set({
            subtitles: [],
            videoUri: undefined,
            activeSubtitleId: undefined,
            initialTime: 0,
            isSidebarOpen: false,
            pastSubtitles: [],
            futureSubtitles: [],
            subtitlesSnapshot: null
        });
        const AUTOSAVE_PATH = `${FileSystem.documentDirectory}autosave.json`;
        FileSystem.deleteAsync(AUTOSAVE_PATH, { idempotent: true }).catch(() => {});
    },

    loadAutosaveData: (data) => set((state) => {
        const updates: Partial<AppState> = {};
        if (data.currentTime !== undefined) updates.initialTime = data.currentTime;
        if (data.subtitles && data.subtitles.length > 0) updates.subtitles = data.subtitles;
        if (data.videoUri !== undefined) updates.videoUri = data.videoUri;
        return updates;
    })
}));
