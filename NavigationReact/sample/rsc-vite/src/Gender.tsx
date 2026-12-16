'use client'
import { useNavigationEvent, RefreshLink, useInvalidate } from 'navigation-react';

const Gender = ({children}: any) => {
    const {data, stateNavigator} = useNavigationEvent();
    const {gender, show} = data;
    const invalidate = useInvalidate();
    return (
        <>
            <RefreshLink navigationData={{show: !show}} includeCurrentData>{`${!show ? 'Show' : 'Hide'} Friends`}</RefreshLink>
            <a href="#" onClick={e => { e.preventDefault(); invalidate(['gender']); }}>InvG</a> <a href="#" onClick={e => { e.preventDefault(); invalidate(['id']); }}>InvI</a>
            {show && (
                <div>
                    <label htmlFor="gender">Gender</label>
                    <select id="gender" value={gender || ''} onChange={({target: {value}}) => {
                        stateNavigator.refresh({...data, gender: value});
                    }}>
                        <option value=""></option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                    </select>
                    {children}
                </div>
            )}
        </>
    );
}

export default Gender;
