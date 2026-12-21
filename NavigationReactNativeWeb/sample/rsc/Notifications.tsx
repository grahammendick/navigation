'use server';
import { ScrollView, View, Text, Image } from 'react-native';
import { NavigationBar, CoordinatorLayout } from 'navigation-react-native';
import Link from './Link';
import { getFollows } from './data';

const Notifications = async () => {
  const follows = await getFollows();
  return (
    <CoordinatorLayout>
      <NavigationBar title="Notifications" barTintColor="#fff" />
      <ScrollView contentInsetAdjustmentBehavior="automatic" nestedScrollEnabled={true} style={styles.view}>
        {follows.map(({id, name, logo}) => (
          <Link key={id} stateKey="timeline" navigationData={{id}}>
            <View style={styles.follow}>
              <View>
                <Image style={styles.logo} source={logo} defaultSource={logo} />
                <View style={styles.details}>
                  <Text style={styles.name}>{name}</Text>
                  <Text>followed you.</Text>
                </View>
              </View>
            </View>
          </Link>
        ))}
      </ScrollView>
    </CoordinatorLayout>
  );
};

export default Notifications;

const styles = {
  view: {
    paddingLeft: 20,
    paddingRight: 20,
  },
  follow: {
    flexDirection: 'row',
    paddingTop: 10,
    paddingBottom: 15,
    borderBottomColor: '#ccd6dd',
    borderBottomWidth: 1,
  },
  details: {
    flexDirection: 'row',
  },
  name: {
    fontWeight: 'bold',
    paddingRight: 4,
  },
  logo: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    marginRight: 5,
    marginBottom: 10,
  },
} as const;
