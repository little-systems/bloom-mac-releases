import { MotionConfig } from "framer-motion";
import { KeynoteCinema } from "./components/keynote/KeynoteCinema";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <KeynoteCinema />
    </MotionConfig>
  );
}
