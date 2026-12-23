const { withAppDelegate, withMainApplication } = require("expo/config-plugins");

const insertBefore = (source, anchor, line) => {
  if (source.includes(line.trim())) return source;
  if (!source.includes(anchor))
    throw new Error(`with-right-to-left: "${anchor.trim()}" is gone from the native template`);
  return source.replace(anchor, `${line}\n${anchor}`);
};

// why: Arabic is the app's only language, and React Native reads this before the first screen is laid out.
const withRightToLeftIOS = config =>
  withAppDelegate(config, mod => {
    mod.modResults.contents = insertBefore(
      mod.modResults.contents,
      "    let delegate = ReactNativeDelegate()",
      "    RCTI18nUtil.sharedInstance()?.forceRTL(true)"
    );
    return mod;
  });

const withRightToLeftAndroid = config =>
  withMainApplication(config, mod => {
    const withImport = insertBefore(
      mod.modResults.contents,
      "import com.facebook.react.PackageList",
      "import com.facebook.react.modules.i18nmanager.I18nUtil"
    );
    mod.modResults.contents = insertBefore(
      withImport,
      "    loadReactNative(this)",
      "    I18nUtil.instance.forceRTL(this, true)"
    );
    return mod;
  });

module.exports = config => withRightToLeftAndroid(withRightToLeftIOS(config));
