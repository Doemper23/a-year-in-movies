/** One logged viewing from the Letterboxd diary. */
export interface DiaryEntry {
  /** ISO date (YYYY-MM-DD) the film was watched. */
  date: string;
  /** Letterboxd film slug, e.g. "parasite-2019". May be null for CSV imports until resolved. */
  slug: string | null;
  title: string;
  /** Release year of the film. */
  year: number | null;
  /** 0.5–5 stars, null when unrated. */
  rating: number | null;
  liked: boolean;
  rewatch: boolean;
  reviewed: boolean;
  /** Runtime in minutes when the diary row carries it. */
  runtime?: number | null;
  /** boxd.it link from a CSV export, used to resolve the slug. */
  uri?: string | null;
  tags?: string[];
}

/** A written review from reviews.csv. */
export interface ReviewItem {
  /** Watched date (or review date when the watch date is missing). */
  date: string;
  title: string;
  year: number | null;
  rating: number | null;
  text: string;
}

export interface WatchlistItem {
  /** Date the film was added. */
  added: string;
  title: string;
  year: number | null;
}

/** Data only the export has. */
export interface Extras {
  reviews: ReviewItem[];
  /** null when watchlist.csv was not in the upload. */
  watchlist: WatchlistItem[] | null;
}

/** Details scraped from a film's Letterboxd page. */
export interface FilmMeta {
  slug: string;
  title: string;
  year: number | null;
  runtime: number | null;
  poster: string | null;
  backdrop: string | null;
  directors: string[];
  cast: string[];
  /** Screenwriters (crew tab). */
  writers?: string[];
  /** Cinematographers (crew tab). */
  dop?: string[];
  genres: string[];
  countries: string[];
  languages: string[];
  /** Community average, 0–5. */
  avgRating: number | null;
  ratingCount: number | null;
}

export interface Profile {
  username: string;
  displayName: string;
  avatar: string | null;
}

export interface DiaryPage {
  entries: DiaryEntry[];
  hasMore: boolean;
}
