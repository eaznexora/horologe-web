export interface IstDateParts {
  date: string;  // "YYYY-MM-DD"
  month: string; // "YYYY-MM"
  year: number;
}

const IST_OFFSET_MS = 330 * 60 * 1000;

export function getIstDateParts(input = new Date()): IstDateParts {
  const ist = new Date(input.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const monthNum = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dayNum = String(ist.getUTCDate()).padStart(2, '0');
  return {
    date: `${year}-${monthNum}-${dayNum}`,
    month: `${year}-${monthNum}`,
    year,
  };
}

export interface TrafficSummaryCounts {
  uniqueVisitors: number;
  loggedIn: number;
  guests: number;
  pageViews: number;
}

/**
 * Aggregates one or more DailyTraffic documents with exact session deduplication.
 */
export function aggregateTrafficDocs(docs: any[]): TrafficSummaryCounts {
  const uniqueSet = new Set<string>();
  const loggedInSet = new Set<string>();
  const guestSet = new Set<string>();
  let pageViews = 0;

  for (const doc of docs) {
    if (!doc) continue;
    pageViews += Number(doc.pageViews) || 0;

    if (Array.isArray(doc.uniqueSessions)) {
      for (const sid of doc.uniqueSessions) {
        if (sid) uniqueSet.add(String(sid));
      }
    }
    if (Array.isArray(doc.loggedInSessions)) {
      for (const sid of doc.loggedInSessions) {
        if (sid) loggedInSet.add(String(sid));
      }
    }
    if (Array.isArray(doc.guestSessions)) {
      for (const sid of doc.guestSessions) {
        if (sid) guestSet.add(String(sid));
      }
    }
  }

  let guests = 0;
  if (guestSet.size > 0) {
    for (const sid of guestSet) {
      if (!loggedInSet.has(sid)) guests++;
    }
  } else {
    guests = Math.max(0, uniqueSet.size - loggedInSet.size);
  }

  return {
    uniqueVisitors: uniqueSet.size,
    loggedIn: loggedInSet.size,
    guests,
    pageViews,
  };
}
