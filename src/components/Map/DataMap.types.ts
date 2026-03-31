export interface NumericLegend {
  kind: "numeric";
  property: string;
  min: number;
  max: number;
}

export interface CategoricalLegend {
  kind: "categorical";
  property: string;
  categories: { label: string; color: string }[];
}

export type LegendInfo = NumericLegend | CategoricalLegend;

export interface DataMapProps {
  dataUrl: string;
}
