import { JSDOM } from 'jsdom';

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
        if (href) {
            const urlObj = new URL(href, baseURL);
            if (urlObj.href.slice(-1) === '/') {
                urls.push(urlObj.href.slice(0,-1));
            }
            else {
                urls.push(urlObj.href);
            }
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
        if (src) {
            const urlObj = new URL(src, baseURL);
            images.push(urlObj.href);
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

export async function getHTML(url: string) {
    console.log(`Crawling ${url}`)

    let response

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
}

export async function crawlPage(baseURL: string, currentURL: string = baseURL,  pages: Record<string, number> = {}) {
    if (currentURL === "") {
        currentURL = baseURL;
    }

    if (new URL(baseURL).hostname !== new URL(currentURL).hostname) {
        return pages;
    }

    const normalizedURL = normalizeURL(currentURL);

    if (pages[normalizedURL] > 0) {
        pages[normalizedURL]++;
        return pages;
    }

    pages[normalizedURL] = 1;

    let html = '';

    try {
        html = await getHTML(currentURL);
    } catch (error) {
        console.log(`${(error as Error).message}`);
        return pages;
    }

    if (html === "" || html === undefined) {
        return pages;
    }

    const pageData = extractPageData(html, currentURL);

    for (const url of pageData.outgoing_links) {
        pages = await crawlPage(baseURL, url, pages);
    }

    return pages;
}



export type ExtractedPageData = {
    url: string;
    heading: string;
    first_paragraph: string;
    outgoing_links: string[];
    image_urls: string[];
}
