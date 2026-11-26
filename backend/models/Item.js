
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },

    type: {
        type: String,
        enum: ["Lost", "Found"],
        required: true
    },

    category: {
        type: String,
        enum: [
            "Electronics",
            "Accessories",
            "Books",
            "Clothing",
            "Documents",
            "Others"
        ],
        required: true
    },

    description: {
        type: String,
        required: true,
        maxlength: 1000
    },

    location: {
        type: String,
        required: true,
        maxlength: 150
    },

    date: {
        type: Date,
        required: true
    },

    imageUrl: {
        type: String,
        default: ""
    },

    status: {
        type: String,
        enum: ["Open", "Reunited"],
        default: "Open"
    },

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }

}, { timestamps: true });

module.exports = mongoose.model("Item", itemSchema);
