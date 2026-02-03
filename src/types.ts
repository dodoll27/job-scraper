export interface Job {
  source: string;
  title: string | null;
  company: string | null;
  contract: string | null;
  location: string | null;
  link: string | null;
}

export type JobSource = 'Welcome to the Jungle' | 'Indeed' | 'LinkedIn' | 'HelloWork';
