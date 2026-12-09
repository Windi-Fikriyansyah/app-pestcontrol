export interface Article {
  id: string;
  title: string;
  category?: string;
  keywords: string[];
  content: string;
  images: string[]; // URLs or base64 data strings
  status: 'draft' | 'scheduled' | 'published';
  scheduled_at?: string | null;
  is_popular?: boolean;
  is_top?: boolean;
  is_trending?: boolean;
  views: number;
  cta_clicks: number;
  created_at: string;
}

export interface ArticleStats {
  totalReaders: number;
  totalCtaClicks: number;
  conversionRate: string;
}

