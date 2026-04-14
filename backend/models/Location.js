const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
    city: { type: String, required: true, trim: true },
    nameHi: { type: String, trim: true }, // Hindi translation
    pincode: { type: String, trim: true },
    areas: [{ type: String, trim: true }],
    location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] } // [lng, lat]
    },
    serviceRadius: { type: Number, default: 10 }, // Default coverage in KM
    isActive: { type: Boolean, default: true },
}, { timestamps: true });

locationSchema.index({ location: '2dsphere' });

// Ensure unique city + pincode combination if needed, or just city
locationSchema.index({ city: 1, pincode: 1 });

module.exports = mongoose.model('Location', locationSchema);
