import { StateNavigator } from 'navigation';
import { MobileHistoryManager } from 'navigation-react-mobile';

const createStateNavigator = () => {
  const stateNavigator = new StateNavigator([
    {key: 'people', route: '{page?}', defaults: {page: 1, sort: 'asc', size: 10}},
    {key: 'person', route: 'person/{id}+/{show}', defaults: {id: 0, show: false}, trackCrumbTrail: true}
  ], new MobileHistoryManager((url): string => {
    const {state, data} = stateNavigator.parseLink<any>(url);
    return stateNavigator.fluent().navigate('people').navigate(state.key, data).url;
  }, ''));
  return stateNavigator;
};

export default createStateNavigator;
