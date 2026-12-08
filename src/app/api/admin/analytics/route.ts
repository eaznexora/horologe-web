import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { connectToDatabase } from '@/lib/mongodb';
import { verifyAdminToken, ADMIN_COOKIE_NAME } from '@/lib/adminAuth';
import { Order } from '@/models/Order';
import { Timepiece } from '@/models/Timepiece';
import { User } from '@/models/User';
import { Inquiry } from '@/models/Inquiry';
import { AbandonedCheckout } from '@/models/AbandonedCheckout';
import { Category } from '@/models/Category';
import { WatchCategory } from '@/models/WatchCategory';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type AnalyticsRange = '7d' | '30d' | '90d' | 'all';

function isOrderPaid(o: any): boolean {
  const top = String(o?.paymentStatus || '').toUpperCase();
  if (top === 'PAID') return true;
  if (top === 'PENDING' || top === 'FAILED') return false;
  return String(o?.paymentGateway?.paymentStatus || '').toLowerCase() === 'captured';
}

function isOrderFailed(o: any): boolean {
  const top = String(o?.paymentStatus || '').toUpperCase();
  const gw = String(o?.paymentGateway?.paymentStatus || '').toLowerCase();
  return top === 'FAILED' || gw === 'failed';
}

function calcDeltaPercent(current: number, previous: number, hasPreviousWindow: boolean): number | null {
  if (!hasPreviousWindow) return null;
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function startOfDayUTC(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function formatMonthYear(d: Date): string {
  return d.toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}

export async function GET(req: NextRequest) {
  try {
    // 1. Strict Admin Token Verification
    const cookieStore = await cookies();
    const adminToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const adminSession = adminToken ? await verifyAdminToken(adminToken) : null;

    if (!adminSession || !adminSession.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Valid Admin session required.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const rawRange = (searchParams.get('range') || '30d').toLowerCase();
    const range: AnalyticsRange =
      rawRange === '7d' || rawRange === '30d' || rawRange === '90d' || rawRange === 'all'
        ? rawRange
        : '30d';

    await connectToDatabase();
    void Category;
    void WatchCategory;

    const now = new Date();
    const daysMap: Record<Exclude<AnalyticsRange, 'all'>, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
    };

    const days = range === 'all' ? null : daysMap[range];
    const startDate = days ? new Date(now.getTime() - days * 24 * 60 * 60 * 1000) : null;
    const prevStartDate =
      days && startDate ? new Date(startDate.getTime() - days * 24 * 60 * 60 * 1000) : null;

    // 2. Fetch live MongoDB datasets in parallel
    const [
      allOrders,
      allTimepieces,
      totalClientsCount,
      newClientsInRange,
      prevClientsCount,
      inquiriesInRange,
      prevInquiriesCount,
      abandonedInRange,
    ] = await Promise.all([
      Order.find(
        prevStartDate
          ? {
              $or: [
                { createdAt: { $gte: prevStartDate } },
                { paidAt: { $gte: prevStartDate } },
              ],
            }
          : {}
      )
        .select(
          'orderNumber userId customerSnapshot items shippingAddress financials paymentMethod paymentStatus orderStatus paymentGateway paidAt utrNumber createdAt'
        )
        .sort({ createdAt: -1 })
        .lean(),

      Timepiece.find({})
        .select('name brand price status watchCategory category createdAt')
        .populate('watchCategory', 'name slug')
        .populate('category', 'name slug')
        .lean(),

      User.countDocuments({ role: 'customer' }),

      User.countDocuments({
        role: 'customer',
        ...(startDate ? { createdAt: { $gte: startDate } } : {}),
      }),

      prevStartDate && startDate
        ? User.countDocuments({
            role: 'customer',
            createdAt: { $gte: prevStartDate, $lt: startDate },
          })
        : Promise.resolve(0),

      Inquiry.find(startDate ? { createdAt: { $gte: startDate } } : {})
        .select('type name email phone subject message timepiece status createdAt')
        .sort({ createdAt: -1 })
        .lean(),

      prevStartDate && startDate
        ? Inquiry.countDocuments({
            createdAt: { $gte: prevStartDate, $lt: startDate },
          })
        : Promise.resolve(0),

      AbandonedCheckout.find(startDate ? { createdAt: { $gte: startDate } } : {})
        .select('sessionKey customerEmail timepieceBrand timepieceTitle timepiecePrice status lastActiveAt createdAt')
        .lean(),
    ]);

    // 3. Filter orders into current & previous periods
    const ordersInRange = startDate
      ? allOrders.filter((o: any) => {
          const created = new Date(o.createdAt);
          const paid = o.paidAt ? new Date(o.paidAt) : null;
          return created >= startDate || (paid && paid >= startDate);
        })
      : allOrders;

    const paidOrdersInRange = ordersInRange.filter((o: any) => {
      if (!isOrderPaid(o)) return false;
      if (!startDate) return true;
      const settledAt = new Date(o.paidAt || o.createdAt);
      return settledAt >= startDate;
    });

    const pendingOrdersInRange = ordersInRange.filter((o: any) => {
      if (isOrderPaid(o) || isOrderFailed(o)) return false;
      if (!startDate) return true;
      return new Date(o.createdAt) >= startDate;
    });

    const prevPaidOrders =
      prevStartDate && startDate
        ? allOrders.filter((o: any) => {
            if (!isOrderPaid(o)) return false;
            const settledAt = new Date(o.paidAt || o.createdAt);
            return settledAt >= prevStartDate && settledAt < startDate;
          })
        : [];

    // 4. Executive KPI Summary
    const verifiedRevenue = paidOrdersInRange.reduce(
      (sum: number, o: any) => sum + (Number(o.financials?.totalAmount) || 0),
      0
    );
    const prevVerifiedRevenue = prevPaidOrders.reduce(
      (sum: number, o: any) => sum + (Number(o.financials?.totalAmount) || 0),
      0
    );

    const verifiedOrdersCount = paidOrdersInRange.length;
    const aov = verifiedOrdersCount > 0 ? Math.round(verifiedRevenue / verifiedOrdersCount) : 0;
    const prevAov =
      prevPaidOrders.length > 0 ? Math.round(prevVerifiedRevenue / prevPaidOrders.length) : 0;

    const pendingPipelineValue = pendingOrdersInRange.reduce(
      (sum: number, o: any) => sum + (Number(o.financials?.totalAmount) || 0),
      0
    );
    const pendingPipelineCount = pendingOrdersInRange.length;

    const inquiriesTotal = inquiriesInRange.length;
    const inquiriesResolved = inquiriesInRange.filter((iq: any) => iq.status === 'resolved').length;
    const inquiriesInReview = inquiriesInRange.filter((iq: any) => iq.status === 'in_review').length;
    const inquiriesNew = inquiriesInRange.filter((iq: any) => iq.status === 'new').length;
    const watchInquiriesCount = inquiriesInRange.filter((iq: any) => iq.type === 'watch').length;
    const generalInquiriesCount = inquiriesInRange.filter((iq: any) => iq.type !== 'watch').length;
    const inquiryResolutionRate =
      inquiriesTotal > 0 ? Number(((inquiriesResolved / inquiriesTotal) * 100).toFixed(1)) : 0;

    const hasPrev = range !== 'all';

    // 5. Revenue & Order Velocity Time-Series
    interface VelocityBucket {
      key: string;
      label: string;
      capturedRevenue: number;
      pendingVolume: number;
      capturedCount: number;
      pendingCount: number;
      sortTime: number;
    }

    const bucketsMap = new Map<string, VelocityBucket>();

    if (range === '7d' || range === '30d') {
      const numDays = range === '7d' ? 7 : 30;
      const todayUtc = startOfDayUTC(now);
      for (let i = numDays - 1; i >= 0; i--) {
        const d = new Date(todayUtc.getTime() - i * 24 * 60 * 60 * 1000);
        const key = d.toISOString().slice(0, 10);
        bucketsMap.set(key, {
          key,
          label: formatShortDate(d),
          capturedRevenue: 0,
          pendingVolume: 0,
          capturedCount: 0,
          pendingCount: 0,
          sortTime: d.getTime(),
        });
      }

      paidOrdersInRange.forEach((o: any) => {
        const d = startOfDayUTC(new Date(o.paidAt || o.createdAt));
        const key = d.toISOString().slice(0, 10);
        const b = bucketsMap.get(key);
        if (b) {
          b.capturedRevenue += Number(o.financials?.totalAmount) || 0;
          b.capturedCount += 1;
        }
      });

      pendingOrdersInRange.forEach((o: any) => {
        const d = startOfDayUTC(new Date(o.createdAt));
        const key = d.toISOString().slice(0, 10);
        const b = bucketsMap.get(key);
        if (b) {
          b.pendingVolume += Number(o.financials?.totalAmount) || 0;
          b.pendingCount += 1;
        }
      });
    } else if (range === '90d') {
      // 13 weekly buckets (~7 days each)
      const totalWeeks = 13;
      const todayUtc = startOfDayUTC(now);
      for (let w = totalWeeks - 1; w >= 0; w--) {
        const weekEnd = new Date(todayUtc.getTime() - w * 7 * 24 * 60 * 60 * 1000);
        const weekStart = new Date(weekEnd.getTime() - 6 * 24 * 60 * 60 * 1000);
        const key = `w-${w}`;
        bucketsMap.set(key, {
          key,
          label: formatShortDate(weekStart),
          capturedRevenue: 0,
          pendingVolume: 0,
          capturedCount: 0,
          pendingCount: 0,
          sortTime: weekStart.getTime(),
        });
      }

      const bucketsArr = Array.from(bucketsMap.values());
      const findWeekBucket = (dt: Date) => {
        const diffDays = Math.floor((todayUtc.getTime() - startOfDayUTC(dt).getTime()) / (24 * 60 * 60 * 1000));
        const weekOffset = Math.floor(diffDays / 7);
        const idx = totalWeeks - 1 - weekOffset;
        if (idx >= 0 && idx < bucketsArr.length) return bucketsArr[idx];
        return null;
      };

      paidOrdersInRange.forEach((o: any) => {
        const b = findWeekBucket(new Date(o.paidAt || o.createdAt));
        if (b) {
          b.capturedRevenue += Number(o.financials?.totalAmount) || 0;
          b.capturedCount += 1;
        }
      });

      pendingOrdersInRange.forEach((o: any) => {
        const b = findWeekBucket(new Date(o.createdAt));
        if (b) {
          b.pendingVolume += Number(o.financials?.totalAmount) || 0;
          b.pendingCount += 1;
        }
      });
    } else {
      // 'all' -> monthly buckets across last 12 months or all order months
      const monthAnchor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const earliestOrderTime = allOrders.reduce((min: number, o: any) => {
        const t = new Date(o.createdAt).getTime();
        return t < min ? t : min;
      }, now.getTime());

      const earliestDate = new Date(earliestOrderTime);
      const totalMonthsSpan = Math.min(
        24,
        Math.max(
          6,
          (now.getUTCFullYear() - earliestDate.getUTCFullYear()) * 12 +
            (now.getUTCMonth() - earliestDate.getUTCMonth()) +
            1
        )
      );

      for (let m = totalMonthsSpan - 1; m >= 0; m--) {
        const d = new Date(Date.UTC(monthAnchor.getUTCFullYear(), monthAnchor.getUTCMonth() - m, 1));
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        bucketsMap.set(key, {
          key,
          label: formatMonthYear(d),
          capturedRevenue: 0,
          pendingVolume: 0,
          capturedCount: 0,
          pendingCount: 0,
          sortTime: d.getTime(),
        });
      }

      paidOrdersInRange.forEach((o: any) => {
        const d = new Date(o.paidAt || o.createdAt);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        const b = bucketsMap.get(key);
        if (b) {
          b.capturedRevenue += Number(o.financials?.totalAmount) || 0;
          b.capturedCount += 1;
        }
      });

      pendingOrdersInRange.forEach((o: any) => {
        const d = new Date(o.createdAt);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        const b = bucketsMap.get(key);
        if (b) {
          b.pendingVolume += Number(o.financials?.totalAmount) || 0;
          b.pendingCount += 1;
        }
      });
    }

    const velocitySeries = Array.from(bucketsMap.values())
      .sort((a, b) => a.sortTime - b.sortTime)
      .map(({ sortTime: _sortTime, ...rest }) => rest);

    // 6. Vault Catalog & Inventory Analytics + Brand Performance
    let activeCount = 0;
    let soldCount = 0;
    let draftCount = 0;
    let activeVaultValuation = 0;
    let soldArchiveValuation = 0;

    interface BrandStat {
      brand: string;
      verifiedRevenue: number;
      soldCount: number;
      activeCount: number;
      activeValuation: number;
      pendingCount: number;
    }

    const brandMap = new Map<string, BrandStat>();
    const timepieceBrandLookup = new Map<string, string>();

    const getOrCreateBrand = (brandName: string): BrandStat => {
      const clean = (brandName || 'Horologe Selection').trim();
      const key = clean.toLowerCase();
      if (!brandMap.has(key)) {
        brandMap.set(key, {
          brand: clean,
          verifiedRevenue: 0,
          soldCount: 0,
          activeCount: 0,
          activeValuation: 0,
          pendingCount: 0,
        });
      }
      return brandMap.get(key)!;
    };

    allTimepieces.forEach((tp: any) => {
      const price = Number(tp.price) || 0;
      const resolvedBrand =
        tp.watchCategory?.name || tp.brand || tp.category?.name || 'Horologe Selection';
      timepieceBrandLookup.set(String(tp._id), resolvedBrand);

      const entry = getOrCreateBrand(resolvedBrand);

      if (tp.status === 'active') {
        activeCount += 1;
        activeVaultValuation += price;
        entry.activeCount += 1;
        entry.activeValuation += price;
      } else if (tp.status === 'sold') {
        soldCount += 1;
        soldArchiveValuation += price;
        entry.soldCount += 1;
      } else {
        draftCount += 1;
      }
    });

    // Credit verified revenue & pending counts by brand from orders in selected range
    paidOrdersInRange.forEach((o: any) => {
      const orderTotal = Number(o.financials?.totalAmount) || 0;
      const items = Array.isArray(o.items) ? o.items : [];
      if (items.length === 0) return;

      const itemsSum = items.reduce((s: number, it: any) => s + (Number(it.price) || 0), 0);
      items.forEach((it: any) => {
        const bName =
          (it.timepieceId && timepieceBrandLookup.get(String(it.timepieceId))) ||
          it.brand ||
          'Horologe Selection';
        const entry = getOrCreateBrand(bName);
        const share =
          itemsSum > 0 ? ((Number(it.price) || 0) / itemsSum) * orderTotal : orderTotal / items.length;
        entry.verifiedRevenue += Math.round(share);
      });
    });

    pendingOrdersInRange.forEach((o: any) => {
      const items = Array.isArray(o.items) ? o.items : [];
      items.forEach((it: any) => {
        const bName =
          (it.timepieceId && timepieceBrandLookup.get(String(it.timepieceId))) ||
          it.brand ||
          'Horologe Selection';
        const entry = getOrCreateBrand(bName);
        entry.pendingCount += 1;
      });
    });

    const topBrands = Array.from(brandMap.values())
      .sort((a, b) => {
        if (b.verifiedRevenue !== a.verifiedRevenue) return b.verifiedRevenue - a.verifiedRevenue;
        if (b.soldCount !== a.soldCount) return b.soldCount - a.soldCount;
        return b.activeValuation - a.activeValuation;
      })
      .slice(0, 8);

    // 7. Checkout & Conversion Funnel
    const abandonedOnly = abandonedInRange.filter((a: any) => a.status === 'abandoned');
    const recoveredSessions = abandonedInRange.filter((a: any) => a.status === 'recovered');

    const midCheckoutDropOffCount = abandonedOnly.length;
    const midCheckoutDropOffValue = abandonedOnly.reduce(
      (sum: number, a: any) => sum + (Number(a.timepiecePrice) || 0),
      0
    );

    const ordersCreatedInRange = startDate
      ? ordersInRange.filter((o: any) => new Date(o.createdAt) >= startDate)
      : ordersInRange;

    const nonFailedOrdersCount = ordersCreatedInRange.filter((o: any) => !isOrderFailed(o)).length;
    const windowOpenedCount = nonFailedOrdersCount;
    const checkoutInitiatedCount = Math.max(
      windowOpenedCount + midCheckoutDropOffCount,
      abandonedInRange.length + Math.max(0, windowOpenedCount - recoveredSessions.length)
    );
    const vaultInterestCount = checkoutInitiatedCount + watchInquiriesCount;
    const settledCount = paidOrdersInRange.length;

    const funnelStages = [
      {
        key: 'vault_interest',
        label: 'Vault Interest & Inquiries',
        sublabel: 'Checkout sessions + watch inquiries',
        count: vaultInterestCount,
      },
      {
        key: 'checkout_initiated',
        label: 'Checkout Initiated',
        sublabel: 'Active, abandoned & recovered desks',
        count: checkoutInitiatedCount,
      },
      {
        key: 'window_opened',
        label: '24h Payment Window Opened',
        sublabel: 'Smart Collect / Bank Wire generated',
        count: windowOpenedCount,
      },
      {
        key: 'payment_settled',
        label: 'Verified Payment Settled',
        sublabel: 'Webhook or Admin UTR confirmed',
        count: settledCount,
      },
    ];

    const checkoutConversionRate =
      checkoutInitiatedCount > 0
        ? Number(((settledCount / checkoutInitiatedCount) * 100).toFixed(1))
        : 0;
    const windowCompletionRate =
      windowOpenedCount > 0
        ? Number(((settledCount / windowOpenedCount) * 100).toFixed(1))
        : 0;

    // 8. Client & Acquisition Insights
    // Top Collectors (by verified spend across selected range)
    const collectorMap = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        verifiedSpend: number;
        ordersCount: number;
        lastOrderAt: string;
        city: string;
      }
    >();

    paidOrdersInRange.forEach((o: any) => {
      const email = String(o.customerSnapshot?.email || '').trim().toLowerCase();
      const key = o.userId ? String(o.userId) : email || String(o._id);
      const amount = Number(o.financials?.totalAmount) || 0;
      const settledDate = new Date(o.paidAt || o.createdAt).toISOString();

      const existing = collectorMap.get(key);
      if (existing) {
        existing.verifiedSpend += amount;
        existing.ordersCount += 1;
        if (settledDate > existing.lastOrderAt) {
          existing.lastOrderAt = settledDate;
        }
      } else {
        collectorMap.set(key, {
          id: key,
          name: o.customerSnapshot?.name || 'Private Collector',
          email: email || 'concierge@horologe.com',
          verifiedSpend: amount,
          ordersCount: 1,
          lastOrderAt: settledDate,
          city: o.shippingAddress?.city || 'India',
        });
      }
    });

    const topCollectors = Array.from(collectorMap.values())
      .sort((a, b) => b.verifiedSpend - a.verifiedSpend)
      .slice(0, 6);

    // Recent Concierge / Valuation Leads
    const recentLeads = inquiriesInRange.slice(0, 6).map((iq: any) => ({
      id: String(iq._id),
      name: iq.name,
      email: iq.email,
      phone: iq.phone,
      type: iq.type,
      subject: iq.timepiece?.title || iq.subject || 'Private Sourcing / Valuation',
      estimatedValue: Number(iq.timepiece?.price) || 0,
      status: iq.status,
      createdAt: new Date(iq.createdAt).toISOString(),
    }));

    // Geographic City Distribution (across orders in range)
    const cityMap = new Map<
      string,
      {
        city: string;
        state: string;
        orderCount: number;
        verifiedRevenue: number;
        pendingVolume: number;
      }
    >();

    ordersCreatedInRange.forEach((o: any) => {
      const rawCity = String(o.shippingAddress?.city || 'Unspecified').trim();
      const rawState = String(o.shippingAddress?.state || '').trim();
      const key = rawCity.toLowerCase();
      const amount = Number(o.financials?.totalAmount) || 0;
      const paid = isOrderPaid(o);
      const pending = isOrderPending(o);

      if (!cityMap.has(key)) {
        cityMap.set(key, {
          city: rawCity,
          state: rawState,
          orderCount: 0,
          verifiedRevenue: 0,
          pendingVolume: 0,
        });
      }
      const entry = cityMap.get(key)!;
      entry.orderCount += 1;
      if (paid) entry.verifiedRevenue += amount;
      else if (pending) entry.pendingVolume += amount;
    });

    const cityDistribution = Array.from(cityMap.values())
      .sort((a, b) => {
        if (b.verifiedRevenue !== a.verifiedRevenue) return b.verifiedRevenue - a.verifiedRevenue;
        return b.orderCount - a.orderCount;
      })
      .slice(0, 8);

    return NextResponse.json({
      success: true,
      range,
      generatedAt: now.toISOString(),
      kpis: {
        verifiedRevenue,
        verifiedOrdersCount,
        aov,
        revenueDeltaPercent: calcDeltaPercent(verifiedRevenue, prevVerifiedRevenue, hasPrev),
        aovDeltaPercent: calcDeltaPercent(aov, prevAov, hasPrev),
        pendingPipelineValue,
        pendingPipelineCount,
        totalClients: totalClientsCount,
        newClientsInRange,
        clientsDeltaPercent: calcDeltaPercent(newClientsInRange, prevClientsCount, hasPrev),
        inquiriesTotal,
        inquiriesResolved,
        inquiriesInReview,
        inquiriesNew,
        watchInquiriesCount,
        generalInquiriesCount,
        inquiryResolutionRate,
        inquiriesDeltaPercent: calcDeltaPercent(inquiriesTotal, prevInquiriesCount, hasPrev),
      },
      velocitySeries,
      catalog: {
        totalTimepieces: allTimepieces.length,
        activeCount,
        soldCount,
        draftCount,
        activeVaultValuation,
        soldArchiveValuation,
        topBrands,
      },
      funnel: {
        stages: funnelStages,
        midCheckoutDropOffCount,
        midCheckoutDropOffValue,
        recoveredCheckoutCount: recoveredSessions.length,
        checkoutConversionRate,
        windowCompletionRate,
      },
      insights: {
        topCollectors,
        recentLeads,
        cityDistribution,
      },
    });
  } catch (error: any) {
    console.error('[ADMIN_ANALYTICS_GET_ERROR]:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to compute analytics' },
      { status: 500 }
    );
  }
}

function isOrderPending(o: any): boolean {
  return !isOrderPaid(o) && !isOrderFailed(o);
}
