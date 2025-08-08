const express = require('express');
const Bookmark = require('../models/Bookmark');
const auth = require('../middleware/auth');
const fetchMetadata = require('../utils/fetchMetadata');
const generateSummary = require('../utils/generateSummary');

const router = express.Router();

// Create bookmark with proper tag handling
router.post('/', auth, async (req, res) => {
  try {
    const { url, tags = [] } = req.body;

    console.log('Received bookmark request:', { url, tags });

    if (!url) {
      return res.status(400).json({ message: 'URL is required' });
    }

    // Validate and clean tags
    let cleanTags = [];
    if (Array.isArray(tags)) {
      cleanTags = tags
        .filter(tag => typeof tag === 'string' && tag.trim().length > 0)
        .map(tag => tag.trim().toLowerCase())
        .filter((tag, index, arr) => arr.indexOf(tag) === index) // Remove duplicates
        .slice(0, 10); // Limit to 10 tags
    }

    console.log('Processed tags:', cleanTags);

    // Check if bookmark already exists
    const existingBookmark = await Bookmark.findOne({ 
      user: req.user._id, 
      url 
    });

    if (existingBookmark) {
      return res.status(400).json({ message: 'Bookmark already exists' });
    }

    // Fetch metadata and summary in parallel
    const [metadata, summary] = await Promise.all([
      fetchMetadata(url),
      generateSummary(url)
    ]);

    const bookmark = new Bookmark({
      user: req.user._id,
      url,
      title: metadata.title,
      favicon: metadata.favicon,
      summary,
      tags: cleanTags, // Make sure tags are saved
      order: Date.now()
    });

    console.log('Saving bookmark with data:', {
      url: bookmark.url,
      title: bookmark.title,
      tags: bookmark.tags
    });

    const savedBookmark = await bookmark.save();
    console.log('Bookmark saved successfully:', savedBookmark);

    res.status(201).json(savedBookmark);
  } catch (error) {
    console.error('Error creating bookmark:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all tags for the user
router.get('/tags', auth, async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.user._id }, 'tags');
    const allTags = [...new Set(bookmarks.flatMap(b => b.tags))].filter(Boolean);
    res.json(allTags.sort());
  } catch (error) {
    console.error('Error fetching tags:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all bookmarks
router.get('/', auth, async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.user._id })
      .sort({ order: 1, createdAt: -1 });
    res.json(bookmarks);
  } catch (error) {
    console.error('Error fetching bookmarks:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update bookmark tags
router.put('/:id/tags', auth, async (req, res) => {
  try {
    const { tags = [] } = req.body;
    
    const cleanTags = tags
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0)
      .filter((tag, index, arr) => arr.indexOf(tag) === index);

    const bookmark = await Bookmark.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { tags: cleanTags },
      { new: true }
    );

    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }

    res.json(bookmark);
  } catch (error) {
    console.error('Error updating bookmark tags:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete bookmark
router.delete('/:id', auth, async (req, res) => {
  try {
    const bookmark = await Bookmark.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!bookmark) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }

    await Bookmark.findByIdAndDelete(req.params.id);
    res.json({ message: 'Bookmark deleted' });
  } catch (error) {
    console.error('Error deleting bookmark:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update bookmark order
router.put('/reorder', auth, async (req, res) => {
  try {
    const { bookmarks } = req.body;

    // Update order for each bookmark
    const updatePromises = bookmarks.map((bookmark, index) =>
      Bookmark.findOneAndUpdate(
        { _id: bookmark._id, user: req.user._id },
        { order: index },
        { new: true }
      )
    );

    await Promise.all(updatePromises);
    res.json({ message: 'Order updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
