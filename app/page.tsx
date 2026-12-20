import { RULES, SCENES } from "@/lib/engine";
import Chat from "./chat";

// A new scene at random on every load.
export const dynamic = "force-dynamic";

export default function Home() {
  const scene = SCENES[Math.floor(Math.random() * SCENES.length)];
  return <Chat scene={scene.id} text={scene.text} task={scene.task} rules={RULES} />;
}
