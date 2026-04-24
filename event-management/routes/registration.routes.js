const express = require("express");
const router = express.Router();
const {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getEventRegistrations,
} = require("../controllers/registration.controller");
const { protect, authorize } = require("../middleware/auth");

// All routes require authentication
router.use(protect);

router.post("/", authorize("user"), registerForEvent);
router.get("/my", authorize("user"), getMyRegistrations);
router.delete("/:id", authorize("user"), cancelRegistration);
router.get("/event/:eventId", authorize("organizer", "admin"), getEventRegistrations);

module.exports = router;
