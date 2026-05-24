import { JSDOM } from 'jsdom';

export function normalizeURL(url: string) {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    const pathname = urlObj.pathname.endsWith('/') ?
        urlObj.pathname.slice(0, -1) :
        urlObj.pathname;
    return `${hostname}${pathname}`;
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

export type ExtractedPageData = {
    url: string;
    heading: string;
    first_paragraph: string;
    outgoing_links: string[];
    image_urls: string[];
}
