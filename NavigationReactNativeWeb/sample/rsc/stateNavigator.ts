import { StateNavigator } from 'navigation';
import { HistoryManager } from 'navigation-react-native';

const createStateNavigator = () => {
  const stateNavigator = new StateNavigator([
    {key: 'home', route: ''},
    {key: 'tweet', route: 'tweet/{id}', trackCrumbTrail: true, defaultTypes: {id: 'number'}},
    {key: 'timeline', route: 'timeline/{id}', trackCrumbTrail: true, defaultTypes: {id: 'number'}}
  ], HistoryManager && new HistoryManager((url: string): string => {
    const {state, data} = stateNavigator.parseLink<any>(url);
    return stateNavigator.fluent().navigate('home').navigate(state.key, data).url;
  }, ''));
  return stateNavigator;
};

export default createStateNavigator;
