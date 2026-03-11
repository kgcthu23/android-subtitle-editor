import { StyleSheet } from 'react-native-unistyles';

export const lightTheme = {
    colors: {
        background: '#fcfcfc',
        surface: '#ffffff',
        primary: '#6750A4',     // Material 3 Purple Primary
        secondaryContainer: '#EADDFF',
        text: '#1C1B1F',
        textSecondary: '#49454F',
        textMuted: '#79747E',
        border: '#CAC4D0',
        borderLight: '#E7E0EC',
        inputBackground: '#F4EFF4',
        transparent: 'transparent',
    }
} as const;

export const darkTheme = {
    colors: {
        background: '#1D1B20', // Lighter material dark background (not AMOLED black)
        surface: '#2B2930',    // Elevated surface color
        primary: '#D0BCFF',     // M3 dark mode primary
        secondaryContainer: '#4A4458', // Dimmer highlight for active items
        text: '#E6E1E5',
        textSecondary: '#CAC4D0',
        textMuted: '#938F99',
        border: '#49454F',
        borderLight: '#322F37',
        inputBackground: '#36343B',
        transparent: 'transparent',
    }
} as const;

export const breakpoints = {
    xs: 0,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1400,
};

type AppBreakpoints = typeof breakpoints;
type AppThemes = {
    light: typeof lightTheme,
    dark: typeof darkTheme
};

declare module 'react-native-unistyles' {
    export interface UnistylesBreakpoints extends AppBreakpoints { }
    export interface UnistylesThemes extends AppThemes { }
}

StyleSheet.configure({
    breakpoints,
    themes: {
        light: lightTheme,
        dark: darkTheme,
    },
    settings: {
        adaptiveThemes: true,
    }
});
