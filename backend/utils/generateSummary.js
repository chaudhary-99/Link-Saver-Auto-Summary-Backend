const axios = require('axios');

const generateSummary = async (url) => {
  try {
    const response = await axios.post('https://r.jina.ai/', {
      url: url
    }, {
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (response.data && response.data.data && response.data.data.content) {
      // Extract and clean the content
      let content = response.data.data.content;
      
      // Truncate to reasonable summary length
      if (content.length > 500) {
        content = content.substring(0, 500) + '...';
      }
      
      return content;
    }

    return 'Summary not available';
  } catch (error) {
    console.error('Error generating summary:', error.message);
    return 'Summary generation failed';
  }
};

module.exports = generateSummary;
