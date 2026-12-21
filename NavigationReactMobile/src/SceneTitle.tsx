'use client';
import React, { useState } from 'react';
import useNavigated from './useNavigated.js';
import useUnloaded from './useUnloaded.js';

var SceneTitle = ({children}: {children: string}) => {
    var [current, setCurrent] = useState(true);
    useUnloaded(() => setCurrent(false));
    useNavigated(() => setCurrent(true));
    return current ? <title>{children}</title> : null;
};

export default SceneTitle;
