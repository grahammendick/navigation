'use client';
import React, { Activity, useRef, useState } from 'react';
import { View } from 'react-native';
import TabBarItemContext from './TabBarItemContext.js';

const TabBarItem = ({selected, lazy = false, children}) => {
    const [loaded, setLoaded] = useState(selected || lazy);
    const onLoad = useRef({ onLoad: () => setLoaded(true)});
    if (!loaded && selected) setLoaded(true);
    return (
        <Activity mode={loaded && !selected ? 'hidden' : 'visible'}>
            <View style={{display: selected ? 'flex' : 'none', flex: 1}}>
                <TabBarItemContext.Provider value={onLoad.current}>
                    {children}
                </TabBarItemContext.Provider>
            </View>
        </Activity>
    )
};

export default TabBarItem;
