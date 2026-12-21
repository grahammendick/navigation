import { StateNavigator } from 'navigation';
import { HistoryManager } from 'navigation-react-native';

const createStateNavigator = () => {
  const stateNavigator = new StateNavigator([
    {key: 'tabs', route: '+/tab/{tab?}', defaults: {tab: 'home'}},
    {key: 'home'},
    {key: 'notifications'},
    {key: 'tweet', route: 'tweet/{id}', trackCrumbTrail: true, defaultTypes: {id: 'number'}},
    {key: 'timeline', route: 'timeline/{id}', trackCrumbTrail: true, defaultTypes: {id: 'number'}}
  ], HistoryManager && new HistoryManager((url: string): string => {
    const {state, data} = stateNavigator.parseLink<any>(url);
    return stateNavigator.fluent().navigate('tabs').navigate(state.key, data).url;
  }, ''));
  return stateNavigator;
};

export default createStateNavigator;
