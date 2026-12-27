import React from 'react';
import type { VisualRendererProps } from '../contracts';
import { AnalogClockVisual } from './AnalogClockVisual';
import { BalanceScaleVisual } from './BalanceScaleVisual';
import { BarChartVisual } from './BarChartVisual';
import { CountingVisual } from './CountingVisual';
import { FractionVisual } from './FractionVisual';
import { GeometryCountingVisual } from './GeometryCountingVisual';
import { NumberLineVisual } from './NumberLineVisual';
import { ParallelPerpVisual } from './ParallelPerpVisual';
import { PatternVisual } from './PatternVisual';
import { ProtractorAngleVisual } from './ProtractorAngleVisual';
import { PyramidVisual } from './PyramidVisual';
import { RectCompositeVisual } from './RectCompositeVisual';
import { RulerVisual } from './RulerVisual';
import { StackedCubes3DVisual } from './StackedCubes3DVisual';

export const VisualRenderer: React.FC<VisualRendererProps> = ({
  payload,
  className = '',
  interactive = false,
  showAnswer = false,
  compact = false,
  explainMode = false,
  printMode = false,
}) => {
  switch (payload.kind) {
    case 'counting':
      return <CountingVisual payload={payload} compact={compact} className={className} />;

    case 'number_line':
      return (
        <NumberLineVisual
          payload={payload}
          compact={compact}
          explainMode={explainMode}
          showAnswer={showAnswer}
          className={className}
        />
      );

    case 'ruler':
      return (
        <RulerVisual
          payload={payload}
          compact={compact}
          explainMode={explainMode}
          showAnswer={showAnswer}
          className={className}
        />
      );

    case 'clock':
      return (
        <AnalogClockVisual
          payload={payload}
          compact={compact}
          explainMode={explainMode}
          showAnswer={showAnswer}
          className={className}
        />
      );

    case 'balance_scale':
      return <BalanceScaleVisual payload={payload} compact={compact} className={className} />;

    case 'cubes_3d':
      return (
        <StackedCubes3DVisual
          payload={payload}
          interactive={interactive}
          explainMode={explainMode}
          showAnswer={showAnswer}
          compact={compact}
          className={className}
        />
      );

    case 'geometry_count':
      return (
        <GeometryCountingVisual
          payload={payload}
          interactive={interactive}
          explainMode={explainMode}
          showAnswer={showAnswer}
          compact={compact}
          className={className}
        />
      );

    case 'pattern':
      return (
        <PatternVisual
          payload={payload}
          showAnswer={showAnswer}
          explainMode={explainMode}
          compact={compact}
          className={className}
        />
      );

    case 'pyramid':
      return (
        <PyramidVisual
          payload={payload}
          showAnswer={showAnswer}
          explainMode={explainMode}
          compact={compact}
          className={className}
        />
      );

    case 'fraction_model':
      return (
        <FractionVisual
          payload={payload}
          interactive={interactive}
          explainMode={explainMode}
          showAnswer={showAnswer}
          compact={compact}
          printMode={printMode}
          className={className}
        />
      );

    case 'protractor_angle':
      return (
        <ProtractorAngleVisual
          payload={payload}
          interactive={interactive}
          explainMode={explainMode}
          showAnswer={showAnswer}
          compact={compact}
          printMode={printMode}
          className={className}
        />
      );

    case 'bar_chart':
      return (
        <BarChartVisual
          payload={payload}
          interactive={interactive}
          explainMode={explainMode}
          showAnswer={showAnswer}
          compact={compact}
          printMode={printMode}
          className={className}
        />
      );

    case 'rect_composite':
      return (
        <RectCompositeVisual
          payload={payload}
          interactive={interactive}
          explainMode={explainMode}
          showAnswer={showAnswer}
          compact={compact}
          printMode={printMode}
          className={className}
        />
      );

    case 'parallel_perp':
      return (
        <ParallelPerpVisual
          payload={payload}
          interactive={interactive}
          explainMode={explainMode}
          showAnswer={showAnswer}
          compact={compact}
          printMode={printMode}
          className={className}
        />
      );
  }
};
