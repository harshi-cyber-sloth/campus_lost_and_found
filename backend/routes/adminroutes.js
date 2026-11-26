
const express = require("express");

const User = require("../models/User");
const Item = require("../models/Item");
const Claim = require("../models/Claim");

const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.use(protect, adminOnly);


// DASHBOARD STATISTICS

router.get("/stats", async (req, res) => {
    try {
        const totalItems = await Item.countDocuments();
        const totalUsers = await User.countDocuments();
        const totalClaims = await Claim.countDocuments();
        const pendingClaims = await Claim.countDocuments({
            status: "Pending"
        });

        res.json({
            totalItems,
            totalUsers,
            totalClaims,
            pendingClaims
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve statistics"
        });
    }
});


// VIEW ALL CLAIMS

router.get("/claims", async (req, res) => {
    try {
        const claims = await Claim.find()
            .populate("item", "name type status")
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        res.json(claims);

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve claims"
        });
    }
});


// APPROVE OR REJECT CLAIM

router.put("/claims/:id", async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                message: "Invalid claim status"
            });
        }

        const claim = await Claim.findById(req.params.id);

        if (!claim) {
            return res.status(404).json({
                message: "Claim not found"
            });
        }

        if (claim.status !== "Pending") {
            return res.status(400).json({
                message: "This claim has already been reviewed"
            });
        }

        if (status === "Approved") {
            const item = await Item.findById(claim.item);

            if (!item || item.status !== "Open") {
                return res.status(400).json({
                    message: "This item is no longer available"
                });
            }

            item.status = "Reunited";
            await item.save();
        }

        claim.status = status;
        await claim.save();

        res.json({
            message: "Claim updated successfully",
            claim
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update claim"
        });
    }
});

module.exports = router;
