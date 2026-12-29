export type HourBalanceAdjustment = {
  teamMemberId: string;
  amountHours: number;
};

function roundHours(value: number): number {
  return Math.round(value * 100) / 100;
}

function normalizeHours(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value)) return 0;
  return roundHours(value);
}

export function computeHourBalanceAdjustments(input: {
  oldMemberId: string;
  oldHoursDeducted: number | null | undefined;
  newMemberId: string;
  newHoursDeducted: number | null | undefined;
}): HourBalanceAdjustment[] {
  const oldHours = normalizeHours(input.oldHoursDeducted);
  const newHours = normalizeHours(input.newHoursDeducted);

  if (input.oldMemberId === input.newMemberId) {
    const net = roundHours(oldHours - newHours);
    if (net === 0) return [];
    return [{ teamMemberId: input.oldMemberId, amountHours: net }];
  }

  const adjustments: HourBalanceAdjustment[] = [];
  if (oldHours > 0) {
    adjustments.push({ teamMemberId: input.oldMemberId, amountHours: oldHours });
  }
  if (newHours > 0) {
    adjustments.push({ teamMemberId: input.newMemberId, amountHours: roundHours(-newHours) });
  }

  return adjustments;
}
