import AsyncStorage from "@react-native-async-storage/async-storage";
import { view } from "./storybook.requires";

/** The design system browser, opened at /storybook. */
export default view.getStorybookUI({
  shouldPersistSelection: true,
  storage: { getItem: AsyncStorage.getItem, setItem: AsyncStorage.setItem },
});
