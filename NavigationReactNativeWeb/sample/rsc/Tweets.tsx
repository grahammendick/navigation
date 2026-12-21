'use client';
import { ReactNode } from 'react';
import { StyleSheet, Text, Image, View, FlatList } from 'react-native';
import Link from './Link';

const Tweets = ({tweets, header, timelineId}: {tweets: any[], header?: ReactNode, timelineId?: number}) => (
  <FlatList
    data={tweets}
    keyExtractor={item => '' + item.id}
    contentInsetAdjustmentBehavior="automatic"
    nestedScrollEnabled={true}
    ListHeaderComponent={<>{header}</>}
    style={styles.view}
    renderItem={({item: {account: {id: accountId, name, logo}, id, text}}) => (
      <View style={styles.tweet}>
        {accountId !== timelineId ? (
          <Link stateKey="timeline" navigationData={{id: accountId}}>
            <Image style={styles.logo} source={logo} defaultSource={logo} />
          </Link>
        ) : <Image style={styles.logo} source={logo} defaultSource={logo} />}
        <Link stateKey="tweet" navigationData={{id}} style={styles.details}>
          <Text style={styles.name}>{name}</Text>
          <Text>{text}</Text>
        </Link>
      </View>
    )} />
);

export default Tweets;

const styles = StyleSheet.create({
  view: {
    paddingLeft: 20,
    paddingRight: 20,
  },
  tweet: {
    flexDirection: 'row',
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomColor: '#ccd6dd',
    borderBottomWidth: 1,
  },
  details: {
    flex: 1,
  },
  name: {
    fontWeight: 'bold',
  },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 8,
  },
});
