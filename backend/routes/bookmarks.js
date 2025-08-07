const express = require('express');
const Bookmark = require('../models/Bookmark');
const auth = require('../middleware/auth');
const fetchMetadata = require('../utils/fetchMetadata');
const generateSummary = require('../utils/generateSummary');

const router = express.Router();

// Get all bookmarks
router.get('/', auth, async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.user._id })
      .sort({ order: 1, createdAt: -1 });
    res.json(bookmarks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create bookmark
router.post('/', auth, async (req, res) => {
  try {
    const { url, tags = [] } = req.body;

    if (!url) {
      return res.status(400).json({ message: 'URL is required' });
    }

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
      tags,
      order: Date.now() // Simple ordering system
    });

    await bookmark.save();
    res.status(201).json(bookmark);
  } catch (error) {
    console.error(error);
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
    console.error(error);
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
