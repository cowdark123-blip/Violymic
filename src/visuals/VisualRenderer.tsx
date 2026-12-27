import React from 'react';
import type { VisualRendererProps } from '../contracts';
import { AnalogClockVisual } from './AnalogClockVisual';
import { BalanceScaleVisual } from './BalanceScaleVisual';
import { CountingVisual } from './CountingVisual';
import { GeometryCountingVisual } from './GeometryCountingVisual';
import { NumberLineVisual } from './NumberLineVisual';
import { PatternVisual } from './PatternVisual';
import { PyramidVisual } from './PyramidVisual';
import { RulerVisual } from './RulerVisual';
import { StackedCubes3DVisual } from './StackedCubes3DVisual';

export const VisualRenderer: React.FC<VisualRendererProps> = ({
  payload,
  className = '',
  interactive = false,
  showAnswer = false,
  compact = false,
  explainMode = false,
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
  }
};
