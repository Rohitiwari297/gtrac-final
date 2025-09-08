import React from "react";
import { Pie } from "@ant-design/charts";

export interface GearPieChartProps {
  gearData: number[];
}

const GearPieChart: React.FC<GearPieChartProps> = ({ gearData }) => {
  // Count occurrences of each gear value
  const gearCounts: Record<number, number> = {};
  gearData.forEach((gear) => {
    gearCounts[gear] = (gearCounts[gear] || 0) + 1;
  });
  const data = Object.entries(gearCounts).map(([gear, count]) => ({
    type: `Gear ${gear === "0" ? "1" : gear}`,
    value: count,
  }));

  const config = {
    appendPadding: 10,
    data,
    angleField: "value",
    colorField: "type",
    radius: 0.8,
    // label: {
    //   content: (data: any) => {
    //     // Ant Design Charts Pie uses 'percent' not 'percentage'
    //     const percent =
    //       typeof data.percent === "number" ? data.percent : data.percentage;
    //     return `${data.type}: ${percent ? (percent * 100).toFixed(1) : 0}%`;
    //   },
    // },
    interactions: [{ type: "element-active" }],
  };

  return <Pie {...config} />;
};

export default GearPieChart;
