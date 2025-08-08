const axios = require('axios');

const generateSummary = async (url) => {
  try {
    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    console.log('Generating summary for URL:', url);

    // Correct API endpoint - use GET request to https://r.jina.ai/URL
    const response = await axios.get(`https://r.jina.ai/${encodeURIComponent(url)}`, {
      timeout: 30000, // Increased timeout
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'LinkSaver-App/1.0'
      }
    });

    console.log('Jina AI response status:', response.status);
    console.log('Jina AI response data structure:', Object.keys(response.data || {}));

    // The response structure might be different - let's handle multiple formats
    let content = '';
    
    if (response.data) {
      // Try different possible response structures
      if (typeof response.data === 'string') {
        content = response.data;
      } else if (response.data.content) {
        content = response.data.content;
      } else if (response.data.data && response.data.data.content) {
        content = response.data.data.content;
      } else if (response.data.text) {
        content = response.data.text;
      } else {
        console.log('Unexpected response structure:', response.data);
        content = JSON.stringify(response.data);
      }
    }

    if (!content || content.trim().length === 0) {
      console.log('No content found in response');
      return 'Content could not be extracted';
    }

    // Clean and process the content
    content = content.trim();
    
    // Remove excessive whitespace and line breaks
    content = content.replace(/\s+/g, ' ');
    
    // Generate a more intelligent summary
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    if (sentences.length > 0) {
      // Take first few sentences up to character limit
      let summary = '';
      for (const sentence of sentences) {
        if (summary.length + sentence.length + 1 <= 400) {
          summary += (summary ? '. ' : '') + sentence.trim();
        } else {
          break;
        }
      }
      
      if (summary.length > 0) {
        return summary + (summary.endsWith('.') ? '' : '.');
      }
    }
    
    // Fallback: truncate to reasonable summary length
    if (content.length > 400) {
      content = content.substring(0, 400);
      // Try to end at a word boundary
      const lastSpace = content.lastIndexOf(' ');
      if (lastSpace > 300) {
        content = content.substring(0, lastSpace);
      }
      content += '...';
    }
    
    return content;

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
