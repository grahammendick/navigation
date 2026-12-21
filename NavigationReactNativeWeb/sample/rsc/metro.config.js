const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
const shim = path.resolve(__dirname, 'serverCallback.ts');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'expo-router/rsc/internal' && context.originModulePath !== shim)
    return { type: 'sourceFile', filePath: shim };
  if (moduleName === 'navigation-react-native' && platform === 'web')
    return context.resolveRequest(context, 'navigation-react-native-web', platform);
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
