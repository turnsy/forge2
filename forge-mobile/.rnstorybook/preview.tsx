import type { Preview } from "@storybook/react-native";
import { StoryFrame } from "../src/testing/story-frame";

const preview: Preview = {
  decorators: [(Story) => <StoryFrame>{Story()}</StoryFrame>],
};

export default preview;
