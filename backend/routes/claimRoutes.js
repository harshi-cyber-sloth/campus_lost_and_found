
const express = require("express");

const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { protect } = require("../middleware/auth");

const router = express.Router();


// SUBMIT CLAIM

router.post("/", protect, async (req, res) => {
    try {
        const { itemId, message } = req.body;

        if (!itemId || !message || !message.trim()) {
            return res.status(400).json({
                message: "Item and claim details are required"
            });
        }

        if (message.length > 1000) {
            return res.status(400).json({
                message: "Claim message is too long"
            });
        }

        const item = await Item.findById(itemId);

        if (!item) {
            return res.status(404).json({
                message: "Item not found"
            });
        }

        if (item.status !== "Open") {
            return res.status(400).json({
                message: "This item is no longer available"
            });
        }

        if (item.user.toString() === req.user._id.toString()) {
            return res.status(400).json({
                message: "You cannot claim your own item"
            });
        }

        const claim = await Claim.create({
            item: itemId,
            user: req.user._id,
            message: message.trim()
        });

        res.status(201).json({
            message: "Claim submitted successfully",
            claim
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You have already claimed this item"
            });
        }

        res.status(500).json({
            message: "Unable to submit claim"
        });
    }
});


// GET MY CLAIMS

router.get("/mine", protect, async (req, res) => {
    try {
        const claims = await Claim.find({
            user: req.user._id
        })
        .populate("item", "name type status")
        .sort({ createdAt: -1 });

        res.json(claims);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve claims"
        });
    }
});

module.exports = router;
