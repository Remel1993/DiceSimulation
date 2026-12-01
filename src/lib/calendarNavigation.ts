export interface CalendarAnchorInfo {
  lastPlayedKey: string | null;
  nextPendingKey: string | null;
  anchorKey: string | null;
  recentPlayed: any[];
}

export function getCareerCalendarItemKey(item: any, fallbackIdx?: number): string {
  if (!item) return `item-${fallbackIdx ?? 0}`;
  if (item.isSpecial) {
    return `special-${item.weekNum ?? fallbackIdx ?? 0}-${item.type || 'event'}`;
  }
  if (item.isChampions || item.isEuropaLeague) {
    return `${item.isEuropaLeague ? 'uel' : 'ucl'}-${item.weekNum ?? 0}-${item.matchday || item.clPhaseLabel || fallbackIdx || 0}`;
  }
  if (item.isWorldCup) {
    return `wc-${item.weekNum ?? 0}-${item.matchday || item.shortLabel || fallbackIdx || 0}`;
  }
  return `match-${item.matchday ?? item.weekNum ?? fallbackIdx ?? 0}`;
}

export function findCareerCalendarAnchor(
  items: any[],
  currentWeek: number = 1,
  filter: string = 'TODOS'
): CalendarAnchorInfo {
  if (!Array.isArray(items) || items.length === 0) {
    return { lastPlayedKey: null, nextPendingKey: null, anchorKey: null, recentPlayed: [] };
  }

  const playedList: Array<{ key: string; item: any; idx: number }> = [];
  let firstCurrentWeekItem: { key: string; item: any; idx: number } | null = null;

  items.forEach((item, idx) => {
    const key = getCareerCalendarItemKey(item, idx);
    if (!firstCurrentWeekItem && typeof item?.weekNum === 'number' && item.weekNum >= currentWeek) {
      firstCurrentWeekItem = { key, item, idx };
    }
    if (item?.isSpecial || item?.isEliminated) return;
    if (item?.played) {
      playedList.push({ key, item, idx });
    }
  });

  const latestPlayed = playedList.length > 0 ? playedList[playedList.length - 1] : null;
  const recentPlayed = [...playedList].reverse().slice(0, 3).map(p => p.item);

  const findNextPending = (): { key: string; item: any; idx: number } | null => {
    const startIdx = latestPlayed ? latestPlayed.idx + 1 : 0;

    // When no matches have been logged yet (e.g. joined mid-season), prefer matches at or after currentWeek first
    if (!latestPlayed) {
      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        if (!item || item.isSpecial || item.isEliminated || item.played || item.isProbable) continue;
        if (typeof item.weekNum === 'number' && item.weekNum >= currentWeek) {
          return { key: getCareerCalendarItemKey(item, idx), item, idx };
        }
      }
      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        if (!item || item.isSpecial || item.isEliminated || item.played) continue;
        if (typeof item.weekNum === 'number' && item.weekNum >= currentWeek) {
          return { key: getCareerCalendarItemKey(item, idx), item, idx };
        }
      }
    }

    for (let idx = startIdx; idx < items.length; idx++) {
      const item = items[idx];
      if (!item || item.isSpecial || item.isEliminated || item.played || item.isProbable) continue;
      return { key: getCareerCalendarItemKey(item, idx), item, idx };
    }

    for (let idx = startIdx; idx < items.length; idx++) {
      const item = items[idx];
      if (!item || item.isSpecial || item.isEliminated || item.played) continue;
      return { key: getCareerCalendarItemKey(item, idx), item, idx };
    }

    return null;
  };

  const firstPending = findNextPending();

  let anchorKey: string | null = null;
  if (filter === 'PENDIENTE') {
    anchorKey = firstPending?.key || firstCurrentWeekItem?.key || getCareerCalendarItemKey(items[0], 0);
  } else if (filter === 'VICTORIA' || filter === 'EMPATE' || filter === 'DERROTA') {
    anchorKey = latestPlayed?.key || getCareerCalendarItemKey(items[0], 0);
  } else {
    // Land on the latest played match (just above the upcoming match) so both recent history and next match are visible,
    // allowing scroll UP for older antecedentes and scroll DOWN for upcoming matches.
    anchorKey = latestPlayed?.key || firstPending?.key || firstCurrentWeekItem?.key || getCareerCalendarItemKey(items[0], 0);
  }

  return {
    lastPlayedKey: latestPlayed?.key || null,
    nextPendingKey: firstPending?.key || (!latestPlayed ? firstCurrentWeekItem?.key || null : null),
    anchorKey,
    recentPlayed
  };
}

export function findSeasonModalAnchorWeek(
  weeks: Array<{ weekIndex: number }>,
  currentWeek: number
): number | null {
  if (!Array.isArray(weeks) || weeks.length === 0) return null;
  const exactIdx = weeks.findIndex(w => w.weekIndex === currentWeek);
  if (exactIdx > 0) {
    // Position on the immediately preceding week so the last completed week + active week are both immediately in view
    return weeks[exactIdx - 1].weekIndex;
  }
  if (exactIdx === 0) {
    return weeks[0].weekIndex;
  }
  const nextWeek = weeks.find(w => w.weekIndex > currentWeek);
  if (nextWeek) {
    const nextIdx = weeks.indexOf(nextWeek);
    return nextIdx > 0 ? weeks[nextIdx - 1].weekIndex : nextWeek.weekIndex;
  }
  return weeks[weeks.length - 1].weekIndex;
}
