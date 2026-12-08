import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/demo10s/Bridge";
import { PisaShort, PISA_FRAMES } from "./videos/pisa10s/Pisa";
import { DrumShort, DRUM_FRAMES } from "./videos/drum10s/Drum";
import { Galileo20Short, GALILEO20_FRAMES } from "./videos/galileo20s/Galileo";
import { Emas10Short, EMAS10_FRAMES } from "./videos/emas10s/Emas";
import { Emas10V2Short, EMAS10_V2_FRAMES } from "./videos/emas10s_v2/EmasV2";
import { Emas41Short, EMAS41_FRAMES } from "./videos/emas41s/Emas41";
import { Emas10V3Short, EMAS10_V3_FRAMES } from "./videos/emas10s_v3/EmasV3";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        durationInFrames={BRIDGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PisaShort"
        component={PisaShort}
        durationInFrames={PISA_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DrumShort"
        component={DrumShort}
        durationInFrames={DRUM_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Galileo20Short"
        component={Galileo20Short}
        durationInFrames={GALILEO20_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Emas10Short"
        component={Emas10Short}
        durationInFrames={EMAS10_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Emas10V2Short"
        component={Emas10V2Short}
        durationInFrames={EMAS10_V2_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Emas41Short"
        component={Emas41Short}
        durationInFrames={EMAS41_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Emas10V3Short"
        component={Emas10V3Short}
        durationInFrames={EMAS10_V3_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
