'use client';
import { StyleSheet, Text } from 'react-native';

const SlowText = () => <Text style={styles.slow}>SLOW</Text>;

const styles = StyleSheet.create({
  slow: {color: 'rgb(1, 2, 3)', fontSize: 31},
});

export default SlowText;
