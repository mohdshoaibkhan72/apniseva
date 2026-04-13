const express = require('express');
const router = express.Router();
const Location = require('../models/Location');

// GET /api/locations — get all active cities/areas for the frontend
router.get('/', async (req, res) => {
    try {
        const locations = await Location.find({ isActive: true }).sort({ city: 1 });
        res.json(locations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
