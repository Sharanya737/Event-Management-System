const express = require("express");
const router = express.Router();
const {
  getAllEvents,
  getUpcomingEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  updateEventApproval,
  getMyEvents,
  getPendingEvents,
} = require("../controllers/event.controller");
const { protect, authorize } = require("../middleware/auth");

// Public routes
router.get("/", getAllEvents);
router.get("/upcoming", getUpcomingEvents);
router.get("/:id", getEvent);

// Organizer & Admin routes
router.get("/organizer/my-events", protect, authorize("organizer", "admin"), getMyEvents);
router.post("/", protect, authorize("organizer", "admin"), createEvent);
router.put("/:id", protect, authorize("organizer", "admin"), updateEvent);
router.delete("/:id", protect, authorize("organizer", "admin"), deleteEvent);

// Admin-only routes
router.get("/admin/pending", protect, authorize("admin"), getPendingEvents);
router.patch("/:id/approval", protect, authorize("admin"), updateEventApproval);

module.exports = router;
