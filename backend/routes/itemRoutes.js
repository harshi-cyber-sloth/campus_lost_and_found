
const express = require("express");
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();


// GET ALL ITEMS WITH SEARCH AND FILTERS

router.get("/", async (req, res) => {
    try {
        const { search, category, type, location, sort } = req.query;

        let filter = {};

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } }
            ];
        }

        if (category) filter.category = category;
        if (type) filter.type = type;

        if (location) {
            filter.location = {
                $regex: location,
                $options: "i"
            };
        }

        const order = sort === "oldest" ? 1 : -1;

        const items = await Item.find(filter)
            .populate("user", "name email")
            .sort({ date: order });

        res.json(items);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve items"
        });
    }
});


// CREATE ITEM

router.post("/", protect, async (req, res) => {
    try {
        const {
            name, type, category,
            description, location, date, imageUrl
        } = req.body;

        if (!name || !type || !category || !description ||
            !location || !date) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
            return res.status(400).json({
                message: "Image must use a valid HTTP or HTTPS URL"
            });
        }

        const item = await Item.create({
            name,
            type,
            category,
            description,
            location,
            date,
            imageUrl: imageUrl || "",
            user: req.user._id
        });

        res.status(201).json({
            message: "Item created successfully",
            item
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid item details"
            });
        }

        res.status(500).json({
            message: "Unable to create item"
        });
    }
});


// GET MY ITEMS

router.get("/mine", protect, async (req, res) => {
    try {
        const items = await Item.find({
            user: req.user._id
        }).populate("user", "name email").sort({ createdAt: -1 });

        res.json(items);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve your items"
        });
    }
});


// UPDATE ITEM STATUS

router.put("/:id", protect, async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                message: "Item not found"
            });
        }

        if (req.user.role !== "admin" &&
            item.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: "Not allowed to update this item"
            });
        }

        const { status } = req.body;

        if (!["Open", "Reunited"].includes(status)) {
            return res.status(400).json({
                message: "Invalid item status"
            });
        }

        item.status = status;
        await item.save();

        res.json({
            message: "Item updated successfully",
            item
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update item"
        });
    }
});


// DELETE ITEM

router.delete("/:id", protect, async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);

        if (!item) {
            return res.status(404).json({
                message: "Item not found"
            });
        }

        if (req.user.role !== "admin" &&
            item.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: "Not allowed to delete this item"
            });
        }

        await Claim.deleteMany({ item: item._id });
        await item.deleteOne();

        res.json({
            message: "Item deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to delete item"
        });
    }
});

module.exports = router;
