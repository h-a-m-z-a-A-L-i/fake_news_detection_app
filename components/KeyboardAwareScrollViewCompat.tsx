import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewProps,
  type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import React from "react";
import { Platform, ScrollView, type ScrollViewProps } from "react-native";

type Props = KeyboardAwareScrollViewProps & ScrollViewProps;

export type KeyboardAwareScrollRef = ScrollView | KeyboardAwareScrollViewRef;

export const KeyboardAwareScrollViewCompat = React.forwardRef<
  KeyboardAwareScrollRef,
  Props
>(function KeyboardAwareScrollViewCompat(
  { children, keyboardShouldPersistTaps = "handled", ...props },
  ref,
) {
  if (Platform.OS === "web") {
    return (
      <ScrollView
        ref={ref as React.Ref<ScrollView>}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        {...props}
      >
        {children}
      </ScrollView>
    );
  }
  return (
    <KeyboardAwareScrollView
      ref={ref as React.Ref<KeyboardAwareScrollViewRef>}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      {...props}
    >
      {children}
    </KeyboardAwareScrollView>
  );
});
