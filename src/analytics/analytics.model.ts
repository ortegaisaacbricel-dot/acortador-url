import { z } from 'zod';

export const DeviceTypeSchema = z.enum(['desktop', 'mobile', 'tablet', 'bot']);

export type DeviceType = z.infer<typeof DeviceTypeSchema>;

export const AnalyticsPeriodSchema = z.enum(['7d', '30d', '90d', 'all']);

export type AnalyticsPeriod = z.infer<typeof AnalyticsPeriodSchema>;

export const RecordClickInput = z.object({
  linkId: z.number().int().positive(),
  referrer: z.string().trim().max(500).nullable().optional(),
  userAgent: z.string().trim().max(500).nullable().optional(),
  deviceType: DeviceTypeSchema.default('desktop'),
});

export type RecordClickInput = z.infer<typeof RecordClickInput>;

export const AnalyticsQueryInput = z.object({
  linkId: z.coerce.number().int().positive().optional(),
  period: AnalyticsPeriodSchema.default('7d'),
});

export type AnalyticsQueryInput = z.infer<typeof AnalyticsQueryInput>;

export type ClickEvent = {
  id: number;
  linkId: number;
  referrer: string | null;
  userAgent: string | null;
  deviceType: DeviceType;
  clickedAt: string;
};

export type DailyClicksPoint = {
  date: string;
  clicks: number;
};

export type DeviceBreakdownItem = {
  deviceType: DeviceType;
  clicks: number;
};

export type TopLinkSummary = {
  linkId: number;
  shortCode: string;
  title: string;
  clicks: number;
};

export type AnalyticsSummary = {
  totalClicks: number;
  totalLinks: number;
  activeLinks: number;
  dailyClicks: DailyClicksPoint[];
  byDevice: DeviceBreakdownItem[];
  topLinks: TopLinkSummary[];
};
