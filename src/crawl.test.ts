import { expect, test, describe } from 'vitest';
import {
    normalizeURL,
    getHeadingFromHTML,
    getFirstParagraphFromHTML,
    getURLsFromHTML,
    getImagesFromHMTL,
    extractPageData
} from './crawl';

describe('normalizeURL tests', () => {
    test("Normalize URL https and trailing slash", () => {
        const inputURL = "https://www.boot.dev/blog/path/";
        const outputURL = normalizeURL(inputURL);
        const expectedURL = "www.boot.dev/blog/path";
        expect(outputURL).toBe(expectedURL)
    })

    test("Normalize URL http and trailing slash", () => {
        const inputURL = "http://www.boot.dev/blog/path/";
        const outputURL = normalizeURL(inputURL);
        const expectedURL = "www.boot.dev/blog/path";
        expect(outputURL).toBe(expectedURL)
    })

    test("Normalize URL https", () => {
        const inputURL = "https://www.boot.dev/blog/path";
        const outputURL = normalizeURL(inputURL);
        const expectedURL = "www.boot.dev/blog/path";
        expect(outputURL).toBe(expectedURL)
    })

    test("Normalize URL http", () => {
        const inputURL = "http://www.boot.dev/blog/path";
        const outputURL = normalizeURL(inputURL);
        const expectedURL = "www.boot.dev/blog/path";
        expect(outputURL).toBe(expectedURL)
    })

    test("Normalize case", () => {
        const inputURL = "http://www.BOOT.dev/blog/path";
        const outputURL = normalizeURL(inputURL);
        const expectedURL = "www.boot.dev/blog/path";
        expect(outputURL).toBe(expectedURL)
    })
});

describe('extract heading from html', () => {
    test("H1 only", () => {
        const html = `<html>
<body>
<h1>Welcome to Boot.dev</h1>
<main>
<p>Learn to code by building real projects.</p>
<p>This is the second paragraph.</p>
</main>
</body>
</html>`
        const actual = getHeadingFromHTML(html)
        const expected = "Welcome to Boot.dev"
        expect(actual).toBe(expected)
    })

    test("H2 only", () => {
        const html = `<html>
<body>
<h2>Welcome to Boot.dev</h2>
<main>
<p>Learn to code by building real projects.</p>
<p>This is the second paragraph.</p>
</main>
</body>
</html>`
        const actual = getHeadingFromHTML(html)
        const expected = "Welcome to Boot.dev"
        expect(actual).toBe(expected)
    })

    test("H1 and H2 only", () => {
        const html = `<html>
<body>
<h1>Welcome to Boot.dev</h1>
<h2>Have Fun</h2>
<main>
<p>Learn to code by building real projects.</p>
<p>This is the second paragraph.</p>
</main>
</body>
</html>`
        const actual = getHeadingFromHTML(html)
        const expected = "Welcome to Boot.dev"
        expect(actual).toBe(expected)
    })

    test("No Header", () => {
        const html = `<html>
<body>
<h3>Welcome to Boot.dev</h3>
<main>
<p>Learn to code by building real projects.</p>
<p>This is the second paragraph.</p>
</main>
</body>
</html>`
        const actual = getHeadingFromHTML(html)
        const expected = ""
        expect(actual).toBe(expected)
    })

    test("h3 only", () => {
        const html = `<html>
<body>
<main>
<p>Learn to code by building real projects.</p>
<p>This is the second paragraph.</p>
</main>
</body>
</html>`
        const actual = getHeadingFromHTML(html)
        const expected = ""
        expect(actual).toBe(expected)
    })
})

describe('paragraph extraction', () => {
    test("first paragraph with main priority", () => {
        const html = `<html><body>
        <p>Outside paragraph.</p>
        <main>
        <p>Main paragraph.</p>
        </main> 
        </body></html>`
        const actual = getFirstParagraphFromHTML(html)
        const expected = "Main paragraph."
        expect(actual).toBe(expected)
    })

    test("first paragraph with main priority - multiple", () => {
        const html = `<html><body>
        <p>Outside paragraph.</p>
        <main>
        <p>Main paragraph.</p>
        <p>second paragraph.</p>
        </main> 
        </body></html>`
        const actual = getFirstParagraphFromHTML(html)
        const expected = "Main paragraph."
        expect(actual).toBe(expected)
    })

    test("first paragraph with no main priority", () => {
        const html = `<html><body>
        <p>Outside paragraph.</p>
        </body></html>`
        const actual = getFirstParagraphFromHTML(html)
        const expected = "Outside paragraph."
        expect(actual).toBe(expected)
    })

    test("first paragraph with no main priority - multiple", () => {
        const html = `<html><body>
        <p>Outside paragraph.</p>
        <p>second paragraph.</p>
        </body></html>`
        const actual = getFirstParagraphFromHTML(html)
        const expected = "Outside paragraph."
        expect(actual).toBe(expected)
    })

    test("first paragraph with no paragraph", () => {
        const html = `<html><body>
        <h1>Outside paragraph.</h1>
        </body></html>`
        const actual = getFirstParagraphFromHTML(html)
        const expected = ""
        expect(actual).toBe(expected)
    })
});

describe('extract URLs', () => {
    test("absolute url", () => {
        const baseURL = "https://crawler-test.com"
        const html = `<html>
        <body>
        <a href="https://crawler-test.com"><span>Boot.dev</span></a>
        </body>
        </html>`
        const actual = getURLsFromHTML(html, baseURL)
        const expected = ["https://crawler-test.com"]
        expect(actual).toEqual(expected)
    })

    test("absolute urls", () => {
        const baseURL = "https://crawler-test.com"
        const html = `<html>
        <body>
        <a href="https://crawler-test.com"><span>Boot.dev</span></a>
        <a href="https://crawler-test2.com"><span>Boot.dev</span></a>
        </body>
        </html>`
        const actual = getURLsFromHTML(html, baseURL)
        const expected = ["https://crawler-test.com", "https://crawler-test2.com"]
        expect(actual).toEqual(expected)
    })


    test("relative urls", () => {
        const baseURL = "https://crawler-test.com"
        const html = `<html>
        <body>
        <a href="/join"><span>join us</span></a>
        <a href="/logout"><span>Log Out</span></a>
        </body>
        </html>`
        const actual = getURLsFromHTML(html, baseURL)
        const expected = ["https://crawler-test.com/join", "https://crawler-test.com/logout"]
        expect(actual).toEqual(expected)
    })


    test("absolute and relative mixed urls", () => {
        const baseURL = "https://crawler-test.com"
        const html = `<html>
        <body>
        <a href="/path/one"><span>Boot.dev</span></a>
        <a href="https://other.com/path/one"><span>Boot.dev</span></a>
        </body>
        </html>`
        const actual = getURLsFromHTML(html, baseURL)
        const expected = ["https://crawler-test.com/path/one", "https://other.com/path/one"]
        expect(actual).toEqual(expected)
    })
})

describe('extract images', () => {
    test("relative images", () => {
        const baseURL = "https://crawler-test.com"
        const html = `<html>
        <body>
            <img src="/logo.png" alt="Logo">
            <img src="/github.png" alt="github">
        </body>
        </html>`
        const actual = getImagesFromHMTL(html, baseURL)
        const expected = ["https://crawler-test.com/logo.png", "https://crawler-test.com/github.png"]
        expect(actual).toEqual(expected)
    })

    test("mixed relative and absolute images", () => {
        const baseURL = "https://crawler-test.com"
        const html = `<html>
        <body>
            <img src="/logo.png" alt="Logo">
            <img src="https://www.github.com/github.png" alt="github">
        </body>
        </html>`
        const actual = getImagesFromHMTL(html, baseURL)
        const expected = ["https://crawler-test.com/logo.png", "https://www.github.com/github.png"]
        expect(actual).toEqual(expected)
    })
})

describe('extract pages data', () => {
    test("extractPageData basic", () => {
        const inputURL = "https://crawler-test.com";
        const inputBody = `
    <html><body>
      <h1>Test Title</h1>
      <p>This is the first paragraph.</p>
      <a href="/link1">Link 1</a>
      <img src="/image1.jpg" alt="Image 1">
    </body></html>
  `

        const actual = extractPageData(inputBody, inputURL);
        const expected = {
            url: "https://crawler-test.com",
            heading: "Test Title",
            first_paragraph: "This is the first paragraph.",
            outgoing_links: ["https://crawler-test.com/link1"],
            image_urls: ["https://crawler-test.com/image1.jpg"],
        };
        expect(actual).toEqual(expected);
    })

    test("extractPageData with main section", () => {
        const inputURL = "https://crawler-test.com";
        const inputBody = `<html><body>
            <nav><p>Navigation paragraph</p></nav>
            <main>
                <h1>Main Title</h1>
                <p>Main paragraph content.</p>
            </main>
        </body></html>`

        const actual = extractPageData(inputBody, inputURL);
        const expected = {
            url: "https://crawler-test.com",
            heading: "Main Title",
            first_paragraph: "Main paragraph content.",
            outgoing_links: [],
            image_urls: [],
        };
        expect(actual).toEqual(expected);
    })

    test("extractPageData with all missing elements", () => {
        const inputURL = "https://crawler-test.com";
        const inputBody = `<html><body>
            <div>Navigation paragraph</div>
        </body></html>`

        const actual = extractPageData(inputBody, inputURL);
        const expected = {
            url: "https://crawler-test.com",
            heading: "",
            first_paragraph: "",
            outgoing_links: [],
            image_urls: [],
        };
        expect(actual).toEqual(expected);
    })
})