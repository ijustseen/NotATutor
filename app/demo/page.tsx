import SessionScreen from "./SessionScreen";
import { enabled } from "../../lib/provider";
export const dynamic = "force-dynamic";
export default function Demo() {
  return <SessionScreen live={enabled()} />;
}
