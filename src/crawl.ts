import { JSDOM } from 'jsdom';
import pLimit, { LimitFunction } from 'p-limit';

export function normalizeURL(url: string) {
    const urlObj = new URL(url);
    const host = urlObj.host;
    const pathname = urlObj.pathname.endsWith('/') ?
        urlObj.pathname.slice(0, -1) :
        urlObj.pathname;
    return `${host}${pathname}`;
}

export function getHeadingFromHTML(html: string): string {
    const dom = new JSDOM(html);
    const h1 = dom.window.document.querySelector('h1');
    const h2 = dom.window.document.querySelector('h2');

    if (h1) {
        return h1.textContent;
    }
    else if (h2) {
        return h2.textContent;
    }
    else return ""
}

export function getFirstParagraphFromHTML(html: string): string {
    const dom = new JSDOM(html);
    const main = dom.window.document.querySelector('main');

    if (main) {
        const p = main.querySelector('p');
        if (p) {
            return p.textContent;
        }
    }

    const p = dom.window.document.querySelector('p');

    return p?.textContent ?? ""
}

export function getURLsFromHTML(html: string, baseURL: string): string[] {
    const dom = new JSDOM(html);
    const urlsFound = dom.window.document.querySelectorAll('a');
    const urls = []
    for (const url of urlsFound) {
        const href = url.getAttribute('href');
        try {
            if (href) {
                const urlObj = new URL(href, baseURL);
                if (urlObj.href.slice(-1) === '/') {
                    urls.push(urlObj.href.slice(0, -1));
                } else {
                    urls.push(urlObj.href);
                }
            }
        } catch (error) {
            console.error(`invalid href '${href}'`, error);
        }
    }
    return urls;
}

export function getImagesFromHMTL(html: string,  baseURL: string): string[] {
    const dom = new JSDOM(html);
    const imagesFound = dom.window.document.querySelectorAll('img');
    const images = []
    for (const image of imagesFound) {
        const src = image.getAttribute('src');
        try {
            if (src) {
                const urlObj = new URL(src, baseURL);
                images.push(urlObj.href);
            }
        } catch (error) {
            console.error(`invalid src '${src}'`, error);
        }
    }
    return images;
}

export function extractPageData(html: string,  pageURL: string): ExtractedPageData {
    return {
        url: pageURL,
        heading: getHeadingFromHTML(html),
        first_paragraph: getFirstParagraphFromHTML(html),
        outgoing_links: getURLsFromHTML(html, pageURL),
        image_urls: getImagesFromHMTL(html, pageURL),
    }
}

export async function crawlSiteAsync(baseURL: string, maxConcurrency: number = 5, maxPages: number = 10) {
    const crawler = new ConcurrentCrawler(baseURL, maxConcurrency, maxPages);
    return await crawler.crawl();
}

export type ExtractedPageData = {
    url: string;
    heading: string;
    first_paragraph: string;
    outgoing_links: string[];
    image_urls: string[];
}

class ConcurrentCrawler {
    baseURL: string;
    pages: Record<string, ExtractedPageData>;
    limit: LimitFunction;
    maxPages: number;
    shouldStop: boolean = false;
    allTasks: Set<Promise<void>> = new Set<Promise<void>>
    visited = new Set<string>()

    constructor(baseURL: string, maxConcurrency: number = 5, maxPages: number = 10) {
        this.baseURL = baseURL;
        this.pages = {};
        this.limit = pLimit(maxConcurrency);
        this.maxPages = maxPages;
    }

    private addPageVisit(normalizedURL: string): boolean {
        if (this.shouldStop) {
            return false;
        }
        if (this.visited.has(normalizedURL)) {
            return false;
        }

        if (this.visited.size >= this.maxPages) {
            this.shouldStop = true;
            console.log("Reached maximum number of pages to crawl.")
            return false;
        }

        this.visited.add(normalizedURL);
        return true;
    }

    private async getHTML(url: string) {
        console.log(`Crawling ${url}`)

        return await this.limit(async () => {
            let response;

            try {
                response = await fetch(url, {
                    headers: {
                        'User-Agent': 'BootCrawler/1.0'
                    }
                });
            } catch (error) {
                console.error(`Network Error: ${(error as Error).message}`);
            }

            if (!response) {
                console.error(`Error getting response from ${url}`);
                return '';
            }


            if (response.status >= 400) {
                console.log(`Response status: ${response.status}`);
                return '';
            }

            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('text/html')) {
                console.log(`Invalid content-type returned: ${contentType}`);
                return '';
            }

            return response.text();
        });
    }

    private async crawlPage(currentURL: string){
        if (this.shouldStop) {
            return;
        }

        if (new URL(this.baseURL).hostname !== new URL(currentURL).hostname) {
            return
        }

        const normalizedURL = normalizeURL(currentURL);
        const isNewPage = this.addPageVisit(normalizedURL)

        if (!isNewPage) {
            return;
        }

        let html = '';

        try {
            html = await this.getHTML(currentURL);
        } catch (error) {
            console.log(`${(error as Error).message}`);
            return;
        }

        if (this.shouldStop) {
            return;
        }

        if (html === "" || html === undefined) {
            return;
        }

        const pageData = extractPageData(html, currentURL);
        this.pages[normalizedURL] = pageData;

        let urls = []
        for (const url of pageData.outgoing_links) {
            if (this.shouldStop) {
                break;
            }

            const task = this.crawlPage(url);
            this.allTasks.add(task);
            task.finally(() => this.allTasks.delete(task));
            urls.push(task);
        }

        await Promise.all(urls);
    }

    async crawl() {
        const task = this.crawlPage(this.baseURL);
        this.allTasks.add(task);
        try {
            await task;
        } finally {
            this.allTasks.delete(task);
        }
        await Promise.allSettled(Array.from(this.allTasks));
        return this.pages;
    }
}