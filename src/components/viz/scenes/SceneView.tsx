import * as React from "react";
import type { SceneFrame } from "@/engine/types";
import { BarSwapScene } from "@/components/viz/scenes/BarSwapScene";
import { BinsScene } from "@/components/viz/scenes/BinsScene";
import { BucketsScene } from "@/components/viz/scenes/BucketsScene";
import { CardsScene } from "@/components/viz/scenes/CardsScene";
import { ChainScene } from "@/components/viz/scenes/ChainScene";
import { ColumnsScene } from "@/components/viz/scenes/ColumnsScene";
import { CountRowsScene } from "@/components/viz/scenes/CountRowsScene";
import { DpGridScene } from "@/components/viz/scenes/DpGridScene";
import { DpRowScene } from "@/components/viz/scenes/DpRowScene";
import { ForestScene } from "@/components/viz/scenes/ForestScene";
import { GroupsScene } from "@/components/viz/scenes/GroupsScene";
import { HalvingScene } from "@/components/viz/scenes/HalvingScene";
import { LedgerScene } from "@/components/viz/scenes/LedgerScene";
import { PickBarsScene } from "@/components/viz/scenes/PickBarsScene";
import { PriceChartScene } from "@/components/viz/scenes/PriceChartScene";
import { QueueLoopScene } from "@/components/viz/scenes/QueueLoopScene";
import { RainBasinScene } from "@/components/viz/scenes/RainBasinScene";
import { RingScene } from "@/components/viz/scenes/RingScene";
import { StairsScene } from "@/components/viz/scenes/StairsScene";
import { StripScene } from "@/components/viz/scenes/StripScene";
import { ThermoScene } from "@/components/viz/scenes/ThermoScene";
import { TileRowScene } from "@/components/viz/scenes/TileRowScene";
import { TowersScene } from "@/components/viz/scenes/TowersScene";
import { TreeStageScene } from "@/components/viz/scenes/TreeStageScene";
import { WaterTankScene } from "@/components/viz/scenes/WaterTankScene";

export interface SceneViewProps {
  frame: SceneFrame;
  className?: string;
}

/**
 * Picks the renderer for a scene id. Renderers are pure `(frame) => SVG`: no stores,
 * no registry, no router (AGENTS.md section 5). Add one `case` per scene.
 */
export function SceneView({ frame, className }: SceneViewProps): React.ReactElement {
  switch (frame.scene) {
    case "water-tank":
      return <WaterTankScene frame={frame} className={className} />;
    case "rain-basin":
      return <RainBasinScene frame={frame} className={className} />;
    case "chain":
      return <ChainScene frame={frame} className={className} />;
    case "tree-stage":
      return <TreeStageScene frame={frame} className={className} />;
    case "dp-grid":
      return <DpGridScene frame={frame} className={className} />;
    case "tile-row":
      return <TileRowScene frame={frame} className={className} />;
    case "towers":
      return <TowersScene frame={frame} className={className} />;
    case "thermo":
      return <ThermoScene frame={frame} className={className} />;
    case "ledger":
      return <LedgerScene frame={frame} className={className} />;
    case "bins":
      return <BinsScene frame={frame} className={className} />;
    case "stairs":
      return <StairsScene frame={frame} className={className} />;
    case "dp-row":
      return <DpRowScene frame={frame} className={className} />;
    case "halving":
      return <HalvingScene frame={frame} className={className} />;
    case "cards":
      return <CardsScene frame={frame} className={className} />;
    case "bar-swap":
      return <BarSwapScene frame={frame} className={className} />;
    case "pick-bars":
      return <PickBarsScene frame={frame} className={className} />;
    case "columns":
      return <ColumnsScene frame={frame} className={className} />;
    case "ring":
      return <RingScene frame={frame} className={className} />;
    case "groups":
      return <GroupsScene frame={frame} className={className} />;
    case "strip":
      return <StripScene frame={frame} className={className} />;
    case "queue-loop":
      return <QueueLoopScene frame={frame} className={className} />;
    case "count-rows":
      return <CountRowsScene frame={frame} className={className} />;
    case "buckets":
      return <BucketsScene frame={frame} className={className} />;
    case "forest":
      return <ForestScene frame={frame} className={className} />;
    case "price-chart":
      return <PriceChartScene frame={frame} className={className} />;
  }
}

export default SceneView;
