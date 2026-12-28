'use client';
import { StyleSheet, Text } from 'react-native';

const SlowText = () => <Text style={styles.slow}>SLOW</Text>;

const styles = StyleSheet.create({
  slow: {color: 'rgb(1, 2, 3)', fontSize: 31, padding: 40, paddingTop: 5},
});

export default SlowText;
