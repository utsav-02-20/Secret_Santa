import type { Schema } from '../../data/resource';

type SantaEngineEvent = {
  info?: {
    fieldName?: string;
  };
  arguments?: Record<string, unknown>;
  identity?: {
    sub?: string;
  };
};

// Stage 2 typed entry stub — Stage 3 implements runDraw, repairDropout, and updateGiftStatus.
export const handler = async (
  event: SantaEngineEvent
): Promise<ReturnType<Schema['runDraw']['functionHandler']> | unknown> => {
  const fieldName = event.info?.fieldName ?? 'unknown';
  throw new Error(`SANTA_ENGINE_NOT_IMPLEMENTED: ${fieldName} will be implemented in Stage 3.`);
};
