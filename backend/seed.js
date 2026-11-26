
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, "../.env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("./config/db");

const User = require("./models/User");
const Item = require("./models/Item");

async function seedData() {
    try {
        await connectDB();

        // CREATE ADMIN

        const adminEmail = process.env.ADMIN_EMAIL.toLowerCase();

        let admin = await User.findOne({ email: adminEmail });

        if (!admin) {
            const password = await bcrypt.hash(
                process.env.ADMIN_PASSWORD,
                10
            );

            admin = await User.create({
                name: "Campus Administrator",
                email: adminEmail,
                password,
                role: "admin"
            });

            console.log("Admin account created");
        } else {
            console.log("Admin account already exists");
        }

        // CREATE SAMPLE USER

        let student = await User.findOne({
            email: "demo.student@example.com"
        });

        if (!student) {
            student = await User.create({
                name: "Demo Student",
                email: "demo.student@example.com",
                password: await bcrypt.hash("Student123", 10),
                role: "user"
            });
        }

        // SAMPLE ITEMS

        const sampleItems = [
            {
                name: "Black Backpack",
                type: "Lost",
                category: "Accessories",
                description: "Black backpack with two compartments.",
                location: "Library",
                date: "2026-11-10"
            },
            {
                name: "Wireless Earbuds",
                type: "Found",
                category: "Electronics",
                description: "White wireless earbuds in a case.",
                location: "Cafeteria",
                date: "2026-11-11"
            },
            {
                name: "Mathematics Notebook",
                type: "Lost",
                category: "Books",
                description: "Blue notebook with handwritten notes.",
                location: "Block A",
                date: "2026-11-12"
            },
            {
                name: "Water Bottle",
                type: "Found",
                category: "Others",
                description: "Silver steel water bottle.",
                location: "Sports Ground",
                date: "2026-11-13"
            },
            {
                name: "Student ID Card",
                type: "Found",
                category: "Documents",
                description: "Student identification card.",
                location: "Main Entrance",
                date: "2026-11-14"
            },
            {
                name: "Smart Watch",
                type: "Lost",
                category: "Electronics",
                description: "Black smartwatch with a rubber strap.",
                location: "Auditorium",
                date: "2026-11-15"
            },
            {
                name: "Blue Pencil Case",
                type: "Found",
                category: "Accessories",
                description: "Small blue pencil case.",
                location: "Computer Lab",
                date: "2026-11-16"
            },
            {
                name: "Physics Textbook",
                type: "Lost",
                category: "Books",
                description: "Physics textbook with a name written inside.",
                location: "Block B",
                date: "2026-11-17"
            },
            {
                name: "Black Wallet",
                type: "Found",
                category: "Accessories",
                description: "Small black wallet.",
                location: "Parking Area",
                date: "2026-11-18"
            },
            {
                name: "USB Drive",
                type: "Lost",
                category: "Electronics",
                description: "Small 32GB USB drive.",
                location: "Seminar Hall",
                date: "2026-11-19"
            }
        ];

        const count = await Item.countDocuments();

        if (count === 0) {
            await Item.insertMany(
                sampleItems.map(item => ({
                    ...item,
                    user: student._id
                }))
            );

            console.log("10 sample items inserted");
        } else {
            console.log("Items already exist. Sample data skipped.");
        }

        console.log("Seeding completed");

    } catch (error) {
        console.error("Seeding failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

seedData();
