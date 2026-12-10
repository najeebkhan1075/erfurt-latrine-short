import React from "react";
import { Composition } from "remotion";
import { ErfurtShort, ERFURT_FRAMES } from "./videos/erfurt/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="ErfurtShort" component={ErfurtShort} durationInFrames={ERFURT_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
