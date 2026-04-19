
const { DownloaderHelper } = require('node-downloader-helper');
const puppeteer = require("puppeteer");
const cheerio = require('cheerio');
const fs = require('fs');
const { colors } = require("./colors.js")

// parsing
const ac = process.argv.length;
const av = process.argv;
let recursive = false;
let lim = 0;
let path = "./data";

let i = 2;
for (i; i < ac; i++) {
	if (av[i] == "-r")
		recursive = true;
	if (av[i] == "-l" && !isNaN(av[i + 1])) {
		lim = av[i + 1];
		i++;
	}
	if (av[i] == "-p" && av[i + 1]) {
		path = av[i + 1];
		i++;
	}
}

// url check
if (!av[--i]) {
	console.log("Url missing");
	process.exit(1);
}
const url = av[i];

function checkDirectory(dir) {
	if (fs.existsSync(dir)) {
		fs.rmSync(dir, { recursive: true });
	}
	fs.mkdirSync(dir);
}

const dowloaded = new Set();

function downloadFiles(url, dest) {
	return new Promise((resolve, reject) => {
		// controllo se il nome del file esiste gia
		// const filename = path.basename(url.split('?')[0]);
        // if (downloadedFiles.has(filename)) {
        //     console.log(colors.FgYellow + `File già scaricato, skip: ${filename}` + colors.Reset);
        //     resolve();
        //     return;
        // }
        // downloadedFiles.add(filename);
		const download = new DownloaderHelper(url, dest, {
			headers: {
				'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
			}
		});
		download.on('end', () => {
			console.log("Download file " + colors.FgGreen + url + colors.Reset);
			resolve();
		});
		download.on('error', (err) => {
			reject(err);
		});
		download.start().catch(reject);
	});
}

const visited = new Set();

async function scrapePage(depth, pageUrl) {
	if (depth < 0 || visited.has(pageUrl))
		return ;

	visited.add(pageUrl);
	const base = new URL(pageUrl).origin;
	const browser = await puppeteer.launch();
	const page = await browser.newPage()

	// serve a passare i messaggi di console del browser alla console nostra
	// page.on("console", (msg) => {
		// console.log('BROWSER:', msg.text());
	// });
	await page.goto(pageUrl, { waitUntil: 'networkidle2' });
	const links = await page.evaluate(() => {
		const aLinks = Array.from(document.querySelectorAll('a[href]'))
        .map(a => a.href);
    	const imgLinks = Array.from(document.querySelectorAll('img[src]'))
    	.map(img => img.src);
		const allLinks = [...aLinks, ...imgLinks];
		return allLinks;
	});
	await browser.close();

	for (const link of links) {
		if (link.match(/\.(png|jpg|jpeg|gif|bmp)(\?.*)?$/))
			await downloadFiles(link, path);
		else if (recursive && link.startsWith(base))
			await scrapePage(depth - 1, link);
	}
}

checkDirectory(path);
scrapePage(lim, url).catch(console.error);
