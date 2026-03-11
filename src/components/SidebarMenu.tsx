import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Modal, Animated, Dimensions } from 'react-native';
import Constants from 'expo-constants';

interface SidebarMenuProps {
    isOpen: boolean;
    onClose: () => void;
    onHomePress: () => void;
}

const { width } = Dimensions.get('window');

export function SidebarMenu({ isOpen, onClose, onHomePress }: SidebarMenuProps) {
    const slideAnim = React.useRef(new Animated.Value(-width * 0.75)).current;

    React.useEffect(() => {
        if (isOpen) {
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 250,
                useNativeDriver: true,
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: -width * 0.75,
                duration: 250,
                useNativeDriver: true,
            }).start();
        }
    }, [isOpen]);

    const handleAboutPress = () => {
        alert(`App Name: ${Constants.expoConfig?.name || 'Subtitle Edit'}\nVersion: ${Constants.expoConfig?.version || '1.0.0'}`);
    };

    if (!isOpen) return null;

    return (
        <Modal transparent visible={isOpen} onRequestClose={onClose} animationType="none">
            <View style={styles.overlay}>
                {/* Backdrop */}
                <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

                {/* Sidebar Drawer */}
                <Animated.View style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}>
                    <View style={styles.header}>
                        <Text style={styles.headerText}>Menu</Text>
                    </View>

                    <TouchableOpacity style={styles.menuItem} onPress={onHomePress}>
                        <Text style={styles.menuItemText}>🏠 Home (Reset)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.menuItem} onPress={handleAboutPress}>
                        <Text style={styles.menuItemText}>ℹ️ About</Text>
                    </TouchableOpacity>

                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        flexDirection: 'row',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    drawer: {
        width: '75%',
        height: '100%',
        backgroundColor: '#1E1E1E',
        shadowColor: '#000',
        shadowOffset: { width: 2, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 5,
        elevation: 10,
    },
    header: {
        padding: 20,
        backgroundColor: '#121212',
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    headerText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    menuItem: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#2C2C2C',
    },
    menuItemText: {
        fontSize: 16,
        color: '#E0E0E0',
    },
});
