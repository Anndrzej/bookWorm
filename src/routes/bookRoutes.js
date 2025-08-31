import express from "express";
import cloudinary from "../lib/cloudinary.js";
import Book from "../models/Book.js";
import protectedRoute from "../middleware/auth.middleware.js";
import User from "../models/User.js";
const router = express.Router();

router.post("/", protectedRoute, async (req, res) => {
  try {
    const { title, caption, rating, image } = req.body;

    if (!title || !caption || !rating || !image) {
      res.status(400).json({ message: "Please provide all fields" });
    }

    // upload image to cloudinary
    const uploadResponse = await cloudinary.uploader.upload(image);
    const imageUrl = uploadResponse.secure_url;

    // save to database

    const newBook = new Book({
      title,
      caption,
      rating,
      image: imageUrl,
      user: req.user._id,
    });

    await newBook.save();

    res.status(201).json(newBook);
  } catch (error) {
    console.log("Error in create book route", error);
    res.status(500).json({ message: `Internal server error ${error}` });
  }
});

router.get("/", protectedRoute, async (req, res) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 5;
    const skip = (page - 1) * limit;

    const books = await Book.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", "username profileImage");

    const totalBooks = await Book.countDocuments();
    const totalPages = Math.ceil(totalBooks / limit);

    res.send({
      books,
      currentPage: page,
      totalBooks,
      totalPages,
    });
  } catch (error) {
    console.log("Error in fetch books route", error);
    res.status(500).json({ message: `Internal server error ${error}` });
  }
});

router.delete("/:id", protectedRoute, async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      res.send(404).json({ message: "Book not found" });
    }

    if (book.user.toString() != req.user._id.toString()) {
      return res.status(401).json({ message: "Unathorized" });
    }

    // delete from cloudinary as well
    if (book.image && book.image.includes("cloudinary")) {
      try {
        const publickId = book.image.split("/").pop().split(".")[0];
        await cloudinary.uploader.destroy(publickId);
      } catch (deleteError) {
        console.log("Error deleting image from cloudinary", deleteError);
      }
    }

    // delete from DB
    await book.deleteOne();

    req.json({ message: "Book deleted successfully" });
  } catch (error) {
    console.log("Error in delete books route", error);
    res.status(500).json({ message: `Internal server error ${error}` });
  }
});

// get recommended books by user
router.get("/user", protectedRoute, async (req, res) => {
  try {
    const books = await Book.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json(books);
  } catch (error) {
    console.log("Get user books error", error);
    res.status(500).json({ message: `Internal server error ${error}` });
  }
});

export default router;
