const axios = require('axios');

const generateSummary = async (url) => {
  try {
    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    console.log('Generating summary for URL:', url);

    // Use Jina AI API to get full content
    const response = await axios.get(`https://r.jina.ai/${encodeURIComponent(url)}`, {
      timeout: 30000,
      headers: {
        'Accept': 'text/plain',
        'User-Agent': 'LinkSaver-App/1.0'
      }
    });

    console.log('Jina AI response status:', response.status);

    let content = '';
    
    if (response.data) {
      // Jina AI returns the full content as text
      content = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
    }

    if (!content || content.trim().length === 0) {
      console.log('No content found in response');
      return 'Content could not be extracted';
    }

    // Return the full content from Jina AI (includes metadata and markdown content)
    // This preserves the structure: Title, URL Source, Published Time, Markdown Content
    return content.trim();

  } catch (error) {
    console.error('Error generating summary:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data
    });

    // Handle specific error cases
    if (error.response?.status === 404) {
      return 'Page not found or inaccessible';
    } else if (error.response?.status === 429) {
      return 'Rate limit exceeded, please try again later';
    } else if (error.code === 'ECONNABORTED') {
      return 'Request timeout - page took too long to load';
    } else if (error.response?.status >= 400 && error.response?.status < 500) {
      return 'Unable to access the webpage';
    } else if (error.response?.status >= 500) {
      return 'Service temporarily unavailable';
    }
    
    return 'Summary generation failed';
  }
};

module.exports = generateSummary;
