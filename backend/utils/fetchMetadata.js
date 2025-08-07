const axios = require('axios');
const cheerio = require('cheerio');

const fetchMetadata = async (url) => {
  try {
    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data);
    const urlObj = new URL(url);

    // Extract title
    let title = $('meta[property="og:title"]').attr('content') ||
                $('meta[name="twitter:title"]').attr('content') ||
                $('title').text() ||
                url;

    title = title.trim();

    // Extract favicon
    let favicon = $('link[rel="icon"]').attr('href') ||
                  $('link[rel="shortcut icon"]').attr('href') ||
                  $('link[rel="apple-touch-icon"]').attr('href') ||
                  '/favicon.ico';

    // Make favicon absolute URL
    if (favicon && !favicon.startsWith('http')) {
      if (favicon.startsWith('//')) {
        favicon = urlObj.protocol + favicon;
      } else if (favicon.startsWith('/')) {
        favicon = urlObj.origin + favicon;
      } else {
        favicon = urlObj.origin + '/' + favicon;
      }
    }

    return { title, favicon };
  } catch (error) {
    console.error('Error fetching metadata:', error.message);
    return { 
      title: url, 
      favicon: '' 
    };
  }
};

module.exports = fetchMetadata;
