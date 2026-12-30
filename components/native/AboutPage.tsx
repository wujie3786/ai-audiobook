import type { NativeRouteProps } from "@/components/native/registry";
import DocumentPage from "./DocumentPage";

// The about page is a document: its own title and lede, the approved sections
// in order, its questions, and one action back to the reader.
export function AboutPage({ content, config, route }: NativeRouteProps) {
  return <DocumentPage route={route} content={content} config={config} />;
}

export default AboutPage;
