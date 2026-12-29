'use server';
import { Text, Image, View } from 'react-native';
import { useNavigationEvent } from 'navigation-react';
import { SceneTitle } from 'navigation-react-native';
import BackBar from './BackBar';
import Link from './Link';
import Tweets from './Tweets';
import { getTweet } from './data';

const Tweet = async () => {
  const {data: {id}} = useNavigationEvent();
  if (!globalThis['failedOnce']) { globalThis['failedOnce'] = true; throw new Error('BOOM ONCE'); }
  const {account: {id: accountId, name, username, logo},
    text, time, retweets, likes, replies} = await getTweet(id);
  return (
    <>
      <SceneTitle>Tweet</SceneTitle>
      <BackBar title="Tweet" />
      <Tweets
        tweets={replies}
        header={(
          <View>
            <View style={styles.heading}>
              <Link stateKey="timeline" navigationData={{id: accountId}}>
                <Image style={styles.logo} source={logo} defaultSource={logo} />
              </Link>
              <View>
                <Text style={styles.name}>{name}</Text>
                <Text>{username}</Text>
              </View>
            </View>
            <Text style={styles.text}>{text}</Text>
            <Text style={styles.time}>{time}</Text>
            <View style={styles.interactions}>
              <Text style={styles.count}>{retweets}</Text>
              <Text style={styles.interaction}>RETWEETS</Text>
              <Text style={styles.count}>{likes}</Text>
              <Text style={styles.interaction}>LIKES</Text>
            </View>
          </View>
        )} />
    </>
  );
};

export default Tweet;

const styles = {
  heading: {
    flexDirection: 'row',
    marginTop: 20,
    marginBottom: 10,
  },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  name: {
    fontWeight: 'bold',
    marginTop: 5,
    marginBottom: 2,
  },
  text: {
    fontSize: 18,
  },
  time: {
    color: '#657786',
    paddingTop: 12,
    paddingBottom: 10,
    fontSize: 13,
  },
  interactions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#ccd6dd',
    paddingTop: 12,
    paddingBottom: 12,
  },
  count: {
    fontWeight: 'bold',
    fontSize: 13,
    marginRight: 5,
  },
  interaction: {
    color: '#657786',
    fontSize: 13,
    marginRight: 10,
  },
} as const;
