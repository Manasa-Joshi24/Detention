import { createLabExperiment, solveCircuit, solveOptics, solveRecipe, type LabEvent } from '../../src/engine/laboratoryExperiment';

export function winningLabEvents(seed: string): LabEvent[] {
  const lab = createLabExperiment(seed);
  return [
    { type: 'circuit', angles: solveCircuit(lab.circuit)! },
    { type: 'chemistry', quantities: solveRecipe(lab.chemistry)[0] },
    { type: 'optics', angles: solveOptics(lab.optics).angles! },
  ];
}

