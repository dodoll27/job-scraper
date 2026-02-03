import puppeteer, { Page } from "puppeteer";
import { Job } from "./types.js";

const keyword = process.argv[2] || "software engineer";
const location = "Provence-Alpes-Côte d'Azur";

function buildWTTJUrl(query: string): string {
  const params = new URLSearchParams({
    "refinementList[offices.country_code][]": "FR",
    "refinementList[contract_type][]": "internship",
    aroundLatLng: "43.70313,7.26608",
    page: "1",
    aroundRadius: "50",
    aroundQuery: "Nice, Alpes-Maritimes, Provence-Alpes-Côte d'Azur, France",
    query: query,
  });
  return `https://www.welcometothejungle.com/fr/jobs?${params.toString()}`;
}

function buildIndeedUrl(query: string, location: string): string {
  const params = new URLSearchParams({
    q: query,
    l: location,
  });
  return `https://fr.indeed.com/jobs?${params.toString()}`;
}

function buildLinkedInUrl(query: string, location: string): string {
  const params = new URLSearchParams({
    keywords: query,
    location: location,
  });
  return `https://www.linkedin.com/jobs/search?${params.toString()}`;
}

function buildHelloWorkUrl(query: string, location: string): string {
  const params = new URLSearchParams({
    k: query,
    l: location,
  });
  return `https://www.hellowork.com/fr-fr/emploi/recherche.html?${params.toString()}`;
}

async function scrapeWTTJ(page: Page, query: string): Promise<Job[]> {
  const url = buildWTTJUrl(query);
  await page.goto(url, { waitUntil: "networkidle2" });

  return await page.evaluate(() => {
    return Array.from(document.querySelectorAll('li[data-testid="search-results-list-item-wrapper"]')).map((item) => {
      const linkElement = item.querySelector('a[role="link"]') as HTMLAnchorElement | null;
      const titleElement = item.querySelector('h2 div[role="mark"]') as HTMLElement | null;
      const companyElement = item.querySelector('span.wui-text') as HTMLElement | null;
      const contractDiv = (item.querySelector('i[name="contract"]') as HTMLElement | null)?.parentElement;
      const locationDiv = (item.querySelector('i[name="location"]') as HTMLElement | null)?.parentElement;

      return {
        source: "Welcome to the Jungle",
        title: titleElement?.innerText.trim() || null,
        company: companyElement?.innerText.trim() || null,
        contract: contractDiv?.innerText.trim() || null,
        location: locationDiv?.innerText.trim() || null,
        link: linkElement?.href || null,
      };
    });
  });
}

async function scrapeIndeed(page: Page, query: string, location: string): Promise<Job[]> {
  const url = buildIndeedUrl(query, location);
  await page.goto(url, { waitUntil: "networkidle2" });

  await page.waitForSelector('[data-testid="slider_container"], .job_seen_beacon, .jobsearch-ResultsList', { timeout: 10000 }).catch(() => {});

  return await page.evaluate(() => {
    const jobs: Job[] = [];
    const cards = document.querySelectorAll('.job_seen_beacon, [data-testid="slider_item"]');

    cards.forEach((card) => {
      const titleEl = card.querySelector('h2 a, .jobTitle a, [data-testid="jobTitle"]') as HTMLAnchorElement | null;
      const companyEl = card.querySelector('[data-testid="company-name"], .companyName, .company_location [data-testid="company-name"]') as HTMLElement | null;
      const locationEl = card.querySelector('[data-testid="text-location"], .companyLocation') as HTMLElement | null;
      const link = titleEl?.href || (titleEl?.closest('a') as HTMLAnchorElement | null)?.href;

      if (titleEl) {
        jobs.push({
          source: "Indeed",
          title: titleEl.innerText.trim(),
          company: companyEl?.innerText.trim() || null,
          contract: null,
          location: locationEl?.innerText.trim() || null,
          link: link ? (link.startsWith('http') ? link : `https://fr.indeed.com${link}`) : null,
        });
      }
    });
    return jobs;
  });
}

async function scrapeLinkedIn(page: Page, query: string, location: string): Promise<Job[]> {
  const url = buildLinkedInUrl(query, location);
  await page.goto(url, { waitUntil: "networkidle2" });

  await page.waitForSelector('.jobs-search__results-list, .base-search-card', { timeout: 10000 }).catch(() => {});

  return await page.evaluate(() => {
    const jobs: Job[] = [];
    const cards = document.querySelectorAll('.base-search-card, .job-search-card');

    cards.forEach((card) => {
      const titleEl = card.querySelector('.base-search-card__title, h3') as HTMLElement | null;
      const companyEl = card.querySelector('.base-search-card__subtitle, h4 a') as HTMLElement | null;
      const locationEl = card.querySelector('.job-search-card__location, .base-search-card__metadata span') as HTMLElement | null;
      const linkEl = card.querySelector('a.base-card__full-link, a') as HTMLAnchorElement | null;

      if (titleEl) {
        jobs.push({
          source: "LinkedIn",
          title: titleEl.innerText.trim(),
          company: companyEl?.innerText.trim() || null,
          contract: null,
          location: locationEl?.innerText.trim() || null,
          link: linkEl?.href || null,
        });
      }
    });
    return jobs;
  });
}

async function scrapeHelloWork(page: Page, query: string, location: string): Promise<Job[]> {
  const url = buildHelloWorkUrl(query, location);
  await page.goto(url, { waitUntil: "networkidle2" });

  await page.waitForSelector('[data-cy="offersList"], .offer-card, .tw-card', { timeout: 10000 }).catch(() => {});

  return await page.evaluate(() => {
    const jobs: Job[] = [];
    const cards = document.querySelectorAll('[data-cy^="offer-"], .offer-card, li[data-cy="offerItem"]');

    cards.forEach((card) => {
      const titleEl = card.querySelector('[data-cy="offerTitle"], .offer-title, h3 a') as HTMLElement | null;
      const companyEl = card.querySelector('[data-cy="offerCompany"], .offer-company, .company-name') as HTMLElement | null;
      const locationEl = card.querySelector('[data-cy="offerLocation"], .offer-location, .location') as HTMLElement | null;
      const contractEl = card.querySelector('[data-cy="offerContract"], .offer-contract, .contract-type') as HTMLElement | null;
      const linkEl = card.querySelector('a[href*="/emploi/"]') as HTMLAnchorElement | null || (titleEl?.closest('a') as HTMLAnchorElement | null);

      if (titleEl) {
        jobs.push({
          source: "HelloWork",
          title: titleEl.innerText.trim(),
          company: companyEl?.innerText.trim() || null,
          contract: contractEl?.innerText.trim() || null,
          location: locationEl?.innerText.trim() || null,
          link: linkEl?.href || null,
        });
      }
    });
    return jobs;
  });
}

async function main(): Promise<void> {
  console.log(`Searching for: "${keyword}" in ${location}\n`);

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

  const allJobs: Job[] = [];

  console.log("Scraping Welcome to the Jungle...");
  try {
    const wttjJobs = await scrapeWTTJ(page, keyword);
    allJobs.push(...wttjJobs);
    console.log(`  Found ${wttjJobs.length} jobs`);
  } catch (e) {
    console.log(`  Error: ${(e as Error).message}`);
  }

  console.log("Scraping Indeed...");
  try {
    const indeedJobs = await scrapeIndeed(page, keyword, location);
    allJobs.push(...indeedJobs);
    console.log(`  Found ${indeedJobs.length} jobs`);
  } catch (e) {
    console.log(`  Error: ${(e as Error).message}`);
  }

  console.log("Scraping LinkedIn...");
  try {
    const linkedInJobs = await scrapeLinkedIn(page, keyword, location);
    allJobs.push(...linkedInJobs);
    console.log(`  Found ${linkedInJobs.length} jobs`);
  } catch (e) {
    console.log(`  Error: ${(e as Error).message}`);
  }

  console.log("Scraping HelloWork...");
  try {
    const helloWorkJobs = await scrapeHelloWork(page, keyword, location);
    allJobs.push(...helloWorkJobs);
    console.log(`  Found ${helloWorkJobs.length} jobs`);
  } catch (e) {
    console.log(`  Error: ${(e as Error).message}`);
  }

  console.log(`\n========== RESULTS: ${allJobs.length} total jobs ==========\n`);

  allJobs.forEach((job, i) => {
    console.log(`${i + 1}. [${job.source}] ${job.title}`);
    console.log(`   Company: ${job.company}`);
    console.log(`   ${job.contract ? `Contract: ${job.contract} | ` : ''}Location: ${job.location}`);
    console.log(`   Link: ${job.link}\n`);
  });

  await browser.close();
}

main().catch(console.error);
